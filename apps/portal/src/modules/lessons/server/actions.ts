"use server";

import { refresh } from "next/cache";
import * as z from "zod/mini";

import { addLesson as addCopy, notConfirmed } from "@/content/lessons";
import { apiFor, requireSession } from "@/modules/auth/server";

import type {
  AddLessonState,
  PayerView,
  QuoteInput,
  QuoteView,
} from "../model/add-lesson";
import type { ConfirmState } from "../model/not-confirmed";
import {
  createRequest,
  quoteRequest,
  readPayer,
  readQuote,
  type InputProblem,
} from "./add-lesson";
import { logLessonWrite } from "./log";
import { lessonWrites, type WriteOutcome } from "./writes";

/** A row's form: the lesson, the outcome its button names and, for "Gehalten", the chosen minutes. */
const ConfirmInput = z.union([
  z.object({
    lessonId: z.guid(),
    outcome: z.literal("held"),
    // The contract's minutes: a multiple of 15, above 0, at most a day.
    minutes: z.int().check(z.positive(), z.multipleOf(15), z.lte(1440)),
  }),
  z.object({
    lessonId: z.guid(),
    outcome: z.enum(["not_held", "late_cancellation"]),
  }),
]);

const field = (form: FormData, name: string) => {
  const value = form.get(name);
  return typeof value === "string" ? value : undefined;
};

type ConfirmInput = z.infer<typeof ConfirmInput>;

/** The one API write of an outcome. */
function write(api: ReturnType<typeof apiFor>, input: ConfirmInput) {
  switch (input.outcome) {
    case "held":
      return lessonWrites.held(api, input.lessonId, input.minutes);
    case "not_held":
      return lessonWrites.notHeld(api, input.lessonId);
    case "late_cancellation":
      return lessonWrites.lateCancellation(api, input.lessonId);
  }
}

/** The row's message for a write that did not confirm: by the API's code, never its `detail`. */
function messageFor(outcome: Exclude<WriteOutcome, { result: "confirmed" }>) {
  if (outcome.result === "uncertain") return notConfirmed.uncertain;
  return Object.hasOwn(notConfirmed.errors, outcome.code)
    ? notConfirmed.errors[outcome.code]!
    : notConfirmed.failed;
}

/**
 * Confirms a not-confirmed lesson with the outcome of the button pressed (docs/specs/admin-app.md, L1): one API
 * write, then the page is read again, so the row leaves only once the API confirmed. A refusal leaves the list
 * as it is and shows its message on the row; an uncertain answer reads the list again and says so.
 */
export async function confirmLesson(
  _previous: ConfirmState,
  form: FormData,
): Promise<ConfirmState> {
  const session = await requireSession({ role: "admin" });
  const minutes = field(form, "minutes");
  const input = ConfirmInput.safeParse({
    lessonId: field(form, "lessonId"),
    outcome: field(form, "outcome"),
    minutes: minutes === undefined ? undefined : Number(minutes),
  });
  if (!input.success) {
    logLessonWrite("invalid_input", {});
    return { message: notConfirmed.failed };
  }

  const { lessonId, outcome } = input.data;
  const written = await write(apiFor(session), input.data);
  const { result, ...context } = written;
  logLessonWrite(`${outcome} ${result}`, { lessonId, ...context });

  if (written.result !== "refused") refresh();
  return written.result === "confirmed" ? {} : { message: messageFor(written) };
}

const inputMessage = (problem: InputProblem) =>
  problem === "invalid_rate" ? addCopy.invalidRate : addCopy.invalid;

/**
 * "Eintragen" in A4 (docs/specs/admin-app.md, L3): one `POST /billing/lessons` with what the dialog shows, then the
 * page is read again, so a past lesson left unticked shows up in "Noch nicht bestätigt". A refusal keeps the
 * dialog open with its message by code and changes nothing; an answer that leaves it open whether the lesson
 * exists (a timeout, a server error, an answer off the contract) reads the page again and is never retried.
 */
export async function addLesson(
  _previous: AddLessonState,
  form: FormData,
): Promise<AddLessonState> {
  const session = await requireSession({ role: "admin" });
  const body = createRequest(form);
  if (typeof body === "string") {
    logLessonWrite("lesson_create invalid_input", {});
    return { status: "refused", message: inputMessage(body) };
  }

  const written = await lessonWrites.create(apiFor(session), body);
  const { result, ...context } = written;
  logLessonWrite(`lesson_create ${result}`, context);

  switch (written.result) {
    case "confirmed":
      refresh();
      return { status: "created" };
    case "uncertain":
      refresh();
      return { status: "uncertain", message: addCopy.uncertain };
    case "refused":
      return {
        status: "refused",
        message: Object.hasOwn(addCopy.errors, written.code)
          ? addCopy.errors[written.code]!
          : addCopy.failed,
      };
  }
}

/**
 * The amount and payer A4 shows for its current inputs: the API's quote (`POST /billing/lessons/quote`), a read
 * that stores nothing, so no refresh and no log line (AD-13).
 */
export async function quoteLesson(input: QuoteInput): Promise<QuoteView> {
  const session = await requireSession({ role: "admin" });
  const body = quoteRequest({
    studentId: String(input?.studentId ?? ""),
    date: String(input?.date ?? ""),
    time: String(input?.time ?? ""),
    minutes: String(input?.minutes ?? ""),
    rate: String(input?.rate ?? ""),
  });
  if (body === "invalid_rate") {
    return { status: "failed", rateMessage: addCopy.invalidRate };
  }
  if (body === "invalid") return { status: "invalid" };
  return readQuote(apiFor(session), body);
}

/** Whether several parties pay for the chosen student (`GET /billing/students/{id}/payer`), A4's mark. */
export async function readStudentPayer(
  studentId: string,
): Promise<PayerView | null> {
  const session = await requireSession({ role: "admin" });
  if (!z.guid().safeParse(studentId).success) return null;
  return (await readPayer(apiFor(session), studentId)) ?? null;
}

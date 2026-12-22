"use server";

import { refresh } from "next/cache";
import * as z from "zod/mini";

import {
  addLesson as addCopy,
  editLesson as editCopy,
  notConfirmed,
  recordCancellation as cancelCopy,
} from "@/content/lessons";
import { apiFor, requireSession } from "@/modules/auth/server";

import type {
  AddLessonState,
  PayerView,
  QuoteInput,
  QuoteView,
} from "../model/add-lesson";
import {
  CANCELLATION_KINDS,
  type CancellationPreviewInput,
  type CancellationPreviewView,
  type RecordCancellationState,
} from "../model/cancellation";
import type {
  EditLessonState,
  LessonInputs,
  ResolvePayerState,
} from "../model/edit-lesson";
import type { ConfirmState } from "../model/not-confirmed";
import {
  createRequest,
  quoteRequest,
  readPayer,
  readQuote,
  type InputProblem,
} from "./add-lesson";
import {
  cancellationRequest,
  previewRequest,
  readCancellationPreview,
} from "./cancellation";
import { updateRequest } from "./edit-lesson";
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
 * as it is and shows its message on the row; an uncertain answer reads the list again and says so above it.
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
  switch (written.result) {
    case "confirmed":
      return {};
    case "uncertain":
      return { message: messageFor(written), uncertain: true };
    case "refused":
      return { message: messageFor(written) };
  }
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
 * The amount and payer A4 and the popover show for their current inputs: the API's quote
 * (`POST /billing/lessons/quote`; an edit names its lesson, so the amount shown is the one stored), a read that stores
 * nothing, so no refresh and no log line (AD-13).
 */
export async function quoteLesson(input: QuoteInput): Promise<QuoteView> {
  const session = await requireSession({ role: "admin" });
  const body = quoteRequest({
    studentId: String(input?.studentId ?? ""),
    date: String(input?.date ?? ""),
    time: String(input?.time ?? ""),
    minutes: String(input?.minutes ?? ""),
    rate: String(input?.rate ?? ""),
    lesson: input?.lesson && {
      id: String(input.lesson.id ?? ""),
      rate: String(input.lesson.rate ?? ""),
    },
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

/** The lesson as the popover opened it: its id and its inputs' first values, bound to the popover's action. */
const EditStart = z.object({
  lessonId: z.guid(),
  date: z.string(),
  time: z.string(),
  minutes: z.string(),
  rate: z.string(),
  note: z.string(),
});
export type EditStart = Readonly<{ lessonId: string }> & LessonInputs;

/** A message by the API's code, never its `detail`; a code without one shows the generic error. */
const editMessage = (code: string) =>
  Object.hasOwn(editCopy.errors, code)
    ? editCopy.errors[code]!
    : editCopy.failed;

/**
 * "Speichern" in the popover "Termin bearbeiten" (docs/specs/admin-app.md, L2): one `PATCH` with the fields that
 * differ from the lesson as the popover opened it, then the page is read again, so "Betrag" is the API's. Nothing
 * changed sends nothing. A refusal keeps the popover open with its message by code and changes nothing; an answer
 * that leaves it open whether the change is stored reads the page again and is never retried.
 */
export async function editLesson(
  start: EditStart,
  _previous: EditLessonState,
  form: FormData,
): Promise<EditLessonState> {
  const session = await requireSession({ role: "admin" });
  const opened = EditStart.safeParse(start);
  const body = opened.success
    ? updateRequest(opened.data, {
        date: field(form, "date") ?? "",
        time: field(form, "time") ?? "",
        minutes: field(form, "minutes") ?? "",
        rate: field(form, "rate") ?? "",
        note: field(form, "note") ?? "",
      })
    : "invalid";
  if (!opened.success || typeof body === "string") {
    logLessonWrite("lesson_update invalid_input", {});
    return {
      status: "refused",
      message:
        body === "invalid_rate" ? editCopy.invalidRate : editCopy.invalid,
    };
  }
  if (Object.keys(body).length === 0) return { status: "unchanged" };

  const { lessonId } = opened.data;
  const written = await lessonWrites.update(apiFor(session), lessonId, body);
  const { result, ...context } = written;
  logLessonWrite(`lesson_update ${result}`, { lessonId, ...context });

  switch (written.result) {
    case "confirmed":
      refresh();
      return { status: "saved" };
    case "uncertain":
      refresh();
      return { status: "uncertain", message: editCopy.uncertain };
    case "refused":
      return { status: "refused", message: editMessage(written.code) };
  }
}

/**
 * "Neu ermitteln" in the popover of a row of a `payer_missing` block (docs/specs/admin-app.md, L2, Q16): one
 * `POST /billing/lessons/{id}/resolve-payer`, then the page is read again, so the lesson joins its payer's block.
 * A student who still has several payers leaves the lesson without one, and the popover says so; a refusal shows
 * its message; an open answer reads the page again and is never retried.
 */
export async function resolveLessonPayer(
  _previous: ResolvePayerState,
  form: FormData,
): Promise<ResolvePayerState> {
  const session = await requireSession({ role: "admin" });
  const lessonId = z.guid().safeParse(field(form, "lessonId"));
  if (!lessonId.success) {
    logLessonWrite("lesson_resolve_payer invalid_input", {});
    return { status: "refused", message: editCopy.failed };
  }

  const written = await lessonWrites.resolvePayer(
    apiFor(session),
    lessonId.data,
  );
  // The log names the lesson and, for a failure, the code or cause; whether a payer is stored stays out of it.
  const { result, ...context } =
    written.result === "confirmed" ? { result: written.result } : written;
  logLessonWrite(`lesson_resolve_payer ${result}`, {
    lessonId: lessonId.data,
    ...context,
  });

  switch (written.result) {
    case "confirmed":
      refresh();
      return written.payerMissing
        ? { status: "ambiguous", message: editCopy.payerAmbiguous }
        : { status: "resolved" };
    case "uncertain":
      refresh();
      return { status: "uncertain", message: editCopy.uncertain };
    case "refused":
      return { status: "refused", message: editMessage(written.code) };
  }
}

/**
 * "Absage speichern" in B4 (docs/specs/admin-app.md, B4 and L6): one `PUT /billing/lessons/{id}/cancellation` with
 * kind, time, channel, status, the billing decision and the reason as the dialog shows them, then the page is read
 * again: the lesson is confirmed and its row shows the API's record. A refusal keeps the dialog open with its
 * message by code and changes nothing; an answer that leaves it open whether the cancellation is stored reads the
 * page again and is never retried.
 */
export async function recordCancellation(
  lessonId: string,
  _previous: RecordCancellationState,
  form: FormData,
): Promise<RecordCancellationState> {
  const session = await requireSession({ role: "admin" });
  const id = z.guid().safeParse(lessonId);
  const body = id.success
    ? cancellationRequest({
        kind: field(form, "kind"),
        cancelledAt: field(form, "cancelledAt"),
        channel: field(form, "channel"),
        status: field(form, "status"),
        billing: field(form, "billing"),
        reason: field(form, "reason"),
        timeUnknown: field(form, "timeUnknown"),
      })
    : "invalid";
  if (!id.success || typeof body === "string") {
    logLessonWrite("lesson_cancellation invalid_input", {});
    return {
      status: "refused",
      message: cancelCopy.missing[body as keyof typeof cancelCopy.missing],
    };
  }

  const written = await lessonWrites.cancellation(
    apiFor(session),
    id.data,
    body,
  );
  const { result, ...context } = written;
  logLessonWrite(`lesson_cancellation ${result}`, {
    lessonId: id.data,
    ...context,
  });

  switch (written.result) {
    case "confirmed":
      refresh();
      return { status: "recorded" };
    case "uncertain":
      refresh();
      return { status: "uncertain", message: cancelCopy.uncertain };
    case "refused":
      return {
        status: "refused",
        message: Object.hasOwn(cancelCopy.errors, written.code)
          ? cancelCopy.errors[written.code]!
          : cancelCopy.failed,
      };
  }
}

/**
 * B4's banner and suggestion for its kind and "Abgesagt am": the API's preview
 * (`POST /billing/lessons/{id}/cancellation/preview`), a read that stores nothing, so no refresh and no log line.
 */
export async function previewCancellation(
  input: CancellationPreviewInput,
): Promise<CancellationPreviewView> {
  const session = await requireSession({ role: "admin" });
  const lessonId = z.guid().safeParse(input?.lessonId);
  const kind = z.enum(CANCELLATION_KINDS).safeParse(input?.kind);
  if (!lessonId.success || !kind.success) return { status: "failed" };
  const body = previewRequest({
    kind: kind.data,
    cancelledAt: String(input.cancelledAt ?? ""),
  });
  if (body === undefined) return { status: "failed" };
  return readCancellationPreview(apiFor(session), lessonId.data, body);
}

"use server";

import { refresh } from "next/cache";
import * as z from "zod/mini";

import { notConfirmed } from "@/content/lessons";
import { apiFor, requireSession } from "@/modules/auth/server";

import type { ConfirmState } from "../model/not-confirmed";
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

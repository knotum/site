/**
 * The popover "Termin bearbeiten" (docs/specs/admin-app.md, A2 and L2), client-safe: the lesson as the popover
 * starts from, what it sends and what it shows of the answers. The server fills the lesson from the API's read;
 * every amount comes from the API (AD-03).
 */

import type { CancellableLesson } from "./cancellation";

/** One lesson A2 lists, as its popover edits it: the inputs' values as the API's read gave them. */
export type EditableLesson = Readonly<{
  id: string;
  /** The student's party, for the quote of an unsaved change. */
  studentId: string;
  studentName: string;
  /** "Mo., 07.12. 16:00–17:00": the appointment's day and time, else the lesson's own (one added by hand). */
  planned: string;
  /** `2026-12-07`, the lesson's day in Berlin, as a date input holds it */
  date: string;
  /** `16:00`, its start in Berlin, as a time input holds it */
  time: string;
  minutes: number;
  /** The lesson's own rate in euros per hour as typed (`40` or `40,50`); empty without one. */
  rate: string;
  /** Its note; empty without one. */
  note: string;
  /** The API's `amount_cents`. */
  amountCents: number;
  /** Charged on an invoice (its active charge names an `invoice_id`): the popover opens read-only. */
  charged: boolean;
  /** What "Absage eintragen" (B4, L6) starts from. */
  cancellation: CancellableLesson;
}>;

/** What the server action compares and sends: the inputs as the popover holds them, strings as the form has them. */
export type LessonInputs = Readonly<{
  date: string;
  time: string;
  minutes: string;
  rate: string;
  note: string;
}>;

/** The inputs a lesson starts with in the popover. */
export const inputsOf = (lesson: EditableLesson): LessonInputs => ({
  date: lesson.date,
  time: lesson.time,
  minutes: String(lesson.minutes),
  rate: lesson.rate,
  note: lesson.note,
});

/** Whether any input differs from where it started: closing the popover would lose it. */
export const inputsChanged = (
  start: LessonInputs,
  inputs: LessonInputs,
): boolean =>
  (Object.keys(start) as (keyof LessonInputs)[]).some(
    (name) => inputs[name] !== start[name],
  );

/** Whether an input the amount depends on (day, start, duration, own rate) differs from where it started. */
export function pricedInputsChanged(
  start: LessonInputs,
  inputs: LessonInputs,
): boolean {
  return (["date", "time", "minutes", "rate"] as const).some(
    (name) => inputs[name].trim() !== start[name].trim(),
  );
}

/**
 * "Ende", the wall-clock end of a start and a duration, "17:30"; undefined while either is incomplete. A clock
 * time shown, not stored: the API derives `ends_at` itself.
 */
export function endTime(time: string, minutes: string): string | undefined {
  const clock = /^(\d{2}):(\d{2})$/.exec(time);
  if (!clock || !/^\d+$/.test(minutes.trim())) return undefined;
  const total =
    (Number(clock[1]) * 60 + Number(clock[2]) + Number(minutes)) % (24 * 60);
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${pad(Math.floor(total / 60))}:${pad(total % 60)}`;
}

/**
 * What the popover shows after "Speichern": `saved` closes it (the page is read again), and so does `unchanged`,
 * which sent nothing and so settles nothing; any other answer keeps it open with its message, and nothing claims
 * success.
 */
export type EditLessonState =
  | Readonly<{ status: "idle" }>
  | Readonly<{ status: "saved" | "unchanged" }>
  | Readonly<{ status: "refused" | "uncertain"; message: string }>;

/**
 * What the popover shows after "Neu ermitteln": `resolved` (the page is read again and the row moves to its
 * payer's block); `ambiguous` when the student still has several payers, so the block stays blocked; else a
 * message.
 */
export type ResolvePayerState =
  | Readonly<{ status: "idle" }>
  | Readonly<{ status: "resolved" }>
  | Readonly<{
      status: "ambiguous" | "refused" | "uncertain";
      message: string;
    }>;

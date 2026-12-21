/**
 * The rows of "Noch nicht bestätigt" as the screen shows them (docs/specs/admin-app.md, A2 and L1). Client-safe:
 * the server fills them from the API's read, formatted and nothing computed (AD-03).
 */
import type { EditableLesson } from "./edit-lesson";

/** A mark from the API's state: a cancellation the calendar import made, an appointment that vanished or changed. */
export type NotConfirmedMark = "cancelled" | "vanished" | "changed";

/** One lesson nobody confirmed yet, from 30 minutes before its start. */
export type NotConfirmedLesson = Readonly<{
  id: string;
  /** "Mo., 07.12." in Berlin */
  day: string;
  /** "16:00–17:30" in Berlin, from the API's start and end */
  time: string;
  studentName: string;
  subject: string;
  minutes: number;
  marks: readonly NotConfirmedMark[];
  /** The lesson as its popover edits it (L2). */
  edit: EditableLesson;
}>;

/** The region: the API's `total` and the rows it sent. */
export type NotConfirmedList = Readonly<{
  total: number;
  lessons: readonly NotConfirmedLesson[];
}>;

/** The three outcomes of a row, each one API write that confirms the lesson. */
export const LESSON_OUTCOMES = [
  "held",
  "not_held",
  "late_cancellation",
] as const;
export type LessonOutcome = (typeof LESSON_OUTCOMES)[number];

/** What a row shows after an outcome: no message after a success, as the row leaves once the list is read again. */
export type ConfirmState = Readonly<{ message?: string }>;

/** The duration chips of the mockup, in minutes. */
const DURATIONS: readonly number[] = [30, 45, 60, 90];

/** The chips of a row: the mockup's durations, and the lesson's own minutes when they are none of them. */
export function durationChoices(minutes: number): readonly number[] {
  return DURATIONS.includes(minutes)
    ? DURATIONS
    : [...DURATIONS, minutes].sort((a, b) => a - b);
}

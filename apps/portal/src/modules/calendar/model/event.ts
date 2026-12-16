import type { components } from "@knotum/api-client";
import { calendarEvents as copy } from "@/content/calendar-events";
import { formatBerlinDay, formatBerlinTime } from "@/lib/format";

export type CalendarEvent = components["schemas"]["CalendarEventResponse"];
export type NoLessonReason = components["schemas"]["NoLessonReason"];

/** A label per reason of the contract: a sync that adds one fails the typecheck here. */
const reasonLabels: Record<NoLessonReason, string> = copy.reasons;

/** The contract's reasons, from the labels' keys: the read's schema accepts exactly the ones labelled. */
export const NO_LESSON_REASONS = Object.keys(reasonLabels) as [
  NoLessonReason,
  ...NoLessonReason[],
];

export type MarkTone = "caution" | "neutral";

export interface Mark {
  label: string;
  tone: MarkTone;
}

/** One occurrence as the region shows it; what the client component gets, no more. */
export interface EventRow {
  id: string;
  day: string;
  time: string;
  /** The name after " mit " while the occurrence waits, else the student of its lesson. */
  name: string | null;
  subject: string | null;
  marks: readonly Mark[];
  /** With a lesson only "Gesehen" (dismiss acknowledges); without one, assign or dismiss. */
  hasLesson: boolean;
  /**
   * The calendar's name, offered as the student's alias only when no student carries it (`unmatched`): an
   * `ambiguous` name belongs to several, and an alias would send all of them to one (the maintainer's decision).
   */
  aliasName: string | null;
}

/** A student to choose in the assign form. */
export interface StudentOption {
  id: string;
  name: string;
}

/** What the assign form offers: the students and the subject labels of the CRM. */
export interface AssignOptions {
  students: readonly StudentOption[];
  subjects: readonly string[];
}

/**
 * The marks of an occurrence: why the rules give no lesson, and where it stands with its lesson. A vanished
 * appointment is flagged `changed` too; "Verschwunden" says more, so it stands alone.
 */
export function eventMarks(event: CalendarEvent): Mark[] {
  const caution = (label: string): Mark => ({ label, tone: "caution" });
  const marks: Mark[] = [];
  if (event.cancelled) {
    marks.push(caution(copy.marks.cancelled));
  }
  if (event.vanished) {
    marks.push(caution(copy.marks.vanished));
  } else if (event.changed) {
    marks.push(caution(copy.marks.changed));
  }
  if (event.reason !== null) {
    marks.push({ label: reasonLabels[event.reason], tone: "neutral" });
  }
  return marks;
}

/**
 * The row of an occurrence; `studentName` is the name of its lesson's student, when it has a lesson and its read
 * found it. No minutes: the site does not derive the billed duration from the appointment (AD-03).
 */
export function eventRow(
  event: CalendarEvent,
  studentName: string | undefined,
): EventRow {
  const start = formatBerlinTime(event.starts_at) ?? "";
  const end = formatBerlinTime(event.ends_at) ?? "";
  return {
    id: event.id,
    day: formatBerlinDay(event.starts_at) ?? "",
    time: `${start}–${end}`,
    name: event.title_name ?? studentName ?? null,
    subject: event.title_subject,
    marks: eventMarks(event),
    hasLesson: event.lesson_id !== null,
    aliasName:
      event.lesson_id === null && event.reason === "unmatched"
        ? event.title_name
        : null,
  };
}

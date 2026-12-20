import "server-only";

import * as z from "zod/mini";

import type { components } from "@knotum/api-client";
import {
  berlinTimestamp,
  formatBerlinDate,
  formatBerlinDay,
  formatBerlinTime,
  formatBerlinTimeRange,
} from "@/lib/format";

import type { EditableLesson, LessonInputs } from "../model/edit-lesson";
import { rateCents, type InputProblem } from "./add-lesson";
import { CancellableLessonFields, toCancellableLesson } from "./cancellation";

type UpdateBody = components["schemas"]["LessonUpdateRequest"];

const timestamp = z.iso.datetime({ offset: true });

/**
 * The fields of the API's `LessonResponse` the popover and B4 (L6) start from. A read that lists lessons A2 opens
 * the popover on (the not-confirmed rows, a block's rows) extends its own schema with these, so an answer without
 * them is off the contract there too.
 */
export const EditableLessonFields = z.object({
  id: z.string(),
  student_id: z.string(),
  student_name: z.string(),
  starts_at: timestamp,
  ends_at: timestamp,
  minutes: z.int(),
  planned_starts_at: z.nullable(timestamp),
  planned_minutes: z.nullable(z.int()),
  own_rate_cents_per_hour: z.nullable(z.int().check(z.nonnegative())),
  note: z.nullable(z.string()),
  amount_cents: z.int(),
  invoice_id: z.nullable(z.string()),
  ...CancellableLessonFields,
});
type EditableLessonFields = z.infer<typeof EditableLessonFields>;

/**
 * An own rate in cents as the rate input shows it, in euros: 4000 is `40`, 4050 is `40,50`. Written out digit by
 * digit, never divided, so the input reads back to the same cents (`rateCents`).
 */
export function rateInput(cents: number | null): string {
  if (cents === null) return "";
  const digits = String(cents).padStart(3, "0");
  const euros = digits.slice(0, -2);
  const rest = digits.slice(-2);
  return rest === "00" ? euros : `${euros},${rest}`;
}

/** The appointment's day and time as the import last saw it, else the lesson's own. */
function plannedOf(lesson: EditableLessonFields): string | undefined {
  const { planned_starts_at: plannedStart, planned_minutes: plannedMinutes } =
    lesson;
  let time: string | undefined;
  if (plannedStart === null) {
    time = formatBerlinTimeRange(lesson.starts_at, lesson.ends_at);
  } else if (plannedMinutes === null) {
    time = formatBerlinTime(plannedStart);
  } else {
    const end = Date.parse(plannedStart) + plannedMinutes * 60_000;
    time = formatBerlinTimeRange(plannedStart, new Date(end).toISOString());
  }
  const day = formatBerlinDay(plannedStart ?? lesson.starts_at);
  return day && time && `${day} ${time}`;
}

/** The lesson as its popover starts: the API's values, formatted, nothing computed (AD-03). */
export function toEditableLesson(lesson: EditableLessonFields): EditableLesson {
  const date = formatBerlinDate(lesson.starts_at);
  const time = formatBerlinTime(lesson.starts_at);
  const planned = plannedOf(lesson);
  if (date === undefined || time === undefined || planned === undefined) {
    throw new Error(`Lesson ${lesson.id} has no readable time.`);
  }
  return {
    id: lesson.id,
    studentId: lesson.student_id,
    studentName: lesson.student_name,
    planned,
    date,
    time,
    minutes: lesson.minutes,
    rate: rateInput(lesson.own_rate_cents_per_hour),
    note: lesson.note ?? "",
    amountCents: lesson.amount_cents,
    charged: lesson.invoice_id !== null,
    cancellation: toCancellableLesson(lesson),
  };
}

// The contract's minutes: a multiple of 15, above 0, at most a day.
const Minutes = z.int().check(z.positive(), z.multipleOf(15), z.lte(1440));
const Note = z.string().check(z.maxLength(2000));

const minutesOf = (typed: string) => {
  const text = typed.trim();
  // Digits only: `Number()` would also read "1e2" or "0x3C" as minutes.
  return Minutes.safeParse(/^\d+$/.test(text) ? Number(text) : Number.NaN);
};

const lineFeeds = (text: string) => text.replace(/\r\n?/g, "\n");

/**
 * The `PATCH` body of the popover (docs/specs/admin-app.md, L2): only what differs from the lesson as the popover
 * opened it. A new day or start is one `starts_at` in Berlin; an emptied own rate is `null` (the student's rate or
 * the default) and an emptied note `null`. Never a `status` or `billable`: a `PATCH` without them confirms nothing
 * (`billing.md` decision AA), so a not-confirmed lesson stays one. An empty body means nothing changed.
 */
export function updateRequest(
  start: LessonInputs,
  inputs: LessonInputs,
): UpdateBody | InputProblem {
  const body: UpdateBody = {};

  if (inputs.date !== start.date || inputs.time !== start.time) {
    const startsAt = berlinTimestamp(inputs.date, inputs.time);
    if (startsAt === undefined) return "invalid";
    body.starts_at = startsAt;
  }

  const minutes = minutesOf(inputs.minutes);
  if (!minutes.success) return "invalid";
  if (minutes.data !== Number(start.minutes)) body.minutes = minutes.data;

  const rate = rateCents(inputs.rate);
  if (rate === null) return "invalid_rate";
  if (rate !== rateCents(start.rate)) body.rate_cents_per_hour = rate ?? null;

  // A form sends a textarea's line breaks as CRLF; the note as read holds LF. Both compare, and go out, as LF.
  const note = Note.safeParse(lineFeeds(inputs.note).trim());
  if (!note.success) return "invalid";
  if (note.data !== lineFeeds(start.note).trim()) {
    body.note = note.data === "" ? null : note.data;
  }

  return body;
}

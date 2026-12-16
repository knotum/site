import "server-only";

import * as z from "zod/mini";

import type { KnotumApiClient } from "@knotum/api-client";
import { formatBerlinDay, formatBerlinTimeRange } from "@/lib/format";

import type {
  NotConfirmedLesson,
  NotConfirmedList,
  NotConfirmedMark,
} from "../model/not-confirmed";

/** The fields a row reads of the API's `LessonResponse`; an answer without them is off the contract. */
const Lesson = z.object({
  id: z.string(),
  student_name: z.string(),
  subject: z.string(),
  starts_at: z.iso.datetime({ offset: true }),
  ends_at: z.iso.datetime({ offset: true }),
  minutes: z.int(),
  status: z.enum(["planned", "held", "cancelled", "not_held"]),
  calendar_state: z.enum(["none", "in_calendar", "changed", "vanished"]),
});
const LessonPage = z.object({ items: z.array(Lesson), total: z.int() });
type Lesson = z.infer<typeof Lesson>;

/** The most rows the region asks for, the API's page limit; its count is the API's `total` either way. */
const LIMIT = 100;

function marksOf(lesson: Lesson): NotConfirmedMark[] {
  const marks: NotConfirmedMark[] = [];
  if (lesson.status === "cancelled") marks.push("cancelled");
  if (lesson.calendar_state === "vanished") marks.push("vanished");
  if (lesson.calendar_state === "changed") marks.push("changed");
  return marks;
}

function toRow(lesson: Lesson): NotConfirmedLesson {
  const day = formatBerlinDay(lesson.starts_at);
  const time = formatBerlinTimeRange(lesson.starts_at, lesson.ends_at);
  if (day === undefined || time === undefined) {
    throw new Error(`Lesson ${lesson.id} has no readable time.`);
  }
  return {
    id: lesson.id,
    day,
    time,
    studentName: lesson.student_name,
    subject: lesson.subject,
    minutes: lesson.minutes,
    marks: marksOf(lesson),
  };
}

/**
 * Ended lessons nobody confirmed (`GET /billing/lessons?ended=true&confirmed=false`, docs/specs/admin-app.md, L1):
 * past `planned` lessons and the `cancelled` ones the import made from "Abgesagt", in the API's order. A refusal or
 * an answer off the contract throws, and the region shows its error state, never a default.
 */
export async function readNotConfirmed(
  api: KnotumApiClient,
): Promise<NotConfirmedList> {
  const { data, error, response } = await api.GET("/api/v1/billing/lessons", {
    params: { query: { ended: true, confirmed: false, limit: LIMIT } },
  });
  if (error) {
    throw new Error(
      `GET /api/v1/billing/lessons answered ${response.status} ${error.code}.`,
    );
  }
  const page = LessonPage.parse(data);
  return { total: page.total, lessons: page.items.map(toRow) };
}

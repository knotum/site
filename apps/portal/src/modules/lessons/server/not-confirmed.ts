import "server-only";

import * as z from "zod/mini";

import type { KnotumApiClient } from "@knotum/api-client";
import { formatBerlinDay, formatBerlinTimeRange } from "@/lib/format";
import { readAllPages } from "@/lib/read-pages";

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
type Lesson = z.infer<typeof Lesson>;

/** The rows one page asks for: the API's page limit. */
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
 * Lessons nobody confirmed that can be ticked (`GET /billing/lessons?holdable=true&confirmed=false`,
 * docs/specs/admin-app.md, L1): `planned` lessons from 30 minutes before their start and the `cancelled` ones the
 * import made from "Abgesagt", in the API's order. Every page is read (`readAllPages`: 100 rows a page, at most 20
 * pages), so each row the count shows is shown: the lessons that start now come last in the API's order, also one
 * that can be held only since the first page was read. When a lesson can be held is the API's rule and clock
 * (knotum/api SF2-8), never the site's. The count is the API's `total` of the last page read. A refusal or an answer
 * off the contract throws, and the region shows its error state, never a default.
 */
export async function readNotConfirmed(
  api: KnotumApiClient,
): Promise<NotConfirmedList> {
  let total = 0;
  const lessons = await readAllPages(
    "GET /billing/lessons",
    async (offset) => {
      const answer = await api.GET("/api/v1/billing/lessons", {
        params: {
          query: { holdable: true, confirmed: false, limit: LIMIT, offset },
        },
      });
      const page = z.safeParse(z.object({ total: z.int() }), answer.data);
      if (page.success) total = page.data.total;
      return answer;
    },
    Lesson,
  );
  return { total, lessons: lessons.map(toRow) };
}

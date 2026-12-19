import "server-only";

import * as z from "zod/mini";

import type { KnotumApiClient } from "@knotum/api-client";
import { pageOf, readAllPages, readOne } from "@/lib/read-pages";

import {
  eventRow,
  NO_LESSON_REASONS,
  type AssignOptions,
  type EventRow,
} from "../model/event";

/** The region shows the first 100 occurrences, the API's largest page; its count is the read's `total`. */
const EVENTS_LIMIT = 100;
const Reason = z.enum(NO_LESSON_REASONS);

const Event = z.object({
  id: z.string(),
  starts_at: z.string(),
  ends_at: z.string(),
  title_subject: z.nullable(z.string()),
  title_name: z.nullable(z.string()),
  cancelled: z.boolean(),
  reason: z.nullable(Reason),
  changed: z.boolean(),
  vanished: z.boolean(),
  lesson_id: z.nullable(z.string()),
  student_name: z.nullable(z.string()),
  minutes: z.nullable(z.int()),
  last_seen_at: z.string(),
});

const EventPage = pageOf(Event);
const Student = z.object({ id: z.string(), display_name: z.string() });
const Subject = z.object({ label: z.string() });

function readStudents(api: KnotumApiClient) {
  return readAllPages(
    "GET /crm/parties",
    (offset) =>
      api.GET("/api/v1/crm/parties", {
        params: {
          query: { role: "student", type: "person", limit: 100, offset },
        },
      }),
    Student,
  );
}

function readSubjects(api: KnotumApiClient) {
  return readAllPages(
    "GET /billing/subjects",
    (offset) =>
      api.GET("/api/v1/billing/subjects", {
        params: { query: { limit: 100, offset } },
      }),
    Subject,
  );
}

export interface CalendarEventsView {
  /** How many occurrences the API lists: the region's count. */
  total: number;
  rows: EventRow[];
  /** Read only while an occurrence waits for an assignment. */
  options: AssignOptions;
}

/**
 * The region's data: `GET /billing/calendar/events` (with the student of each lesson and the appointment's
 * minutes), and, while an occurrence waits for an assignment, the students to assign it to (`GET /crm/parties`)
 * and the subject labels a lesson can bill (`GET /billing/subjects`). Any read that fails throws.
 */
export async function readCalendarEvents(
  api: KnotumApiClient,
): Promise<CalendarEventsView> {
  const events = await readOne(
    "GET /billing/calendar/events",
    api.GET("/api/v1/billing/calendar/events", {
      params: { query: { limit: EVENTS_LIMIT } },
    }),
    EventPage,
  );
  const waiting = events.items.some(({ lesson_id }) => lesson_id === null);
  const [students, subjects] = await Promise.all([
    waiting ? readStudents(api) : [],
    waiting ? readSubjects(api) : [],
  ]);
  return {
    total: events.total,
    rows: events.items.map(eventRow),
    options: {
      students: students.map(({ id, display_name }) => ({
        id,
        name: display_name,
      })),
      subjects: subjects.map(({ label }) => label),
    },
  };
}

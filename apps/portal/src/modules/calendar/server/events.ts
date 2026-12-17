import "server-only";

import * as z from "zod/mini";

import type { KnotumApiClient } from "@knotum/api-client";

import {
  eventRow,
  NO_LESSON_REASONS,
  type AssignOptions,
  type EventRow,
} from "../model/event";

/** The region shows the first 100 occurrences, the API's largest page; its count is the read's `total`. */
const EVENTS_LIMIT = 100;
/** Students and subjects are read in full, page by page, up to this many pages. */
const MAX_PAGES = 20;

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
  minutes: z.nullable(z.number()),
  last_seen_at: z.string(),
});

const page = <T extends z.core.SomeType>(item: T) =>
  z.object({ items: z.array(item), total: z.number() });

const EventPage = page(Event);
const StudentPage = page(
  z.object({ id: z.string(), display_name: z.string() }),
);
const SubjectPage = page(z.object({ label: z.string() }));

/** A read the API refused: the region shows its error state, as for an answer off the contract. */
class ReadFailed extends Error {
  override name = "ReadFailed";
}

/** The body of a read, or a throw: an error answer or a body off the contract is never a default. */
async function read<T>(
  operation: string,
  call: Promise<{ data?: unknown; response: Response }>,
  schema: z.ZodMiniType<T>,
): Promise<T> {
  const { data, response } = await call;
  if (!response.ok) {
    throw new ReadFailed(`${operation} answered ${response.status}`);
  }
  return schema.parse(data);
}

/** Every item of a paged read, one page of 100 after the other. */
async function readAll<T>(
  operation: string,
  fetchPage: (
    offset: number,
  ) => Promise<{ data?: unknown; response: Response }>,
  schema: z.ZodMiniType<{ items: T[]; total: number }>,
): Promise<T[]> {
  const items: T[] = [];
  for (let pages = 0; pages < MAX_PAGES; pages += 1) {
    const result = await read(operation, fetchPage(items.length), schema);
    items.push(...result.items);
    if (result.items.length === 0 || items.length >= result.total) return items;
  }
  return items;
}

function readStudents(api: KnotumApiClient) {
  return readAll(
    "GET /crm/parties",
    (offset) =>
      api.GET("/api/v1/crm/parties", {
        params: {
          query: { role: "student", type: "person", limit: 100, offset },
        },
      }),
    StudentPage,
  );
}

function readSubjects(api: KnotumApiClient) {
  return readAll(
    "GET /billing/subjects",
    (offset) =>
      api.GET("/api/v1/billing/subjects", {
        params: { query: { limit: 100, offset } },
      }),
    SubjectPage,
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
  const events = await read(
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

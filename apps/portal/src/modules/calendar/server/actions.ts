"use server";

import { refresh } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import * as z from "zod/mini";

import { KnotumApiError, type components } from "@knotum/api-client";
import { loggable } from "@knotum/server/log";
import { calendarEvents as copy } from "@/content/calendar-events";
import { apiFor, requireSession } from "@/modules/auth/server";

import { logAdmin } from "./log";

/** What a row shows after a write: nothing when the API took it (the row leaves on the re-read), else why. */
export type CalendarActionState = { message?: string };

type AssignBody = components["schemas"]["CalendarEventAssignRequest"];
type Operation = "calendar_assign" | "calendar_dismiss";
type Answer = { data?: unknown; error?: unknown; response: Response };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** The contract's bounds of `CalendarEventAssignRequest`. */
const MAX_MINUTES = 1440;
const MAX_SUBJECT = 100;
const MAX_ALIAS = 200;

const Created = z.object({ id: z.string() });

/** Refusals that say the row is stale: the occurrence has its lesson already, or is gone. Its row is re-read. */
const STALE = new Set([
  "calendar_event_already_assigned",
  "calendar_event_not_found",
]);

const text = (value: FormDataEntryValue | null) =>
  typeof value === "string" ? value : "";

const messageFor = (code: string): string =>
  Object.hasOwn(copy.errors.byCode, code)
    ? copy.errors.byCode[code as keyof typeof copy.errors.byCode]
    : copy.errors.generic;

/** The assign's body from the form: exactly the fields chosen, the alias only when it was ticked. */
function assignment(form: FormData): AssignBody | undefined {
  const studentId = text(form.get("student_id"));
  const subject = text(form.get("subject")).trim();
  const minutes = Number(text(form.get("minutes")));
  const alias = text(form.get("alias"));
  const valid =
    UUID.test(studentId) &&
    subject.length > 0 &&
    subject.length <= MAX_SUBJECT &&
    Number.isInteger(minutes) &&
    minutes > 0 &&
    minutes <= MAX_MINUTES &&
    minutes % 15 === 0 &&
    alias.length <= MAX_ALIAS;
  if (!valid) return undefined;
  return {
    student_id: studentId,
    subject,
    minutes,
    ...(alias ? { alias } : {}),
  };
}

/**
 * Sends one write and answers the row. A 2xx re-reads the page (`refresh()`), so the occurrence leaves the region
 * once the API took the write. A refusal says why, by its code, and leaves the row, unless the refusal says the
 * row is stale. A write that got no answer, a 5xx or failed on the site may have happened: it is never retried,
 * the page is read again (Rules of the arc).
 */
async function write(
  operation: Operation,
  eventId: string,
  send: () => Promise<Answer>,
  done: (data: unknown) => Record<string, unknown> = () => ({}),
): Promise<CalendarActionState> {
  let answer: Answer;
  try {
    answer = await send();
  } catch (error) {
    // A session that ended before the call: nothing was sent, and the login's redirect goes on.
    unstable_rethrow(error);
    logAdmin(
      `${operation} failed`,
      error instanceof KnotumApiError
        ? { eventId, cause: error.reason, requestId: error.requestId }
        : {
            eventId,
            cause: "unexpected",
            // The name only: a message may carry data.
            error: error instanceof Error ? error.name : typeof error,
          },
    );
    refresh();
    return { message: copy.errors.unknown };
  }

  const { status } = answer.response;
  if (answer.response.ok) {
    logAdmin(`${operation} ok`, { eventId, ...done(answer.data) });
    refresh();
    return {};
  }
  // The client checked the envelope: an error without one throws above.
  const code = loggable((answer.error as { code: unknown }).code) ?? "";
  if (status >= 500) {
    logAdmin(`${operation} failed`, { eventId, status, code });
    refresh();
    return { message: copy.errors.unknown };
  }
  logAdmin(`${operation} refused`, { eventId, status, code });
  if (STALE.has(code)) refresh();
  return { message: messageFor(code) };
}

/**
 * "Termin anlegen": `POST /billing/calendar/events/{id}/assign` with the student, subject and minutes chosen
 * and, when ticked, the calendar's name as the student's alias (docs/specs/admin-app.md, L10).
 */
export async function assignCalendarEvent(
  eventId: string,
  _previous: CalendarActionState,
  form: FormData,
): Promise<CalendarActionState> {
  const session = await requireSession({ role: "admin" });
  const body = assignment(form);
  if (!UUID.test(eventId) || body === undefined) {
    logAdmin("calendar_assign invalid", { eventId: loggable(eventId) });
    return { message: copy.errors.byCode.validation_error };
  }
  const api = apiFor(session);
  return write(
    "calendar_assign",
    eventId,
    () =>
      api.POST("/api/v1/billing/calendar/events/{event_id}/assign", {
        params: { path: { event_id: eventId } },
        body,
      }),
    (data) => {
      const lesson = Created.safeParse(data);
      return lesson.success ? { lessonId: lesson.data.id } : {};
    },
  );
}

/**
 * "Ausblenden" and "Gesehen": `POST /billing/calendar/events/{id}/dismiss`. Without a lesson the occurrence is
 * not proposed again; with one, the occurrence as last seen is acknowledged and stays quiet until it changes again.
 * A title that names another student or subject is never acknowledged: the next import lists it again.
 */
export async function dismissCalendarEvent(
  eventId: string,
): Promise<CalendarActionState> {
  const session = await requireSession({ role: "admin" });
  if (!UUID.test(eventId)) {
    logAdmin("calendar_dismiss invalid", { eventId: loggable(eventId) });
    return { message: copy.errors.generic };
  }
  const api = apiFor(session);
  return write("calendar_dismiss", eventId, () =>
    api.POST("/api/v1/billing/calendar/events/{event_id}/dismiss", {
      params: { path: { event_id: eventId } },
    }),
  );
}

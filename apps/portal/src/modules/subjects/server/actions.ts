"use server";

import { refresh } from "next/cache";
import { unstable_rethrow } from "next/navigation";

import { KnotumApiError } from "@knotum/api-client";
import { loggable } from "@knotum/server/log";
import { subjects as copy } from "@/content/subjects";
import { apiFor, requireSession } from "@/modules/auth/server";

import { logAdmin, type Operation } from "./log";

/** What the screen shows after a write: nothing when the API took it (the page is read again), else why. */
export type SubjectActionState = { message?: string };

type Answer = { error?: unknown; response: Response };

/** A sevDesk part id as `SubjectPartRequest` takes it. */
const PART_ID = /^[1-9][0-9]{0,17}$/;

/** Refusals that say the page is out of date: it is read again. */
const STALE = new Set([
  "subject_part_changed",
  "sevdesk_part_unknown",
  "subject_not_found",
]);

/** A 502 of the link's own read of sevDesk, before anything is stored: nothing changed, so it is no open outcome. */
const SEVDESK_REFUSALS = new Set(["sevdesk_unavailable", "sevdesk_refused"]);

const text = (value: FormDataEntryValue | null) =>
  typeof value === "string" ? value.trim() : "";
const isId = (value: unknown): value is number =>
  Number.isSafeInteger(value) && (value as number) > 0;

const messageFor = (code: string): string =>
  Object.hasOwn(copy.errors.byCode, code)
    ? copy.errors.byCode[code as keyof typeof copy.errors.byCode]
    : copy.errors.generic;

function invalid(operation: Operation): SubjectActionState {
  logAdmin(`${operation} invalid`, {});
  return { message: copy.errors.byCode.validation_error };
}

/**
 * Sends one write. A 2xx re-reads the page; a refusal says why, by its code. A write that got no answer, or a 5xx
 * the API gives no reason for, may have happened: it is never retried, the page is read again (Rules of the arc).
 */
async function write(
  operation: Operation,
  ids: Record<string, string | number>,
  send: () => Promise<Answer>,
): Promise<SubjectActionState> {
  let answer: Answer;
  try {
    answer = await send();
  } catch (error) {
    // A session that ended before the call: nothing was sent, and the login's redirect goes on.
    unstable_rethrow(error);
    logAdmin(
      `${operation} failed`,
      error instanceof KnotumApiError
        ? { ...ids, cause: error.reason, requestId: error.requestId }
        : {
            ...ids,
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
    logAdmin(`${operation} ok`, ids);
    refresh();
    return {};
  }
  // The client checked the envelope: an error without one throws above.
  const code = loggable((answer.error as { code: unknown }).code) ?? "";
  if (status >= 500 && !SEVDESK_REFUSALS.has(code)) {
    logAdmin(`${operation} failed`, { ...ids, status, code });
    refresh();
    return { message: copy.errors.unknown };
  }
  logAdmin(`${operation} refused`, { ...ids, status, code });
  if (STALE.has(code)) refresh();
  return { message: messageFor(code) };
}

/**
 * "Verknüpfen" and "Ändern": `PUT /billing/subject-parts/{id}` with the part chosen and the one the visitor saw, so a
 * link someone else changed meanwhile is refused, never overwritten.
 */
export async function linkSubject(
  subjectId: number,
  seenPartId: string | null,
  _previous: SubjectActionState,
  form: FormData,
): Promise<SubjectActionState> {
  const session = await requireSession({ role: "admin" });
  const partId = text(form.get("part_id"));
  const seen = seenPartId === null || PART_ID.test(seenPartId);
  if (!isId(subjectId) || !PART_ID.test(partId) || !seen) {
    return invalid("subject_link");
  }
  return write("subject_link", { subjectId, partId }, () =>
    apiFor(session).PUT("/api/v1/billing/subject-parts/{subject_id}", {
      params: { path: { subject_id: subjectId } },
      body: { part_id: partId, expected_part_id: seenPartId },
    }),
  );
}

/** "Trennen": `DELETE /billing/subject-parts/{id}`. Its open lessons cannot be invoiced until it is linked again. */
export async function unlinkSubject(
  subjectId: number,
): Promise<SubjectActionState> {
  const session = await requireSession({ role: "admin" });
  if (!isId(subjectId)) return invalid("subject_unlink");
  return write("subject_unlink", { subjectId }, () =>
    apiFor(session).DELETE("/api/v1/billing/subject-parts/{subject_id}", {
      params: { path: { subject_id: subjectId } },
    }),
  );
}

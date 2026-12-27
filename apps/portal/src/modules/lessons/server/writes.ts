import "server-only";

import * as z from "zod/mini";

import {
  KnotumApiError,
  type components,
  type KnotumApiClient,
} from "@knotum/api-client";

import {
  CALENDAR_STATES,
  LESSON_STATUSES,
  type ShownLesson,
} from "../model/cancellation";

/** How one write ended, with what the log and the row's message need. */
export type WriteOutcome =
  | { result: "confirmed" }
  | { result: "refused"; code: string; status: number }
  | {
      result: "uncertain";
      status?: number;
      cause?: string;
      requestId?: string;
    };

type Answer = Promise<{
  error?: { code: string };
  response: Response;
}>;

/**
 * Sends one write and sorts its answer. A server error or no usable answer (a timeout, a broken connection, an
 * answer off the contract) is `uncertain`: the write may have happened, so it is never retried blindly and the
 * list is read again (docs/specs/admin-app.md, Rules of the arc).
 */
async function send(write: () => Answer): Promise<WriteOutcome> {
  try {
    const { error, response } = await write();
    if (response.ok) return { result: "confirmed" };
    if (response.status >= 500 || !error) {
      return { result: "uncertain", status: response.status };
    }
    return { result: "refused", code: error.code, status: response.status };
  } catch (error) {
    if (!(error instanceof KnotumApiError)) throw error;
    return {
      result: "uncertain",
      cause: error.reason,
      requestId: error.requestId,
    };
  }
}

const lesson = (lessonId: string) => ({ path: { lesson_id: lessonId } });

/** Why a write from a row that may be outdated was not sent. */
export type NotSent =
  /** Since the page showed the lesson, it was confirmed or changed: the first difference found. */
  | {
      result: "outdated";
      cause: "confirmed" | "status" | "calendar_state" | "start" | "minutes";
    }
  /** The lesson could not be read, so whether it is still as shown is open. */
  | {
      result: "unchecked";
      code?: string;
      status?: number;
      cause?: string;
      requestId?: string;
    };

/** The fields of a lesson the check before a write needs. */
const Current = z.object({
  confirmed_at: z.nullable(z.string()),
  status: z.enum(LESSON_STATUSES),
  calendar_state: z.enum(CALENDAR_STATES),
  starts_at: z.iso.datetime({ offset: true }),
  minutes: z.int(),
});

/**
 * Before a write from a lesson the page showed as not confirmed (docs/specs/admin-app.md, L1 and L6): reads the lesson
 * again and compares it with what the page showed. A status set by `PATCH` clears a recorded cancellation and a `PUT`
 * replaces it, so a row older than the lesson would overwrite a decision unseen. What the calendar import changes
 * confirms nothing: a lesson cancelled in the calendar shows it in its status or, once a person touched the lesson,
 * only in its mark, and "Gehalten" would bill it; one moved to another day would get a cancellation for a day nobody
 * saw. "Gehalten" would overwrite a duration changed since, and a cancellation could bill it unseen: B4 compares it
 * whatever is chosen there, only "Ausgefallen" leaves `minutes` out. Undefined while the lesson is as shown: the write
 * may go out, still once and never retried. Two clicks within the same moment can overtake each other; the contract has
 * no condition for a write.
 */
export async function outdatedRow(
  api: KnotumApiClient,
  lessonId: string,
  shown: Omit<ShownLesson, "minutes"> & Partial<Pick<ShownLesson, "minutes">>,
): Promise<NotSent | undefined> {
  try {
    const { data, error, response } = await api.GET(
      "/api/v1/billing/lessons/{lesson_id}",
      { params: lesson(lessonId) },
    );
    if (!response.ok) {
      return {
        result: "unchecked",
        code: error?.code,
        status: response.status,
      };
    }
    const read = Current.safeParse(data);
    if (!read.success) return { result: "unchecked", cause: "off_contract" };
    const now = read.data;
    const cause =
      now.confirmed_at !== null
        ? "confirmed"
        : now.status !== shown.status
          ? "status"
          : now.calendar_state !== shown.calendarState
            ? "calendar_state"
            : Date.parse(now.starts_at) !== Date.parse(shown.startsAt)
              ? "start"
              : shown.minutes !== undefined && now.minutes !== shown.minutes
                ? "minutes"
                : undefined;
    return cause && { result: "outdated", cause };
  } catch (error) {
    if (!(error instanceof KnotumApiError)) throw error;
    return {
      result: "unchecked",
      cause: error.reason,
      requestId: error.requestId,
    };
  }
}

/** The one field of a created lesson the site needs: its id, for the log. */
const Created = z.object({ id: z.string() });

/** How a create ended: as any write, and when the API took it, the new lesson's id. */
export type CreateOutcome =
  | { result: "confirmed"; lessonId: string }
  | Exclude<WriteOutcome, { result: "confirmed" }>;

/**
 * "Eintragen" in A4 (docs/specs/admin-app.md, L3): one `POST /billing/lessons` with the body as built. A 2xx
 * without the lesson it created is off the contract: the lesson may exist, so it is `uncertain`, never retried.
 */
async function create(
  api: KnotumApiClient,
  body: components["schemas"]["LessonCreateRequest"],
): Promise<CreateOutcome> {
  let created: string | undefined;
  const outcome = await send(async () => {
    const answer = await api.POST("/api/v1/billing/lessons", { body });
    created = Created.safeParse(answer.data).data?.id;
    return answer;
  });
  if (outcome.result !== "confirmed") return outcome;
  return created === undefined
    ? { result: "uncertain", cause: "off_contract" }
    : { result: "confirmed", lessonId: created };
}

/** The one field of `resolve-payer`'s answer the popover needs: whether a payer is stored now. */
const LessonPayer = z.object({
  billable: z.boolean(),
  payer_id: z.nullable(z.string()),
});

/** How "Neu ermitteln" ended: as any write, and when the API took it, whether a billable lesson still has no payer. */
export type ResolveOutcome =
  /** `payerMissing`: a billable lesson that still has no payer (its student has several). */
  | { result: "confirmed"; payerMissing: boolean }
  | Exclude<WriteOutcome, { result: "confirmed" }>;

/**
 * "Neu ermitteln" in the popover (docs/specs/admin-app.md, L2): one `POST /billing/lessons/{id}/resolve-payer`. A
 * 2xx without its payer is off the contract: the payer may be stored, so it is `uncertain`, never retried. A lesson
 * that is no longer billable needs no payer: its `payer_id: null` is no missing payer.
 */
async function resolvePayer(
  api: KnotumApiClient,
  lessonId: string,
): Promise<ResolveOutcome> {
  let payer: z.infer<typeof LessonPayer> | undefined;
  const outcome = await send(async () => {
    const answer = await api.POST(
      "/api/v1/billing/lessons/{lesson_id}/resolve-payer",
      { params: lesson(lessonId) },
    );
    payer = LessonPayer.safeParse(answer.data).data;
    return answer;
  });
  if (outcome.result !== "confirmed") return outcome;
  return payer === undefined
    ? { result: "uncertain", cause: "off_contract" }
    : {
        result: "confirmed",
        payerMissing: payer.billable && payer.payer_id === null,
      };
}

/**
 * The module's writes, one API operation each: A4's create (L3), the popover's update and "Neu ermitteln" (L2),
 * B4's cancellation (L6) and the three outcomes of a not-confirmed row (L1); the cancellation and the outcomes each
 * confirm the lesson (`billing.md` decision AA).
 */
export const lessonWrites = {
  create,
  resolvePayer,
  /**
   * "Speichern" in the popover (L2): one `PATCH` with the changed fields as built, never a `status`, so it
   * confirms nothing (`billing.md` decision AA).
   */
  update: (
    api: KnotumApiClient,
    lessonId: string,
    body: components["schemas"]["LessonUpdateRequest"],
  ) =>
    send(() =>
      api.PATCH("/api/v1/billing/lessons/{lesson_id}", {
        params: lesson(lessonId),
        body,
      }),
    ),
  /** "Gehalten": one `PATCH` with the status and the minutes only. */
  held: (api: KnotumApiClient, lessonId: string, minutes: number) =>
    send(() =>
      api.PATCH("/api/v1/billing/lessons/{lesson_id}", {
        params: lesson(lessonId),
        body: { status: "held", minutes },
      }),
    ),
  /** "Ausgefallen": one `PATCH` with the status only; a `not_held` lesson costs nothing. */
  notHeld: (api: KnotumApiClient, lessonId: string) =>
    send(() =>
      api.PATCH("/api/v1/billing/lessons/{lesson_id}", {
        params: lesson(lessonId),
        body: { status: "not_held" },
      }),
    ),
  /**
   * "Absage speichern" in B4 (L6): one `PUT` with kind, time, channel, status, `billable` and reason as built; it
   * replaces the stored cancellation.
   */
  cancellation: (
    api: KnotumApiClient,
    lessonId: string,
    body: components["schemas"]["CancellationRequest"],
  ) =>
    send(() =>
      api.PUT("/api/v1/billing/lessons/{lesson_id}/cancellation", {
        params: lesson(lessonId),
        body,
      }),
    ),
  /**
   * "Absage < 24 h": the family's late cancellation, billed, without a time (AD-16, `billing.md` decision AC).
   */
  lateCancellation: (api: KnotumApiClient, lessonId: string) =>
    send(() =>
      api.PUT("/api/v1/billing/lessons/{lesson_id}/cancellation", {
        params: lesson(lessonId),
        body: { kind: "family", status: "cancelled", billable: true },
      }),
    ),
};

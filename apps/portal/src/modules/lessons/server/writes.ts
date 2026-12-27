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
  data?: unknown;
  error?: { code: string };
  response: Response;
}>;

/**
 * Sends one write and sorts its answer. A server error or no usable answer (a timeout, a broken connection, an
 * answer off the contract) is `uncertain`: the write may have happened, so it is never retried blindly and the
 * list is read again (docs/specs/admin-app.md, Rules of the arc).
 */
async function send<T extends { result: "confirmed" }>(
  write: () => Answer,
  confirm: (data: unknown) => T | undefined,
  status = 200,
): Promise<T | Exclude<WriteOutcome, { result: "confirmed" }>> {
  try {
    const { data, error, response } = await write();
    if (response.ok) {
      const confirmed = response.status === status ? confirm(data) : undefined;
      return (
        confirmed ?? {
          result: "uncertain",
          cause: "off_contract",
          status: response.status,
        }
      );
    }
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

/** Compare instants, as the API answers a Berlin time in UTC. */
const instant = (sent: string) =>
  z.iso
    .datetime({ offset: true })
    .check(z.refine((value) => Date.parse(value) === Date.parse(sent)));

/** Keep the answer itself out of the result, which also supplies the log context. */
const matches = (schema: z.ZodMiniType) => (data: unknown) =>
  schema.safeParse(data).success ? { result: "confirmed" as const } : undefined;

const confirmedAt = z.iso.datetime({ offset: true });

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
  const created = z.object({
    id: z.guid(),
    student_id: z.literal(body.student_id),
    subject: z.literal(body.subject),
    starts_at: instant(body.starts_at),
    minutes: z.literal(body.minutes),
    note: z.literal(body.note ?? null),
    own_rate_cents_per_hour: z.literal(body.rate_cents_per_hour ?? null),
    status: z.literal(body.status),
    billable: z.literal(body.status === "held"),
    confirmed_at: body.status === "held" ? confirmedAt : z.null(),
  });
  return send(
    () => api.POST("/api/v1/billing/lessons", { body }),
    (data) => {
      const parsed = created.safeParse(data);
      if (parsed.success)
        return { result: "confirmed", lessonId: parsed.data.id };
    },
    201,
  );
}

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
  const payer = z.object({
    lesson_id: z.literal(lessonId),
    billable: z.boolean(),
    payer_id: z.nullable(z.guid()),
  });
  return send(
    () =>
      api.POST("/api/v1/billing/lessons/{lesson_id}/resolve-payer", {
        params: lesson(lessonId),
      }),
    (data) => {
      const parsed = payer.safeParse(data);
      if (parsed.success)
        return {
          result: "confirmed",
          payerMissing: parsed.data.billable && parsed.data.payer_id === null,
        };
    },
  );
}

/** Only an outcome confirms a lesson. A plain edit must echo the fields it changed, including a cleared own rate. */
function patch(
  api: KnotumApiClient,
  lessonId: string,
  body: components["schemas"]["LessonUpdateRequest"],
) {
  const { status, minutes, starts_at, rate_cents_per_hour, note } = body;
  return send(
    () =>
      api.PATCH("/api/v1/billing/lessons/{lesson_id}", {
        params: lesson(lessonId),
        body,
      }),
    matches(
      z.object({
        id: z.literal(lessonId),
        ...(status !== undefined && {
          status: z.literal(status),
          confirmed_at: confirmedAt,
          billable: z.literal(status === "held"),
        }),
        ...(minutes !== undefined && { minutes: z.literal(minutes) }),
        ...(starts_at !== undefined && { starts_at: instant(starts_at) }),
        ...(rate_cents_per_hour !== undefined && {
          own_rate_cents_per_hour: z.literal(rate_cents_per_hour),
        }),
        ...(note !== undefined && { note: z.literal(note) }),
      }),
    ),
  );
}

/** The shortcut and B4 both replace a cancellation, including fields left empty. */
function cancellation(
  api: KnotumApiClient,
  lessonId: string,
  body: components["schemas"]["CancellationRequest"],
) {
  return send(
    () =>
      api.PUT("/api/v1/billing/lessons/{lesson_id}/cancellation", {
        params: lesson(lessonId),
        body,
      }),
    matches(
      z.object({
        id: z.literal(lessonId),
        status: z.literal(body.status),
        confirmed_at: confirmedAt,
        billable: z.literal(body.billable),
        cancellation: z.object({
          kind: z.literal(body.kind),
          cancelled_at: body.cancelled_at
            ? instant(body.cancelled_at)
            : z.null(),
          channel: z.literal(body.channel ?? null),
          reason: z.literal(body.reason ?? null),
        }),
      }),
    ),
  );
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
  update: patch,
  /** "Gehalten": one `PATCH` with the status and the minutes only. */
  held: (api: KnotumApiClient, lessonId: string, minutes: number) =>
    patch(api, lessonId, { status: "held", minutes }),
  /** "Ausgefallen": one `PATCH` with the status only. */
  notHeld: (api: KnotumApiClient, lessonId: string) =>
    patch(api, lessonId, { status: "not_held" }),
  cancellation,
  /** "Absage < 24 h": the family's late cancellation, billed, without a time (AD-16). */
  lateCancellation: (api: KnotumApiClient, lessonId: string) =>
    cancellation(api, lessonId, {
      kind: "family",
      status: "cancelled",
      billable: true,
    }),
};

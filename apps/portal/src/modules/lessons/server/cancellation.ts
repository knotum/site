import "server-only";

import * as z from "zod/mini";

import {
  KnotumApiError,
  type components,
  type KnotumApiClient,
} from "@knotum/api-client";
import {
  berlinTimestamp,
  formatBerlinDate,
  formatBerlinDay,
  formatBerlinTime,
  formatBerlinTimeRange,
} from "@/lib/format";

import {
  BILLINGS,
  CALENDAR_STATES,
  CANCELLATION_CHANNELS,
  CANCELLATION_KINDS,
  CANCELLATION_REASONS,
  CANCELLATION_STATUSES,
  KIND_FIELDS,
  LESSON_STATUSES,
  type CalendarState,
  type CancellableLesson,
  type CancellationInputs,
  type CancellationPreviewInput,
  type CancellationPreviewView,
  type LessonStatus,
  type OpeningTime,
} from "../model/cancellation";

type CancellationBody = components["schemas"]["CancellationRequest"];
type PreviewBody = components["schemas"]["CancellationPreviewRequest"];

const timestamp = z.iso.datetime({ offset: true });

/** The recorded cancellation of the API's `LessonResponse`, as B4 starts from it. */
export const LessonCancellationFields = z.object({
  kind: z.enum(CANCELLATION_KINDS),
  cancelled_at: z.nullable(timestamp),
  channel: z.nullable(z.enum(CANCELLATION_CHANNELS)),
  reason: z.nullable(z.enum(CANCELLATION_REASONS)),
});

/** The fields of the API's `LessonResponse` B4 reads, beside the popover's. */
export const CancellableLessonFields = {
  subject: z.string(),
  status: z.enum(LESSON_STATUSES),
  calendar_state: z.enum(CALENDAR_STATES),
  billable: z.boolean(),
  cancellation: z.nullable(LessonCancellationFields),
  confirmed_at: z.nullable(timestamp),
};

type Lesson = {
  starts_at: string;
  ends_at: string;
  minutes: number;
  subject: string;
  status: LessonStatus;
  calendar_state: CalendarState;
  billable: boolean;
  cancellation: z.infer<typeof LessonCancellationFields> | null;
  confirmed_at: string | null;
};

/** An instant as a `datetime-local` input holds it in Berlin, `2026-12-07T16:30`. */
function berlinDateTime(instant: string): string {
  const date = formatBerlinDate(instant);
  const time = formatBerlinTime(instant);
  return date && time ? `${date}T${time}` : "";
}

/** The recorded cancellation as B4's inputs, or null without one (a status set through `PATCH` clears it). */
function storedOf(lesson: Lesson): CancellationInputs | null {
  const { cancellation, status } = lesson;
  if (
    cancellation === null ||
    (status !== "cancelled" && status !== "not_held")
  ) {
    return null;
  }
  return {
    kind: cancellation.kind,
    cancelledAt:
      cancellation.cancelled_at === null
        ? ""
        : berlinDateTime(cancellation.cancelled_at),
    channel: cancellation.channel ?? "",
    status,
    billing: status === "cancelled" ? (lesson.billable ? "bill" : "waive") : "",
    reason: cancellation.reason ?? "",
  };
}

/**
 * What B4 starts from (docs/specs/admin-app.md, L6): the lesson's day and time in Berlin, what a write compares and
 * whether somebody had confirmed it when the page read it, and its recorded cancellation.
 */
export function toCancellableLesson(
  lesson: Lesson & { id: string },
): CancellableLesson {
  const day = formatBerlinDay(lesson.starts_at);
  const time = formatBerlinTimeRange(lesson.starts_at, lesson.ends_at);
  if (day === undefined || time === undefined) {
    throw new Error(`Lesson ${lesson.id} has no readable time.`);
  }
  return {
    subject: lesson.subject,
    day,
    time,
    shown: {
      status: lesson.status,
      calendarState: lesson.calendar_state,
      startsAt: lesson.starts_at,
      minutes: lesson.minutes,
    },
    confirmed: lesson.confirmed_at !== null,
    stored: storedOf(lesson),
  };
}

const Start = z.object({ starts_at: timestamp });

/**
 * "Abgesagt am" as B4 opens on a lesson without a recorded cancellation: now in Berlin, cut to the whole minute, while
 * the lesson has not started, else empty. The lesson is read anew and this server's clock decides, as the page may be
 * hours old and the browser's clock may be wrong. A read that fails, or is off the contract, leaves it empty too: a
 * time to enter, never one made up.
 */
export async function readOpeningTime(
  api: KnotumApiClient,
  lessonId: string,
): Promise<OpeningTime> {
  try {
    const { data } = await api.GET("/api/v1/billing/lessons/{lesson_id}", {
      params: { path: { lesson_id: lessonId } },
    });
    const lesson = Start.safeParse(data);
    const now = Date.now();
    return {
      cancelledAt:
        lesson.success && now < Date.parse(lesson.data.starts_at)
          ? berlinDateTime(new Date(now).toISOString())
          : "",
    };
  } catch (error) {
    if (error instanceof KnotumApiError) return { cancelledAt: "" };
    throw error;
  }
}

/** "Abgesagt am" as the API takes it: the Berlin wall time with its offset, on the whole minute. */
function cancelledAtOf(typed: string): string | undefined {
  const [day = "", time = ""] = typed.trim().split("T");
  return berlinTimestamp(day, time);
}

/** Why B4's inputs cannot be sent; nothing was. */
export type CancellationProblem =
  "invalid" | "missing_time" | "missing_status" | "missing_billing";

const optional = <T extends readonly [string, ...string[]]>(values: T) =>
  z.optional(z.enum(values));

/** B4's form as the action reads it: `""` and absent are the same, none chosen. */
const CancellationForm = z.object({
  kind: z.enum(CANCELLATION_KINDS),
  cancelledAt: z.optional(z.string()),
  channel: optional(CANCELLATION_CHANNELS),
  status: optional(CANCELLATION_STATUSES),
  billing: optional(BILLINGS),
  reason: optional(CANCELLATION_REASONS),
  timeUnknown: z.optional(z.literal("stored")),
});

/**
 * The `PUT` body of "Absage speichern" (docs/specs/admin-app.md, B4 and L6): kind, time, channel, status, the
 * billing decision and the reason as the dialog shows them, in one call. The fields follow the kind as B4 offers
 * them: a no-show sends no time and no channel; "Abgesagt am" is required for the others, except for a family's
 * cancellation stored without one (`timeUnknown`), which stays without a time rather than get one nobody knows.
 * `billable` is the
 * "Abrechnung" chosen for a `cancelled` status, else false; the reason goes only with `cancelled`, as the chips
 * show only then. A `PUT` replaces the stored cancellation, so a field left empty is not sent and clears it.
 */
export function cancellationRequest(
  fields: Readonly<Record<string, string | undefined>>,
): CancellationBody | CancellationProblem {
  const parsed = CancellationForm.safeParse(
    Object.fromEntries(
      Object.entries(fields).filter(([, value]) => value !== ""),
    ),
  );
  if (!parsed.success) return "invalid";
  const { kind, channel, status, billing, reason } = parsed.data;
  if (status === undefined) return "missing_status";
  if (status === "cancelled" && billing === undefined) {
    return "missing_billing";
  }

  const body: CancellationBody = {
    kind,
    status,
    billable: status === "cancelled" && billing === "bill",
  };
  if (KIND_FIELDS[kind].timed) {
    if (parsed.data.cancelledAt !== undefined) {
      const cancelledAt = cancelledAtOf(parsed.data.cancelledAt);
      if (cancelledAt === undefined) return "invalid";
      body.cancelled_at = cancelledAt;
    } else if (kind !== "family" || parsed.data.timeUnknown === undefined) {
      return "missing_time";
    }
    if (channel !== undefined) body.channel = channel;
  }
  if (status === "cancelled" && reason !== undefined) body.reason = reason;
  return body;
}

/**
 * The preview's body for B4's kind and "Abgesagt am" (`POST …/cancellation/preview`); undefined while the
 * maintainer's cancellation has no time, or a time the site cannot send, as the preview would only refuse it. A
 * family's without a time gets the amount and no suggestion.
 */
export function previewRequest(
  input: Omit<CancellationPreviewInput, "lessonId">,
): PreviewBody | undefined {
  if (
    !KIND_FIELDS[input.kind].timed ||
    (input.kind === "family" && input.cancelledAt.trim() === "")
  ) {
    return { kind: input.kind };
  }
  const cancelledAt = cancelledAtOf(input.cancelledAt);
  return cancelledAt === undefined
    ? undefined
    : { kind: input.kind, cancelled_at: cancelledAt };
}

const Preview = z.object({
  amount_cents: z.int(),
  minutes_before: z.nullable(z.int()),
  notice: z.nullable(z.enum(["late", "in_time"])),
  suggest_billable: z.nullable(z.boolean()),
});

/**
 * The API's preview of a cancellation not yet saved: its amount, `minutes_before` and the 24-hour suggestion, as
 * they came. A read that stores nothing; any failure or an answer off the contract shows no banner, never a
 * default.
 */
export async function readCancellationPreview(
  api: KnotumApiClient,
  lessonId: string,
  body: PreviewBody,
): Promise<CancellationPreviewView> {
  try {
    const { data } = await api.POST(
      "/api/v1/billing/lessons/{lesson_id}/cancellation/preview",
      { params: { path: { lesson_id: lessonId } }, body },
    );
    const preview = Preview.safeParse(data);
    if (!preview.success) return { status: "failed" };
    return {
      status: "previewed",
      amountCents: preview.data.amount_cents,
      minutesBefore: preview.data.minutes_before,
      notice: preview.data.notice,
      suggestBillable: preview.data.suggest_billable,
    };
  } catch (error) {
    if (error instanceof KnotumApiError) return { status: "failed" };
    throw error;
  }
}

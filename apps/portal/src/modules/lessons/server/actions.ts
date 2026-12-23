"use server";

import { refresh } from "next/cache";
import * as z from "zod/mini";

import {
  addLesson as addCopy,
  editLesson as editCopy,
  notConfirmed,
  recordCancellation as cancelCopy,
} from "@/content/lessons";
import { apiFor, requireSession } from "@/modules/auth/server";

import type {
  AddLessonState,
  PayerView,
  QuoteInput,
  QuoteView,
} from "../model/add-lesson";
import {
  CALENDAR_STATES,
  CANCELLATION_KINDS,
  LESSON_STATUSES,
  type CancellationPreviewInput,
  type CancellationPreviewView,
  type OpeningTime,
  type RecordCancellationState,
} from "../model/cancellation";
import type {
  EditLessonState,
  LessonInputs,
  ResolvePayerState,
} from "../model/edit-lesson";
import type { ConfirmState } from "../model/not-confirmed";
import {
  createRequest,
  quoteRequest,
  readPayer,
  readQuote,
  type InputProblem,
} from "./add-lesson";
import {
  cancellationRequest,
  previewRequest,
  readCancellationPreview,
  readOpeningTime,
} from "./cancellation";
import { updateRequest } from "./edit-lesson";
import { logLessonWrite } from "./log";
import {
  lessonWrites,
  outdatedRow,
  type NotSent,
  type WriteOutcome,
} from "./writes";

/** What the page showed of a lesson, only compared with it and never sent. */
const Shown = z.object({
  status: z.enum(LESSON_STATUSES),
  calendarState: z.enum(CALENDAR_STATES),
  startsAt: z.iso.datetime({ offset: true }),
  minutes: z.int(),
});

/**
 * A row's form: the lesson, what the page showed of it, the outcome its button names and, for "Gehalten", the chosen
 * minutes.
 */
const ConfirmInput = z.union([
  z.object({
    lessonId: z.guid(),
    shown: Shown,
    outcome: z.literal("held"),
    // The contract's minutes: a multiple of 15, above 0, at most a day.
    minutes: z.int().check(z.positive(), z.multipleOf(15), z.lte(1440)),
  }),
  z.object({
    lessonId: z.guid(),
    shown: Shown,
    outcome: z.enum(["not_held", "late_cancellation"]),
  }),
]);

const field = (form: FormData, name: string) => {
  const value = form.get(name);
  return typeof value === "string" ? value : undefined;
};

type ConfirmInput = z.infer<typeof ConfirmInput>;

/** The one API write of an outcome. */
function write(api: ReturnType<typeof apiFor>, input: ConfirmInput) {
  switch (input.outcome) {
    case "held":
      return lessonWrites.held(api, input.lessonId, input.minutes);
    case "not_held":
      return lessonWrites.notHeld(api, input.lessonId);
    case "late_cancellation":
      return lessonWrites.lateCancellation(api, input.lessonId);
  }
}

/** The message for the API's code, never its `detail`; `otherwise` for a code without one. */
const messageByCode = (
  errors: Readonly<Record<string, string>>,
  code: string | undefined,
  otherwise: string,
) =>
  code !== undefined && Object.hasOwn(errors, code) ? errors[code]! : otherwise;

/** What an outdated row says, in the row's or B4's words: what differs first. */
const outdatedMessage = (
  copy: Readonly<Record<"outdated" | "changed" | "minutesChanged", string>>,
  { cause }: Extract<NotSent, { result: "outdated" }>,
) =>
  cause === "confirmed"
    ? copy.outdated
    : cause === "minutes"
      ? copy.minutesChanged
      : copy.changed;

/** The row's state for a write that did not confirm. */
function stateFor(
  outcome: Exclude<WriteOutcome, { result: "confirmed" }> | NotSent,
): ConfirmState {
  const { errors } = notConfirmed;
  switch (outcome.result) {
    case "uncertain":
      return { message: notConfirmed.uncertain, uncertain: true };
    case "outdated":
      return {
        message: outdatedMessage(notConfirmed, outcome),
        outdated: true,
      };
    case "unchecked":
      return {
        message: messageByCode(errors, outcome.code, notConfirmed.unchecked),
      };
    case "refused":
      return {
        message: messageByCode(errors, outcome.code, notConfirmed.failed),
      };
  }
}

/**
 * Confirms a not-confirmed lesson with the outcome of the button pressed (docs/specs/admin-app.md, L1): one API
 * write, then the page is read again, so the row leaves only once the API confirmed. The lesson is read before it: once
 * it is no longer as the page showed it (`outdatedRow`), or when that read fails, nothing is sent. A refusal or a
 * failed read leaves the list as it is and shows its message on the row; an uncertain answer or an outdated row reads
 * the list again and says so above it.
 */
export async function confirmLesson(
  _previous: ConfirmState,
  form: FormData,
): Promise<ConfirmState> {
  const session = await requireSession({ role: "admin" });
  const minutes = field(form, "minutes");
  const shownMinutes = field(form, "shownMinutes");
  const input = ConfirmInput.safeParse({
    lessonId: field(form, "lessonId"),
    shown: {
      status: field(form, "shownStatus"),
      calendarState: field(form, "shownCalendarState"),
      startsAt: field(form, "shownStart"),
      minutes: shownMinutes === undefined ? undefined : Number(shownMinutes),
    },
    outcome: field(form, "outcome"),
    minutes: minutes === undefined ? undefined : Number(minutes),
  });
  if (!input.success) {
    logLessonWrite("invalid_input", {});
    return { message: notConfirmed.failed };
  }

  const { lessonId, outcome } = input.data;
  const shown = {
    ...input.data.shown,
    // "Ausgefallen" sends no duration and bills nothing, so another one is no reason to hold it back.
    minutes: outcome === "not_held" ? undefined : input.data.shown.minutes,
  };
  const api = apiFor(session);
  const written =
    (await outdatedRow(api, lessonId, shown)) ?? (await write(api, input.data));
  const { result, ...context } = written;
  logLessonWrite(`${outcome} ${result}`, { lessonId, ...context });

  if (result !== "refused" && result !== "unchecked") refresh();
  return written.result === "confirmed" ? {} : stateFor(written);
}

const inputMessage = (problem: InputProblem) =>
  problem === "invalid_rate" ? addCopy.invalidRate : addCopy.invalid;

/**
 * "Eintragen" in A4 (docs/specs/admin-app.md, L3): one `POST /billing/lessons` with what the dialog shows, then the
 * page is read again, so a past lesson left unticked shows up in "Noch nicht bestätigt". A refusal keeps the
 * dialog open with its message by code and changes nothing; an answer that leaves it open whether the lesson
 * exists (a timeout, a server error, an answer off the contract) reads the page again and is never retried.
 */
export async function addLesson(
  _previous: AddLessonState,
  form: FormData,
): Promise<AddLessonState> {
  const session = await requireSession({ role: "admin" });
  const body = createRequest(form);
  if (typeof body === "string") {
    logLessonWrite("lesson_create invalid_input", {});
    return { status: "refused", message: inputMessage(body) };
  }

  const written = await lessonWrites.create(apiFor(session), body);
  const { result, ...context } = written;
  logLessonWrite(`lesson_create ${result}`, context);

  switch (written.result) {
    case "confirmed":
      refresh();
      return { status: "created" };
    case "uncertain":
      refresh();
      return { status: "uncertain", message: addCopy.uncertain };
    case "refused":
      return {
        status: "refused",
        message: messageByCode(addCopy.errors, written.code, addCopy.failed),
      };
  }
}

/**
 * The amount and payer A4 and the popover show for their current inputs: the API's quote
 * (`POST /billing/lessons/quote`; an edit names its lesson, so the amount shown is the one stored), a read that stores
 * nothing, so no refresh and no log line (AD-13).
 */
export async function quoteLesson(input: QuoteInput): Promise<QuoteView> {
  const session = await requireSession({ role: "admin" });
  const body = quoteRequest({
    studentId: String(input?.studentId ?? ""),
    date: String(input?.date ?? ""),
    time: String(input?.time ?? ""),
    minutes: String(input?.minutes ?? ""),
    rate: String(input?.rate ?? ""),
    lesson: input?.lesson && {
      id: String(input.lesson.id ?? ""),
      rate: String(input.lesson.rate ?? ""),
    },
  });
  if (body === "invalid_rate") {
    return { status: "failed", rateMessage: addCopy.invalidRate };
  }
  if (body === "invalid") return { status: "invalid" };
  return readQuote(apiFor(session), body);
}

/** Whether several parties pay for the chosen student (`GET /billing/students/{id}/payer`), A4's mark. */
export async function readStudentPayer(
  studentId: string,
): Promise<PayerView | null> {
  const session = await requireSession({ role: "admin" });
  if (!z.guid().safeParse(studentId).success) return null;
  return (await readPayer(apiFor(session), studentId)) ?? null;
}

/** The lesson as the popover opened it: its id and its inputs' first values, bound to the popover's action. */
const EditStart = z.object({
  lessonId: z.guid(),
  date: z.string(),
  time: z.string(),
  minutes: z.string(),
  rate: z.string(),
  note: z.string(),
});
export type EditStart = Readonly<{ lessonId: string }> & LessonInputs;

const editMessage = (code: string) =>
  messageByCode(editCopy.errors, code, editCopy.failed);

/**
 * "Speichern" in the popover "Termin bearbeiten" (docs/specs/admin-app.md, L2): one `PATCH` with the fields that
 * differ from the lesson as the popover opened it, then the page is read again, so "Betrag" is the API's. Nothing
 * changed sends nothing. A refusal keeps the popover open with its message by code and changes nothing; an answer
 * that leaves it open whether the change is stored reads the page again and is never retried.
 */
export async function editLesson(
  start: EditStart,
  _previous: EditLessonState,
  form: FormData,
): Promise<EditLessonState> {
  const session = await requireSession({ role: "admin" });
  const opened = EditStart.safeParse(start);
  const body = opened.success
    ? updateRequest(opened.data, {
        date: field(form, "date") ?? "",
        time: field(form, "time") ?? "",
        minutes: field(form, "minutes") ?? "",
        rate: field(form, "rate") ?? "",
        note: field(form, "note") ?? "",
      })
    : "invalid";
  if (!opened.success || typeof body === "string") {
    logLessonWrite("lesson_update invalid_input", {});
    return {
      status: "refused",
      message:
        body === "invalid_rate" ? editCopy.invalidRate : editCopy.invalid,
    };
  }
  if (Object.keys(body).length === 0) return { status: "unchanged" };

  const { lessonId } = opened.data;
  const written = await lessonWrites.update(apiFor(session), lessonId, body);
  const { result, ...context } = written;
  logLessonWrite(`lesson_update ${result}`, { lessonId, ...context });

  switch (written.result) {
    case "confirmed":
      refresh();
      return { status: "saved" };
    case "uncertain":
      refresh();
      return { status: "uncertain", message: editCopy.uncertain };
    case "refused":
      return { status: "refused", message: editMessage(written.code) };
  }
}

/**
 * "Neu ermitteln" in the popover of a row of a `payer_missing` block (docs/specs/admin-app.md, L2, Q16): one
 * `POST /billing/lessons/{id}/resolve-payer`, then the page is read again, so the lesson joins its payer's block.
 * A student who still has several payers leaves the lesson without one, and the popover says so; a refusal shows
 * its message; an open answer reads the page again and is never retried.
 */
export async function resolveLessonPayer(
  _previous: ResolvePayerState,
  form: FormData,
): Promise<ResolvePayerState> {
  const session = await requireSession({ role: "admin" });
  const lessonId = z.guid().safeParse(field(form, "lessonId"));
  if (!lessonId.success) {
    logLessonWrite("lesson_resolve_payer invalid_input", {});
    return { status: "refused", message: editCopy.failed };
  }

  const written = await lessonWrites.resolvePayer(
    apiFor(session),
    lessonId.data,
  );
  // The log names the lesson and, for a failure, the code or cause; whether a payer is stored stays out of it.
  const { result, ...context } =
    written.result === "confirmed" ? { result: written.result } : written;
  logLessonWrite(`lesson_resolve_payer ${result}`, {
    lessonId: lessonId.data,
    ...context,
  });

  switch (written.result) {
    case "confirmed":
      refresh();
      return written.payerMissing
        ? { status: "ambiguous", message: editCopy.payerAmbiguous }
        : { status: "resolved" };
    case "uncertain":
      refresh();
      return { status: "uncertain", message: editCopy.uncertain };
    case "refused":
      return { status: "refused", message: editMessage(written.code) };
  }
}

/** The lesson as B4 opened on it, bound to its action: its id, whether it was shown as confirmed, and what else was. */
const CancellationStart = z.object({
  lessonId: z.guid(),
  confirmed: z.boolean(),
  shown: Shown,
});
export type CancellationStart = Readonly<z.infer<typeof CancellationStart>>;

/**
 * "Absage speichern" in B4 (docs/specs/admin-app.md, B4 and L6): one `PUT /billing/lessons/{id}/cancellation` with
 * kind, time, channel, status, the billing decision and the reason as the dialog shows them, then the page is read
 * again: the lesson is confirmed and its row shows the API's record. A lesson the page showed as not confirmed is read
 * first, as in `confirmLesson`; one shown as confirmed is changed on purpose. A refusal keeps the dialog open with its
 * message by code and changes nothing; an answer that leaves it open whether the cancellation is stored reads the
 * page again and is never retried.
 */
export async function recordCancellation(
  start: CancellationStart,
  _previous: RecordCancellationState,
  form: FormData,
): Promise<RecordCancellationState> {
  const session = await requireSession({ role: "admin" });
  const opened = CancellationStart.safeParse(start);
  const body = opened.success
    ? cancellationRequest({
        kind: field(form, "kind"),
        cancelledAt: field(form, "cancelledAt"),
        channel: field(form, "channel"),
        status: field(form, "status"),
        billing: field(form, "billing"),
        reason: field(form, "reason"),
        timeUnknown: field(form, "timeUnknown"),
      })
    : "invalid";
  if (!opened.success || typeof body === "string") {
    logLessonWrite("lesson_cancellation invalid_input", {});
    return {
      status: "refused",
      message: cancelCopy.missing[body as keyof typeof cancelCopy.missing],
    };
  }

  const { lessonId, confirmed, shown } = opened.data;
  const api = apiFor(session);
  const written =
    (confirmed ? undefined : await outdatedRow(api, lessonId, shown)) ??
    (await lessonWrites.cancellation(api, lessonId, body));
  const { result, ...context } = written;
  logLessonWrite(`lesson_cancellation ${result}`, { lessonId, ...context });

  switch (written.result) {
    case "confirmed":
      refresh();
      return { status: "recorded" };
    case "uncertain":
      refresh();
      return { status: "uncertain", message: cancelCopy.uncertain };
    case "outdated":
      refresh();
      return {
        status: "outdated",
        message: outdatedMessage(cancelCopy, written),
      };
    case "unchecked":
    case "refused":
      return {
        status: "refused",
        message: messageByCode(
          cancelCopy.errors,
          written.code,
          written.result === "refused"
            ? cancelCopy.failed
            : cancelCopy.unchecked,
        ),
      };
  }
}

/**
 * "Abgesagt am" as B4 opens on a lesson without a recorded cancellation (docs/specs/admin-app.md, B4): a read that
 * stores nothing, so no refresh and no log line.
 */
export async function readCancelledAt(lessonId: string): Promise<OpeningTime> {
  const session = await requireSession({ role: "admin" });
  if (!z.guid().safeParse(lessonId).success) return { cancelledAt: "" };
  return readOpeningTime(apiFor(session), lessonId);
}

/**
 * B4's banner and suggestion for its kind and "Abgesagt am": the API's preview
 * (`POST /billing/lessons/{id}/cancellation/preview`), a read that stores nothing, so no refresh and no log line.
 */
export async function previewCancellation(
  input: CancellationPreviewInput,
): Promise<CancellationPreviewView> {
  const session = await requireSession({ role: "admin" });
  const lessonId = z.guid().safeParse(input?.lessonId);
  const kind = z.enum(CANCELLATION_KINDS).safeParse(input?.kind);
  if (!lessonId.success || !kind.success) return { status: "failed" };
  const body = previewRequest({
    kind: kind.data,
    cancelledAt: String(input.cancelledAt ?? ""),
  });
  if (body === undefined) return { status: "failed" };
  return readCancellationPreview(apiFor(session), lessonId.data, body);
}

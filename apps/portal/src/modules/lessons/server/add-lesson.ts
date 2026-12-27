import "server-only";

import * as z from "zod/mini";

import {
  KnotumApiError,
  type components,
  type KnotumApiClient,
} from "@knotum/api-client";
import { addLesson as copy, editLesson as editCopy } from "@/content/lessons";
import { berlinTimestamp } from "@/lib/format";
import { readAllPages } from "@/lib/read-pages";

import type {
  AddLessonOptions,
  PayerView,
  QuoteInput,
  QuoteView,
} from "../model/add-lesson";

type CreateBody = components["schemas"]["LessonCreateRequest"];
type QuoteBody = components["schemas"]["LessonQuoteRequest"];

/** Why the site sends nothing: a field missing or off the contract, or an own rate it cannot read. */
export type InputProblem = "invalid" | "invalid_rate";

const StudentId = z.guid();
const LessonId = z.guid();
// The contract's minutes: a multiple of 15, above 0, at most a day.
const Minutes = z.int().check(z.positive(), z.multipleOf(15), z.lte(1440));
const SubjectLabel = z.string().check(z.minLength(1), z.maxLength(100));
const Note = z.string().check(z.maxLength(2000));

/**
 * The own rate typed in euros per hour as the API's cents: `40` is 4000, `40,5` is 4050. Written out, never
 * multiplied, so no float touches money (AD-03). `undefined` when the field is empty (the student's rate or the
 * default), `null` when it is no amount. Whether the API takes it (divisible by 4) is the API's to say.
 */
export function rateCents(typed: string): number | null | undefined {
  const text = typed.trim();
  if (text === "") return undefined;
  const match = /^(\d{1,7})(?:[,.](\d{1,2}))?$/.exec(text);
  if (!match) return null;
  return Number(`${match[1]}${(match[2] ?? "").padEnd(2, "0")}`);
}

/** Student, start and minutes as the API takes them, the own rate only when one is typed. */
function lessonCore(input: QuoteInput): QuoteBody | InputProblem {
  const studentId = StudentId.safeParse(input.studentId);
  // Digits only: `Number()` would also read "1e2" or "0x3C" as minutes.
  const typedMinutes = input.minutes.trim();
  const minutes = Minutes.safeParse(
    /^\d+$/.test(typedMinutes) ? Number(typedMinutes) : Number.NaN,
  );
  const startsAt = berlinTimestamp(input.date, input.time);
  if (!studentId.success || !minutes.success || startsAt === undefined) {
    return "invalid";
  }
  const rate = rateCents(input.rate);
  if (rate === null) return "invalid_rate";
  return {
    student_id: studentId.data,
    starts_at: startsAt,
    minutes: minutes.data,
    ...(rate === undefined ? {} : { rate_cents_per_hour: rate }),
  };
}

/**
 * An edit's own rate as the `PATCH` and the quote with the lesson's id both read it: left out while it is the one the
 * popover opened with, so a lesson keeps its frozen rate; `null` once emptied (the student's rate or the default).
 * One place for both, so the amount shown is the amount stored.
 */
export function changedRate(
  opened: string,
  typed: string,
): { rate_cents_per_hour?: number | null } {
  const rate = rateCents(typed);
  return rate === rateCents(opened)
    ? {}
    : { rate_cents_per_hour: rate ?? null };
}

/**
 * The quote's request for the inputs on screen (`POST /billing/lessons/quote`): of a lesson not yet added, or, with
 * the lesson's id, of what the `PATCH` with the same values would leave it at.
 */
export function quoteRequest(input: QuoteInput): QuoteBody | InputProblem {
  const core = lessonCore(input);
  if (typeof core === "string" || input.lesson === undefined) return core;
  const lessonId = LessonId.safeParse(input.lesson.id);
  if (!lessonId.success) return "invalid";
  const { student_id, starts_at, minutes } = core;
  return {
    lesson_id: lessonId.data,
    student_id,
    starts_at,
    minutes,
    ...changedRate(input.lesson.rate, input.rate),
  };
}

const field = (form: FormData, name: string) => {
  const value = form.get(name);
  return typeof value === "string" ? value : "";
};

/**
 * The create's body from the dialog's form (`POST /billing/lessons`): exactly what is on screen. `status` is `held`
 * only when "Als gehalten abhaken" is ticked, else `planned`; the own rate and the note only when filled in.
 */
export function createRequest(form: FormData): CreateBody | InputProblem {
  const core = lessonCore({
    studentId: field(form, "student_id"),
    date: field(form, "date"),
    time: field(form, "time"),
    minutes: field(form, "minutes"),
    rate: field(form, "rate"),
  });
  if (typeof core === "string") return core;
  const subject = SubjectLabel.safeParse(field(form, "subject").trim());
  const note = Note.safeParse(field(form, "note").trim());
  if (!subject.success || !note.success) return "invalid";
  return {
    ...core,
    subject: subject.data,
    ...(note.data === "" ? {} : { note: note.data }),
    status: form.get("held") === "on" ? "held" : "planned",
  };
}

/** The quote's fields the dialog shows; an answer without them is off the contract. */
const Quote = z.object({
  amount_cents: z.int(),
  payer_name: z.nullable(z.string()),
  holdable: z.boolean(),
});

/**
 * The API's quote for a lesson not yet added or an edit not yet saved: its amount and payer, shown as they come.
 * Read-only: no refresh, no log line (AD-13). A refusal, no answer or one off the contract shows no amount; a refused
 * rate says why, and so does an edit the `PATCH` would refuse too (a lesson charged on an invoice or on a closed credit
 * account, one that is gone).
 */
export async function readQuote(
  api: KnotumApiClient,
  body: QuoteBody,
): Promise<QuoteView> {
  try {
    const { data, error } = await api.POST("/api/v1/billing/lessons/quote", {
      body,
    });
    if (error) {
      if (error.code === "rate_not_quarter_hour") {
        return {
          status: "failed",
          rateMessage: copy.errors.rate_not_quarter_hour,
        };
      }
      return body.lesson_id != null &&
        Object.hasOwn(editCopy.errors, error.code)
        ? { status: "failed", message: editCopy.errors[error.code] }
        : { status: "failed" };
    }
    const quote = Quote.safeParse(data);
    return quote.success
      ? {
          status: "quoted",
          amountCents: quote.data.amount_cents,
          payerName: quote.data.payer_name,
          holdable: quote.data.holdable,
          started: Date.now() >= Date.parse(body.starts_at),
        }
      : { status: "failed" };
  } catch (error) {
    if (error instanceof KnotumApiError) return { status: "failed" };
    throw error;
  }
}

const Payer = z.object({ ambiguous: z.boolean() });

/** Whether several parties pay for the student (`GET /billing/students/{id}/payer`); undefined without an answer. */
export async function readPayer(
  api: KnotumApiClient,
  studentId: string,
): Promise<PayerView | undefined> {
  try {
    const { data } = await api.GET(
      "/api/v1/billing/students/{party_id}/payer",
      {
        params: { path: { party_id: studentId } },
      },
    );
    const payer = Payer.safeParse(data);
    return payer.success ? { ambiguous: payer.data.ambiguous } : undefined;
  } catch (error) {
    if (error instanceof KnotumApiError) return undefined;
    throw error;
  }
}

const Student = z.object({ id: z.string(), display_name: z.string() });
const BillableSubject = z.object({ label: z.string() });

/**
 * What A4 offers: the students of the CRM (`GET /crm/parties?role=student&type=person`), by full name in the
 * API's order, and the subject labels the API bills (`GET /billing/subjects`, SF5-5).
 */
export async function readAddLessonOptions(
  api: KnotumApiClient,
): Promise<AddLessonOptions> {
  const [students, subjects] = await Promise.all([
    readAllPages(
      "GET /crm/parties",
      (offset) =>
        api.GET("/api/v1/crm/parties", {
          params: {
            query: { role: "student", type: "person", limit: 100, offset },
          },
        }),
      Student,
    ),
    readAllPages(
      "GET /billing/subjects",
      (offset) =>
        api.GET("/api/v1/billing/subjects", {
          params: { query: { limit: 100, offset } },
        }),
      BillableSubject,
    ),
  ]);
  return {
    students: students.map(({ id, display_name }) => ({
      id,
      name: display_name,
    })),
    subjects: subjects.map(({ label }) => label),
  };
}

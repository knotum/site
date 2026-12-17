import "server-only";

import * as z from "zod/mini";

import {
  KnotumApiError,
  type components,
  type KnotumApiClient,
} from "@knotum/api-client";
import { addLesson as copy } from "@/content/lessons";
import { berlinTimestamp } from "@/lib/format";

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
// The contract's minutes: a multiple of 15, above 0, at most a day.
const Minutes = z.int().check(z.positive(), z.multipleOf(15), z.lte(1440));
const Subject = z.string().check(z.minLength(1), z.maxLength(100));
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
  const minutes = Minutes.safeParse(Number(input.minutes));
  const startsAt = berlinTimestamp(input.date, input.time);
  if (
    !studentId.success ||
    input.minutes.trim() === "" ||
    !minutes.success ||
    startsAt === undefined
  ) {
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

/** The quote's request for the dialog's current inputs (`POST /billing/lessons/quote`). */
export const quoteRequest = (input: QuoteInput): QuoteBody | InputProblem =>
  lessonCore(input);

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
  const subject = Subject.safeParse(field(form, "subject").trim());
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
});

/**
 * The API's quote for a lesson not yet added: its amount and payer, shown as they come. Read-only: no refresh, no
 * log line (AD-13). A refusal, no answer or one off the contract shows no amount; a refused rate says why.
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
      return error.code === "rate_not_quarter_hour"
        ? { status: "failed", rateMessage: copy.errors.rate_not_quarter_hour }
        : { status: "failed" };
    }
    const quote = Quote.safeParse(data);
    return quote.success
      ? {
          status: "quoted",
          amountCents: quote.data.amount_cents,
          payerName: quote.data.payer_name,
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

/** Students and subjects are read in full, page by page, up to this many pages of 100. */
const MAX_PAGES = 20;
const PAGE = 100;

const pageOf = <T extends z.core.SomeType>(item: T) =>
  z.object({ items: z.array(item), total: z.int() });
const StudentPage = pageOf(
  z.object({ id: z.string(), display_name: z.string() }),
);
const SubjectPage = pageOf(z.object({ label: z.string() }));

/** Every item of a paged read; a refusal or a page off the contract throws to the region's boundary. */
async function readAll<T>(
  operation: string,
  fetchPage: (
    offset: number,
  ) => Promise<{ data?: unknown; response: Response }>,
  schema: z.ZodMiniType<{ items: T[]; total: number }>,
): Promise<T[]> {
  const items: T[] = [];
  for (let pages = 0; pages < MAX_PAGES; pages += 1) {
    const { data, response } = await fetchPage(items.length);
    if (!response.ok) {
      throw new Error(`${operation} answered ${response.status}.`);
    }
    const page = schema.parse(data);
    items.push(...page.items);
    if (page.items.length === 0 || items.length >= page.total) break;
  }
  return items;
}

/**
 * What A4 offers: the students of the CRM (`GET /crm/parties?role=student&type=person`), by full name in the
 * API's order, and the subject labels the API bills (`GET /billing/subjects`, SF5-5).
 */
export async function readAddLessonOptions(
  api: KnotumApiClient,
): Promise<AddLessonOptions> {
  const [students, subjects] = await Promise.all([
    readAll(
      "GET /crm/parties",
      (offset) =>
        api.GET("/api/v1/crm/parties", {
          params: {
            query: { role: "student", type: "person", limit: PAGE, offset },
          },
        }),
      StudentPage,
    ),
    readAll(
      "GET /billing/subjects",
      (offset) =>
        api.GET("/api/v1/billing/subjects", {
          params: { query: { limit: PAGE, offset } },
        }),
      SubjectPage,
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

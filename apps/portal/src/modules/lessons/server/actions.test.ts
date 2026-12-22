import { beforeEach, expect, test, vi } from "vitest";

import { createKnotumApiClient } from "@knotum/api-client";
import {
  notConfirmedLessons,
  students,
} from "@knotum/api-client/stub/fixtures";
import { addLesson as addCopy, notConfirmed } from "@/content/lessons";

const { calls, answer, refresh, requireSession } = vi.hoisted(() => ({
  /** Every request the API received: method, path and body. */
  calls: [] as { method: string; path: string; body: unknown }[],
  answer: { current: (): Response | Promise<Response> => new Response() },
  refresh: vi.fn(),
  requireSession: vi.fn(async () => ({
    userId: "u",
    partyId: null,
    roles: ["admin"],
  })),
}));

vi.mock("next/cache", () => ({ refresh }));
vi.mock("@/modules/auth/server", () => ({
  requireSession,
  apiFor: () =>
    createKnotumApiClient({
      baseUrl: "http://api.test",
      fetch: async (request) => {
        calls.push({
          method: request.method,
          path: new URL(request.url).pathname,
          body: await request.json(),
        });
        return answer.current();
      },
    }),
}));

import {
  addLesson,
  confirmLesson,
  quoteLesson,
  readStudentPayer,
} from "./actions";

const lesson = notConfirmedLessons[0]!;
const json = (status: number, body: unknown) => () =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
const confirmed = json(200, { ...lesson, confirmed_at: lesson.ends_at });
const refusal = (status: number, code: string) =>
  json(status, { code, detail: "never shown" });

const form = (fields: Record<string, string>) => {
  const data = new FormData();
  for (const [name, value] of Object.entries(fields)) data.set(name, value);
  return data;
};
const row = (outcome: string, minutes = "45") =>
  form({ lessonId: lesson.id, outcome, minutes });

const PATCH = { method: "PATCH", path: `/api/v1/billing/lessons/${lesson.id}` };
const PUT = {
  method: "PUT",
  path: `/api/v1/billing/lessons/${lesson.id}/cancellation`,
};

/** The `[admin]` lines the actions logged, every level. */
const logLines = () =>
  [console.info, console.warn, console.error].flatMap((log) =>
    vi.mocked(log).mock.calls.map(([line]) => String(line)),
  );

/** One log line, and its context holds ids, status and codes only: no name, note or amount. */
function expectOneIdOnlyLine() {
  const lines = logLines();
  expect(lines).toHaveLength(1);
  const [, context] = /^\[admin\] [\w ]+ (\{.*\})$/.exec(lines[0]!) ?? [];
  expect(
    Object.keys(JSON.parse(context!) as object).every((key) =>
      ["lessonId", "code", "status", "cause", "requestId"].includes(key),
    ),
  ).toBe(true);
}

beforeEach(() => {
  calls.length = 0;
  refresh.mockClear();
  requireSession.mockClear();
  vi.spyOn(console, "info").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
});

// One row per outcome and answer: the one request the API gets, whether the list is read again (the row leaves
// only after it reads the API's confirmation) and the row's message.
test.each([
  [
    '"Gehalten" with 45 minutes',
    row("held"),
    confirmed,
    [{ ...PATCH, body: { status: "held", minutes: 45 } }],
    true,
    undefined,
  ],
  [
    '"Ausgefallen"',
    row("not_held"),
    confirmed,
    [{ ...PATCH, body: { status: "not_held" } }],
    true,
    undefined,
  ],
  [
    '"Absage < 24 h": kind family, status cancelled, billable, no time',
    row("late_cancellation"),
    confirmed,
    [{ ...PUT, body: { kind: "family", status: "cancelled", billable: true } }],
    true,
    undefined,
  ],
  [
    '"Gehalten" on a lesson charged meanwhile',
    row("held"),
    refusal(409, "lesson_charged"),
    [{ ...PATCH, body: { status: "held", minutes: 45 } }],
    false,
    notConfirmed.errors.lesson_charged,
  ],
  [
    '"Absage < 24 h" on a lesson charged meanwhile',
    row("late_cancellation"),
    refusal(409, "lesson_charged"),
    [{ ...PUT, body: { kind: "family", status: "cancelled", billable: true } }],
    false,
    notConfirmed.errors.lesson_charged,
  ],
  [
    '"Gehalten" on a lesson that starts in more than 30 minutes',
    row("held"),
    refusal(422, "lesson_not_started"),
    [{ ...PATCH, body: { status: "held", minutes: 45 } }],
    false,
    notConfirmed.errors.lesson_not_started,
  ],
  [
    '"Ausgefallen" on a lesson settled to a closed credit account',
    row("not_held"),
    refusal(409, "prepaid_account_closed"),
    [{ ...PATCH, body: { status: "not_held" } }],
    false,
    notConfirmed.errors.prepaid_account_closed,
  ],
  [
    '"Ausgefallen" on a lesson that is gone',
    row("not_held"),
    refusal(404, "lesson_not_found"),
    [{ ...PATCH, body: { status: "not_held" } }],
    false,
    notConfirmed.errors.lesson_not_found,
  ],
  [
    "a code without a message",
    row("held"),
    refusal(403, "forbidden"),
    [{ ...PATCH, body: { status: "held", minutes: 45 } }],
    false,
    notConfirmed.failed,
  ],
  [
    "a server error",
    row("held"),
    refusal(500, "internal_error"),
    [{ ...PATCH, body: { status: "held", minutes: 45 } }],
    true,
    notConfirmed.uncertain,
  ],
  [
    "an API that does not answer",
    row("not_held"),
    () => Promise.reject(new TypeError("fetch failed")),
    [{ ...PATCH, body: { status: "not_held" } }],
    true,
    notConfirmed.uncertain,
  ],
  [
    '"Gehalten" without minutes',
    form({ lessonId: lesson.id, outcome: "held" }),
    confirmed,
    [],
    false,
    notConfirmed.failed,
  ],
  [
    "a forged lesson id",
    form({ lessonId: "../invoices", outcome: "not_held" }),
    confirmed,
    [],
    false,
    notConfirmed.failed,
  ],
])(
  "a not-confirmed row: %s",
  async (_name, input, response, requests, readsAgain, message) => {
    answer.current = response;
    expect(await confirmLesson({}, input)).toEqual(
      message === undefined ? {} : { message },
    );
    expect(requireSession).toHaveBeenCalledWith({ role: "admin" });
    expect(calls).toEqual(requests);
    expect(refresh).toHaveBeenCalledTimes(readsAgain ? 1 : 0);

    // One `[admin]` line per write, with ids only.
    expectOneIdOnlyLine();
  },
);

const STUDENT = students.miaSchneider.id;
const CREATE = { method: "POST", path: "/api/v1/billing/lessons" };
const QUOTE = { method: "POST", path: "/api/v1/billing/lessons/quote" };
/** A4's form as the dialog sends it: the box "Als gehalten abhaken" ticked. */
const a4 = (fields: Record<string, string> = {}) =>
  form({
    student_id: STUDENT,
    subject: "Mathe",
    date: "2026-12-08",
    time: "15:30",
    minutes: "60",
    rate: "",
    note: "",
    held: "on",
    ...fields,
  });
const unticked = () => {
  const data = a4();
  data.delete("held");
  return data;
};
const created = json(201, {
  ...lesson,
  id: "00000000-0000-4000-8000-0000000003a1",
});
const held = {
  student_id: STUDENT,
  subject: "Mathe",
  starts_at: "2026-12-08T15:30:00+01:00",
  minutes: 60,
  status: "held",
};

// One row per form and answer: the one create the API gets, whether the page is read again and what the dialog
// shows. Only `created` closes it; a refusal changes nothing; an open answer reads the page again, never retries.
test.each([
  [
    "ticked “Als gehalten abhaken”",
    a4(),
    created,
    [held],
    true,
    { status: "created" },
  ],
  [
    "the box left unticked",
    unticked(),
    created,
    [{ ...held, status: "planned" }],
    true,
    { status: "created" },
  ],
  [
    "an own rate, a note and a summer start",
    a4({
      rate: "40,5",
      note: "  Klausur  ",
      date: "2026-07-01",
      time: "09:00",
    }),
    created,
    [
      {
        ...held,
        starts_at: "2026-07-01T09:00:00+02:00",
        rate_cents_per_hour: 4050,
        note: "Klausur",
      },
    ],
    true,
    { status: "created" },
  ],
  [
    "a duplicate start",
    a4(),
    refusal(409, "lesson_already_exists"),
    [held],
    false,
    { status: "refused", message: addCopy.errors.lesson_already_exists },
  ],
  [
    "ticked by hand on a lesson that cannot be held yet",
    a4(),
    refusal(422, "lesson_not_started"),
    [held],
    false,
    { status: "refused", message: addCopy.errors.lesson_not_started },
  ],
  [
    "a rate the API refuses",
    a4({ rate: "40,01" }),
    refusal(422, "rate_not_quarter_hour"),
    [{ ...held, rate_cents_per_hour: 4001 }],
    false,
    { status: "refused", message: addCopy.errors.rate_not_quarter_hour },
  ],
  [
    "a code without a message",
    a4(),
    refusal(403, "forbidden"),
    [held],
    false,
    { status: "refused", message: addCopy.failed },
  ],
  [
    "a 201 without the lesson",
    a4(),
    json(201, {}),
    [held],
    true,
    { status: "uncertain", message: addCopy.uncertain },
  ],
  [
    "no subject",
    a4({ subject: " " }),
    created,
    [],
    false,
    { status: "refused", message: addCopy.invalid },
  ],
  [
    "a rate that is no amount",
    a4({ rate: "40 €" }),
    created,
    [],
    false,
    { status: "refused", message: addCopy.invalidRate },
  ],
])(
  "A4 “Eintragen”: %s",
  async (_name, input, response, bodies, readsAgain, state) => {
    answer.current = response;
    expect(await addLesson({ status: "idle" }, input)).toEqual(state);
    expect(calls).toEqual(bodies.map((body) => ({ ...CREATE, body })));
    expect(refresh).toHaveBeenCalledTimes(readsAgain ? 1 : 0);
    expectOneIdOnlyLine();
  },
);

const quoteInput = (fields: Record<string, string> = {}) => ({
  studentId: STUDENT,
  date: "2026-12-08",
  time: "15:30",
  minutes: "60",
  rate: "",
  ...fields,
});
const quoted = json(200, {
  rate_cents_per_hour: 3000,
  rate_source: "student",
  // Not 60 minutes at 30 €: the dialog shows what the API sends, it works nothing out.
  amount_cents: 3125,
  payer_id: "00000000-0000-4000-8000-000000000601",
  payer_name: "Sandra Schneider",
  route: "invoice",
  holdable: true,
});

// The quote is a read: one request for the inputs on screen, never a refresh or a log line (AD-13).
test.each([
  [
    "the API's amount, payer and whether it can be held",
    quoteInput(),
    quoted,
    [
      {
        student_id: STUDENT,
        starts_at: "2026-12-08T15:30:00+01:00",
        minutes: 60,
      },
    ],
    {
      status: "quoted",
      amountCents: 3125,
      payerName: "Sandra Schneider",
      holdable: true,
    },
  ],
  [
    "a rate the API refuses",
    quoteInput({ rate: "40,01" }),
    refusal(422, "rate_not_quarter_hour"),
    [
      {
        student_id: STUDENT,
        starts_at: "2026-12-08T15:30:00+01:00",
        minutes: 60,
        rate_cents_per_hour: 4001,
      },
    ],
    { status: "failed", rateMessage: addCopy.errors.rate_not_quarter_hour },
  ],
  [
    "an API that does not answer",
    quoteInput(),
    () => Promise.reject(new TypeError("fetch failed")),
    [
      {
        student_id: STUDENT,
        starts_at: "2026-12-08T15:30:00+01:00",
        minutes: 60,
      },
    ],
    { status: "failed" },
  ],
  [
    "a thousands separator, never read as cents",
    quoteInput({ rate: "1.000" }),
    quoted,
    [],
    { status: "failed", rateMessage: addCopy.invalidRate },
  ],
])("A4's quote: %s", async (_name, input, response, bodies, view) => {
  answer.current = response;
  expect(await quoteLesson(input)).toEqual(view);
  expect(calls).toEqual(bodies.map((body) => ({ ...QUOTE, body })));
  expect(refresh).not.toHaveBeenCalled();
  expect(logLines()).toEqual([]);
});

// Each of A4's actions checks the session with the admin role before anything else: a refused session reaches no
// API operation, the reads included.
test.each([
  ["“Eintragen”", () => addLesson({ status: "idle" }, a4())],
  ["the quote", () => quoteLesson(quoteInput())],
  ["the payer read", () => readStudentPayer(STUDENT)],
])("A4's %s without an admin session calls no API", async (_name, act) => {
  answer.current = created;
  requireSession.mockRejectedValueOnce(new Error("NEXT_REDIRECT"));
  await expect(act()).rejects.toThrow("NEXT_REDIRECT");
  expect(requireSession).toHaveBeenCalledWith({ role: "admin" });
  expect(calls).toEqual([]);
});

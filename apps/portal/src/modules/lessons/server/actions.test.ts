import { beforeEach, expect, onTestFinished, test, vi } from "vitest";

import { createKnotumApiClient } from "@knotum/api-client";
import {
  billableLessons,
  notConfirmedLessons,
  students,
} from "@knotum/api-client/stub/fixtures";
import {
  addLesson as addCopy,
  editLesson as editCopy,
  notConfirmed,
  recordCancellation as cancelCopy,
} from "@/content/lessons";

const { calls, read, answer, refresh, requireSession } = vi.hoisted(() => ({
  /** Every request the API received: method, path and body. */
  calls: [] as { method: string; path: string; body: unknown }[],
  /** What the read of a not-confirmed lesson before its write answers. */
  read: { current: (): Response | Promise<Response> => new Response() },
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
          // `resolve-payer` sends no body.
          body: request.body === null ? undefined : await request.json(),
        });
        return request.method === "GET" ? read.current() : answer.current();
      },
    }),
}));

import {
  addLesson,
  confirmLesson,
  editLesson,
  previewCancellation,
  quoteLesson,
  readCancelledAt,
  readStudentPayer,
  recordCancellation,
  resolveLessonPayer,
  type EditStart,
} from "./actions";

const lesson = notConfirmedLessons[0]!;
const json = (status: number, body: unknown) => () =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
const decision = { ...lesson, confirmed_at: lesson.ends_at };
const ticked = { ...decision, status: "held", minutes: 45, billable: true };
const confirmed = json(200, ticked);
const absent = { ...decision, status: "not_held", billable: false };
const cancelled = {
  ...decision,
  status: "cancelled",
  billable: true,
  cancellation: {
    kind: "family",
    cancelled_at: null,
    channel: null,
    reason: null,
  },
};
const refusal = (status: number, code: string) =>
  json(status, { code, detail: "never shown" });

const form = (fields: Record<string, string>) => {
  const data = new FormData();
  for (const [name, value] of Object.entries(fields)) data.set(name, value);
  return data;
};
/** The row's form: the chip 45 chosen on a lesson the page showed with 90 minutes, and else as the fixture has it. */
const row = (outcome: string, minutes = "45", lessonId = lesson.id) =>
  form({
    lessonId,
    outcome,
    minutes,
    shownMinutes: "90",
    shownStatus: lesson.status,
    shownCalendarState: lesson.calendar_state,
    shownStart: lesson.starts_at,
  });

const PATCH = { method: "PATCH", path: `/api/v1/billing/lessons/${lesson.id}` };
const PUT = {
  method: "PUT",
  path: `/api/v1/billing/lessons/${lesson.id}/cancellation`,
};

const READ = { method: "GET", path: PATCH.path, body: undefined };
const stillOpen = json(200, { ...lesson, confirmed_at: null });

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
  read.current = stillOpen;
  refresh.mockClear();
  requireSession.mockClear();
  vi.spyOn(console, "info").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
});

test.each([
  ["held", 200, {}],
  ["late_cancellation", 202, {}],
  ["late_cancellation", 202, cancelled],
  ["not_held", 200, { ...absent, id: notConfirmedLessons[1]!.id }],
  ["held", 200, { ...ticked, status: "not_held" }],
  ["held", 200, { ...ticked, confirmed_at: null }],
  ["held", 200, { ...ticked, minutes: 90 }],
  ["late_cancellation", 200, { ...cancelled, id: notConfirmedLessons[1]!.id }],
  ["late_cancellation", 200, { ...cancelled, billable: false }],
  ["late_cancellation", 200, { ...cancelled, cancellation: null }],
] as const)(
  "an unproven %s (HTTP %i, case %#) prompts one re-read without a retry",
  async (outcome, status, data) => {
    answer.current = json(status, data);
    expect(await confirmLesson({}, row(outcome))).toEqual({
      message: notConfirmed.uncertain,
      uncertain: true,
    });
    expect(calls.map((c) => c.method)).toEqual([
      "GET",
      outcome === "late_cancellation" ? "PUT" : "PATCH",
    ]);
    expect(refresh).toHaveBeenCalledTimes(1);
    expectOneIdOnlyLine();
  },
);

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
    json(200, absent),
    [{ ...PATCH, body: { status: "not_held" } }],
    true,
    undefined,
  ],
  [
    '"Absage < 24 h": kind family, status cancelled, billable, no time',
    row("late_cancellation"),
    json(200, cancelled),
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
    form({
      lessonId: lesson.id,
      outcome: "held",
      shownMinutes: "90",
      shownStatus: "planned",
      shownCalendarState: "in_calendar",
      shownStart: lesson.starts_at,
    }),
    confirmed,
    [],
    false,
    notConfirmed.failed,
  ],
  [
    "a forged lesson id",
    row("not_held", "45", "../invoices"),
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
      message === undefined
        ? {}
        : readsAgain
          ? { message, uncertain: true }
          : { message },
    );
    expect(requireSession).toHaveBeenCalledWith({ role: "admin" });
    // The lesson is read again before its one write.
    expect(calls).toEqual(requests.length === 0 ? [] : [READ, ...requests]);
    expect(refresh).toHaveBeenCalledTimes(readsAgain ? 1 : 0);

    // One `[admin]` line per write, with ids only.
    expectOneIdOnlyLine();
  },
);

const STUDENT = students.miaSchneider.id;
const LESSON = lesson.id;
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

const held = {
  student_id: STUDENT,
  subject: "Mathe",
  starts_at: "2026-12-08T15:30:00+01:00",
  minutes: 60,
  status: "held",
};

const newLesson = {
  ...ticked,
  ...held,
  id: "00000000-0000-4000-8000-0000000003a1",
  own_rate_cents_per_hour: null,
  note: null,
};
const created = json(201, newLesson);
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
    json(201, {
      ...newLesson,
      status: "planned",
      billable: false,
      confirmed_at: null,
    }),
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
    json(201, {
      ...newLesson,
      starts_at: "2026-07-01T07:00:00Z",
      own_rate_cents_per_hour: 4050,
      note: "Klausur",
    }),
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
    "a ticked create that answers with a planned lesson",
    a4(),
    json(201, {
      ...newLesson,
      status: "planned",
      billable: false,
      confirmed_at: null,
    }),
    [held],
    true,
    { status: "uncertain", message: addCopy.uncertain },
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

test.each([
  ["2026-12-08T14:29:59.999Z", false],
  ["2026-12-08T14:30:00Z", true],
] as const)(
  "a holdable 15:30 Berlin lesson at %s has started: %s",
  async (now, started) => {
    vi.useFakeTimers({ toFake: ["Date"], now: Date.parse(now) });
    onTestFinished(() => void vi.useRealTimers());
    answer.current = quoted;
    expect(await quoteLesson(quoteInput())).toMatchObject({
      status: "quoted",
      holdable: true,
      started,
    });
  },
);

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
      started: true,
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
    "an edit of the duration alone: the lesson, and no rate, as the PATCH sends none",
    { ...quoteInput({ rate: "40,50" }), lesson: { id: LESSON, rate: "40.5" } },
    quoted,
    [
      {
        lesson_id: LESSON,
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
      started: true,
    },
  ],
  [
    "an edit that empties the own rate of a lesson settled to a closed credit account",
    { ...quoteInput(), lesson: { id: LESSON, rate: "40,50" } },
    refusal(409, "prepaid_account_closed"),
    [
      {
        lesson_id: LESSON,
        student_id: STUDENT,
        starts_at: "2026-12-08T15:30:00+01:00",
        minutes: 60,
        rate_cents_per_hour: null,
      },
    ],
    { status: "failed", message: editCopy.errors.prepaid_account_closed },
  ],
  [
    "a thousands separator, never read as cents",
    quoteInput({ rate: "1.000" }),
    quoted,
    [],
    { status: "failed", rateMessage: addCopy.invalidRate },
  ],
])("the quote: %s", async (_name, input, response, bodies, view) => {
  vi.useFakeTimers({
    toFake: ["Date"],
    now: Date.parse("2026-12-08T15:00:00Z"),
  });
  onTestFinished(() => void vi.useRealTimers());
  answer.current = response;
  expect(await quoteLesson(input)).toStrictEqual(view);
  expect(calls).toEqual(bodies.map((body) => ({ ...QUOTE, body })));
  expect(refresh).not.toHaveBeenCalled();
  expect(logLines()).toEqual([]);
});

/**
 * The popover as it opened on a not-confirmed lesson: an own rate of 40,50 € and a note of two lines, stored with
 * CRLF by another client; a form sends a textarea's line breaks as CRLF too, and each side compares as LF.
 */
const opened: EditStart = {
  lessonId: lesson.id,
  date: "2026-12-07",
  time: "16:00",
  minutes: "90",
  rate: "40,50",
  note: "Klausur\r\nKapitel 3",
};
/** The popover's form: as it opened, with `fields` changed. */
const popover = (fields: Record<string, string> = {}) =>
  form({
    date: opened.date,
    time: opened.time,
    minutes: opened.minutes,
    rate: opened.rate,
    note: opened.note,
    ...fields,
  });

// One row per change and answer: the one PATCH the API gets carries exactly the fields that changed, never a
// `status`, so it confirms nothing (decision AA); only `saved` closes the popover, and the page is read again so
// "Betrag" is the API's. A refusal changes nothing; an open answer reads the page again, never retries.
test.each([
  [
    "a new duration",
    popover({ minutes: "45" }),
    json(200, { ...lesson, confirmed_at: null, minutes: 45 }),
    [{ minutes: 45 }],
    true,
    { status: "saved" },
  ],
  [
    "a new day: the start in Berlin, the time unchanged",
    popover({ date: "2026-12-08" }),
    json(200, {
      ...lesson,
      confirmed_at: null,
      starts_at: "2026-12-08T15:00:00Z",
    }),
    [{ starts_at: "2026-12-08T16:00:00+01:00" }],
    true,
    { status: "saved" },
  ],
  [
    "a new own rate and a note trimmed, its line breaks sent as LF",
    popover({ rate: "44", note: "  Prüfung\r\nmündlich  " }),
    json(200, {
      ...lesson,
      confirmed_at: null,
      own_rate_cents_per_hour: 4400,
      note: "Prüfung\nmündlich",
    }),
    [{ rate_cents_per_hour: 4400, note: "Prüfung\nmündlich" }],
    true,
    { status: "saved" },
  ],
  [
    "the own rate and the note emptied: the student's rate, no note",
    popover({ rate: " ", note: "" }),
    json(200, {
      ...lesson,
      confirmed_at: null,
      own_rate_cents_per_hour: null,
      note: null,
    }),
    [{ rate_cents_per_hour: null, note: null }],
    true,
    { status: "saved" },
  ],
  [
    "the requested minutes did not come back",
    popover({ minutes: "45" }),
    json(200, { ...lesson, minutes: 90 }),
    [{ minutes: 45 }],
    true,
    { status: "uncertain", message: editCopy.uncertain },
  ],
  [
    "the response echoes the resolved rate but leaves the own rate unchanged",
    popover({ rate: "44" }),
    json(200, {
      ...lesson,
      rate_cents_per_hour: 4400,
      own_rate_cents_per_hour: 4050,
    }),
    [{ rate_cents_per_hour: 4400 }],
    true,
    { status: "uncertain", message: editCopy.uncertain },
  ],
  [
    "nothing changed: the rate written otherwise, the note's line breaks as a form sends them",
    popover({ rate: "40.5", note: " Klausur\r\nKapitel 3 " }),
    confirmed,
    [],
    false,
    { status: "unchanged" },
  ],
  [
    "a lesson charged meanwhile",
    popover({ minutes: "60" }),
    refusal(409, "lesson_charged"),
    [{ minutes: 60 }],
    false,
    { status: "refused", message: editCopy.errors.lesson_charged },
  ],
  [
    "a new duration of a lesson settled to a closed credit account",
    popover({ minutes: "60" }),
    refusal(409, "prepaid_account_closed"),
    [{ minutes: 60 }],
    false,
    { status: "refused", message: editCopy.errors.prepaid_account_closed },
  ],
  [
    "a start the student already has a lesson at",
    popover({ time: "17:00" }),
    refusal(409, "lesson_already_exists"),
    [{ starts_at: "2026-12-07T17:00:00+01:00" }],
    false,
    { status: "refused", message: editCopy.errors.lesson_already_exists },
  ],
  [
    "a server error",
    popover({ minutes: "60" }),
    refusal(500, "internal_error"),
    [{ minutes: 60 }],
    true,
    { status: "uncertain", message: editCopy.uncertain },
  ],
  [
    "a rate that is no amount",
    popover({ rate: "40 €" }),
    confirmed,
    [],
    false,
    { status: "refused", message: editCopy.invalidRate },
  ],
  [
    "a duration off the quarter hours",
    popover({ minutes: "50" }),
    confirmed,
    [],
    false,
    { status: "refused", message: editCopy.invalid },
  ],
])(
  "the popover's “Speichern”: %s",
  async (_name, input, response, bodies, readsAgain, state) => {
    answer.current = response;
    expect(await editLesson(opened, { status: "idle" }, input)).toEqual(state);
    expect(calls).toEqual(bodies.map((body) => ({ ...PATCH, body })));
    expect(refresh).toHaveBeenCalledTimes(readsAgain ? 1 : 0);
    // A write logs one line with ids only; nothing changed is no write and logs nothing.
    if (bodies.length === 0 && state.status === "unchanged") {
      expect(logLines()).toEqual([]);
    } else expectOneIdOnlyLine();
  },
);

const resolvable = billableLessons.find(
  (open) => open.id === "00000000-0000-4000-8000-000000000762",
)!;
const RESOLVE = {
  method: "POST",
  path: `/api/v1/billing/lessons/${resolvable.id}/resolve-payer`,
  body: undefined,
};
const payerAnswer = (
  payerId: string | null,
  billable = true,
  lessonId = resolvable.id,
) =>
  json(200, {
    lesson_id: lessonId,
    student_id: resolvable.student_id,
    billable,
    payer_id: payerId,
  });

// "Neu ermitteln": one call; the page is read again whenever the payer may have changed, and a student who still
// has several payers says so instead of claiming success. A lesson id that is no id reaches no API.
test.each([
  [
    "a payer stored",
    resolvable.id,
    payerAnswer("00000000-0000-4000-8000-000000000602"),
    true,
    { status: "resolved" },
  ],
  [
    "a student who still has two payers",
    resolvable.id,
    payerAnswer(null),
    true,
    { status: "ambiguous", message: editCopy.payerAmbiguous },
  ],
  [
    "a lesson no longer billable: no payer needed",
    resolvable.id,
    payerAnswer(null, false),
    true,
    { status: "resolved" },
  ],
  [
    "a lesson charged meanwhile",
    resolvable.id,
    refusal(409, "lesson_charged"),
    false,
    { status: "refused", message: editCopy.errors.lesson_charged },
  ],
  [
    "the payer belongs to another lesson",
    resolvable.id,
    payerAnswer(null, true, lesson.id),
    true,
    { status: "uncertain", message: editCopy.uncertain },
  ],
  [
    "a 200 without the payer",
    resolvable.id,
    json(200, {}),
    true,
    { status: "uncertain", message: editCopy.uncertain },
  ],
  [
    "a forged lesson id",
    "../invoices",
    payerAnswer("00000000-0000-4000-8000-000000000602"),
    false,
    { status: "refused", message: editCopy.failed },
  ],
])(
  "“Neu ermitteln”: %s",
  async (_name, lessonId, response, readsAgain, state) => {
    answer.current = response;
    expect(
      await resolveLessonPayer({ status: "idle" }, form({ lessonId })),
    ).toEqual(state);
    expect(calls).toEqual(lessonId === resolvable.id ? [RESOLVE] : []);
    expect(refresh).toHaveBeenCalledTimes(readsAgain ? 1 : 0);
    expectOneIdOnlyLine();
  },
);

/** B4's form as the dialog sends it: a family's late cancellation, billed, by WhatsApp, with "Notfall". */
const b4 = (fields: Record<string, string> = {}) =>
  form({
    kind: "family",
    cancelledAt: "2026-12-06T19:00",
    channel: "whatsapp",
    status: "cancelled",
    billing: "bill",
    reason: "emergency",
    ...fields,
  });
const LATE = {
  kind: "family",
  status: "cancelled",
  billable: true,
  cancelled_at: "2026-12-06T19:00:00+01:00",
  channel: "whatsapp",
  reason: "emergency",
};

const recorded = (body: {
  status: string;
  billable: boolean;
  kind: string;
  reason?: string | null;
}) =>
  json(200, {
    ...cancelled,
    status: body.status,
    billable: body.billable,
    cancellation: { ...cancelled.cancellation, ...body },
  });

/** B4 as it opened on a lesson shown as confirmed: its decision may be changed, so nothing is read before. */
const openedB4 = {
  lessonId: lesson.id,
  confirmed: true,
  shown: {
    status: lesson.status,
    calendarState: lesson.calendar_state,
    startsAt: lesson.starts_at,
    minutes: lesson.minutes,
  },
};

// "Absage speichern": one PUT whose kind, status, time, channel, billing decision and reason are the form's, the
// fields following the kind (B4); after `recorded` or an open answer B4 offers only "Schließen". A form that misses a
// choice sends nothing.
test.each([
  [
    "a family's late cancellation, billed",
    b4(),
    [LATE],
    { status: "recorded" },
  ],
  [
    "a family's late cancellation with “Kulanz”, no channel and no reason",
    b4({ billing: "waive", channel: "", reason: "" }),
    [
      {
        kind: "family",
        status: "cancelled",
        billable: false,
        cancelled_at: LATE.cancelled_at,
      },
    ],
    { status: "recorded" },
  ],
  [
    "a family's cancellation in time: not billable and no reason, whatever the form still holds",
    b4({
      status: "not_held",
      channel: "phone",
      cancelledAt: "2026-12-01T09:05",
    }),
    [
      {
        kind: "family",
        status: "not_held",
        billable: false,
        cancelled_at: "2026-12-01T09:05:00+01:00",
        channel: "phone",
      },
    ],
    { status: "recorded" },
  ],
  [
    "“Nicht erschienen”: no time and no channel, billed, with “Schule”",
    b4({ kind: "no_show", reason: "school" }),
    [
      {
        kind: "no_show",
        status: "cancelled",
        billable: true,
        reason: "school",
      },
    ],
    { status: "recorded" },
  ],
  [
    "no time for a family's cancellation",
    b4({ cancelledAt: "" }),
    [],
    { status: "refused", message: cancelCopy.missing.missing_time },
  ],
  [
    "a family's cancellation stored without a time: sent without one, none made up",
    b4({ cancelledAt: "", timeUnknown: "stored" }),
    [
      {
        kind: "family",
        status: "cancelled",
        billable: true,
        channel: "whatsapp",
        reason: "emergency",
      },
    ],
    { status: "recorded" },
  ],
  [
    "neither “verspätet” nor “rechtzeitig”",
    b4({ status: "" }),
    [],
    { status: "refused", message: cancelCopy.missing.missing_status },
  ],
  [
    "a late cancellation without its “Abrechnung”",
    b4({ billing: "" }),
    [],
    { status: "refused", message: cancelCopy.missing.missing_billing },
  ],
  [
    "a time Berlin's clocks skip",
    b4({ cancelledAt: "2026-03-29T02:30" }),
    [],
    { status: "refused", message: cancelCopy.missing.invalid },
  ],
])("B4's “Absage speichern”: %s", async (_name, input, bodies, state) => {
  answer.current = recorded(bodies[0] ?? LATE);
  expect(await recordCancellation(openedB4, { status: "idle" }, input)).toEqual(
    state,
  );
  expect(calls).toEqual(bodies.map((body) => ({ ...PUT, body })));
  expect(refresh).toHaveBeenCalledTimes(bodies.length);
  expectOneIdOnlyLine();
  expect(logLines()[0]).toMatch(/^\[admin\] lesson_cancellation /);
});

// A refusal changes nothing and keeps the dialog open with its message by code; an open answer reads the page
// again and is never retried; a lesson id that is no id reaches no API.
test.each([
  [
    "a lesson charged meanwhile",
    lesson.id,
    refusal(409, "lesson_charged"),
    1,
    false,
    { status: "refused", message: cancelCopy.errors.lesson_charged },
  ],
  [
    "a lesson settled to a closed credit account",
    lesson.id,
    refusal(409, "prepaid_account_closed"),
    1,
    false,
    { status: "refused", message: cancelCopy.errors.prepaid_account_closed },
  ],
  [
    "a cancellation without the chosen reason",
    lesson.id,
    recorded({ ...LATE, reason: null }),
    1,
    true,
    { status: "uncertain", message: cancelCopy.uncertain },
  ],
  [
    "a server error",
    lesson.id,
    refusal(503, "unavailable"),
    1,
    true,
    { status: "uncertain", message: cancelCopy.uncertain },
  ],
  [
    "a forged lesson id",
    "../invoices",
    confirmed,
    0,
    false,
    { status: "refused", message: cancelCopy.missing.invalid },
  ],
])(
  "B4's “Absage speichern”: %s",
  async (_name, lessonId, response, sent, readsAgain, state) => {
    answer.current = response;
    expect(
      await recordCancellation(
        { ...openedB4, lessonId },
        { status: "idle" },
        b4(),
      ),
    ).toEqual(state);
    expect(calls).toHaveLength(sent);
    expect(refresh).toHaveBeenCalledTimes(readsAgain ? 1 : 0);
    expectOneIdOnlyLine();
  },
);

/** B4 opened from a row shown as not confirmed. */
const fromB4 = (shown = openedB4.shown) =>
  recordCancellation(
    { ...openedB4, confirmed: false, shown },
    { status: "idle" },
    b4(),
  );
/** The import read "Abgesagt" from the calendar: cancelled, and still nobody confirmed it. */
const imported = json(200, {
  ...lesson,
  status: "cancelled",
  confirmed_at: null,
});
/** The import read a later end: still planned, unmarked and at its start, but billed as 120 minutes, not 90. */
const longer = json(200, { ...lesson, confirmed_at: null, minutes: 120 });
const decided = json(200, {
  ...lesson,
  status: "cancelled",
  billable: false,
  confirmed_at: lesson.ends_at,
});

// A list may be older than the lesson (#447): a write from a lesson shown as not confirmed goes out only while nobody
// confirmed it, as a `PATCH` with a status clears a recorded cancellation and the `PUT` replaces it, and only while
// what the import changes (status, calendar mark, start, and the duration a write sends or bills: #448, #457) is as
// shown.
test.each([
  [
    "“Gehalten” on a lesson confirmed meanwhile",
    () => confirmLesson({}, row("held")),
    decided,
    1,
    { message: notConfirmed.outdated, outdated: true },
  ],
  [
    "“Ausgefallen” on a lesson confirmed meanwhile",
    () => confirmLesson({}, row("not_held")),
    decided,
    1,
    { message: notConfirmed.outdated, outdated: true },
  ],
  [
    "“Absage < 24 h” on a lesson confirmed meanwhile",
    () => confirmLesson({}, row("late_cancellation")),
    decided,
    1,
    { message: notConfirmed.outdated, outdated: true },
  ],
  [
    "B4 on a lesson confirmed meanwhile",
    () => fromB4(),
    decided,
    1,
    { status: "outdated", message: cancelCopy.outdated },
  ],
  [
    "“Gehalten” on a lesson the import marked “Abgesagt” meanwhile",
    () => confirmLesson({}, row("held")),
    imported,
    1,
    { message: notConfirmed.changed, outdated: true },
  ],
  [
    "“Gehalten” on a lesson with a note, cancelled in the calendar meanwhile: only its mark says so",
    () => confirmLesson({}, row("held")),
    json(200, { ...lesson, confirmed_at: null, calendar_state: "changed" }),
    1,
    { message: notConfirmed.changed, outdated: true },
  ],
  [
    "“Absage < 24 h” on a lesson the import moved to another day meanwhile",
    () => confirmLesson({}, row("late_cancellation")),
    json(200, {
      ...lesson,
      confirmed_at: null,
      starts_at: "2026-12-08T15:00:00+00:00",
    }),
    1,
    { message: notConfirmed.changed, outdated: true },
  ],
  [
    "B4 on a lesson the import marked “Abgesagt” meanwhile",
    () => fromB4(),
    imported,
    1,
    { status: "outdated", message: cancelCopy.changed },
  ],
  [
    "“Gehalten” on a lesson whose duration was changed meanwhile",
    () => confirmLesson({}, row("held", "90")),
    json(200, { ...lesson, confirmed_at: null, minutes: 60 }),
    1,
    { message: notConfirmed.minutesChanged, outdated: true },
  ],
  [
    "“Absage < 24 h” on a lesson the import made longer meanwhile",
    () => confirmLesson({}, row("late_cancellation")),
    longer,
    1,
    { message: notConfirmed.minutesChanged, outdated: true },
  ],
  [
    "B4 on a lesson the import made longer meanwhile",
    () => fromB4(),
    longer,
    1,
    { status: "outdated", message: cancelCopy.minutesChanged },
  ],
  [
    "“Gehalten” when the read fails",
    () => confirmLesson({}, row("held")),
    refusal(503, "unavailable"),
    0,
    { message: notConfirmed.unchecked },
  ],
  [
    "B4 when the read gets no answer",
    () => fromB4(),
    () => Promise.reject(new TypeError("fetch failed")),
    0,
    { status: "refused", message: cancelCopy.unchecked },
  ],
  [
    "“Gehalten” when the read does not say whether the lesson is confirmed",
    () => confirmLesson({}, row("held")),
    json(200, { id: lesson.id }),
    0,
    { message: notConfirmed.unchecked },
  ],
  [
    "“Ausgefallen” on a lesson that is gone",
    () => confirmLesson({}, row("not_held")),
    refusal(404, "lesson_not_found"),
    0,
    { message: notConfirmed.errors.lesson_not_found },
  ],
])(
  "an outdated row writes nothing: %s",
  async (_name, act, now, rereads, state) => {
    read.current = now;
    answer.current = confirmed;
    expect(await act()).toEqual(state);
    expect(calls).toEqual([READ]);
    expect(refresh).toHaveBeenCalledTimes(rereads);
    expectOneIdOnlyLine();
  },
);

test("B4 on a lesson shown as not confirmed records it once nobody else did", async () => {
  answer.current = recorded(LATE);
  expect(await fromB4()).toEqual({ status: "recorded" });
  expect(calls).toEqual([READ, { ...PUT, body: LATE }]);
});

test("a lesson the page showed as cancelled and changed keeps its outcomes, however the API spells its start", async () => {
  read.current = json(200, {
    ...lesson,
    status: "cancelled",
    calendar_state: "changed",
    starts_at: "2026-12-07T16:00:00.000+01:00",
    confirmed_at: null,
  });
  answer.current = confirmed;
  const form = row("held");
  form.set("shownStatus", "cancelled");
  form.set("shownCalendarState", "changed");
  expect(await confirmLesson({}, form)).toEqual({});
  answer.current = recorded(LATE);
  expect(
    await fromB4({
      ...openedB4.shown,
      status: "cancelled",
      calendarState: "changed",
    }),
  ).toEqual({ status: "recorded" });
  expect(calls.map(({ method }) => method)).toEqual([
    "GET",
    "PATCH",
    "GET",
    "PUT",
  ]);
});

const PREVIEW = { method: "POST", path: `${PUT.path}/preview` };
const previewed = json(200, {
  amount_cents: 3125,
  minutes_before: 1260,
  notice: "late",
  suggest_billable: true,
});

// The preview is a read: one request for the kind and time on screen, its answer as it came, never a refresh or a
// log line; a kind that takes a time asks nothing without one.
test.each([
  [
    "a family's cancellation with a time",
    { kind: "family", cancelledAt: "2026-12-06T19:00" },
    previewed,
    [{ kind: "family", cancelled_at: "2026-12-06T19:00:00+01:00" }],
    {
      status: "previewed",
      amountCents: 3125,
      minutesBefore: 1260,
      notice: "late",
      suggestBillable: true,
    },
  ],
  [
    "a no-show: no time, whatever the input holds",
    { kind: "no_show", cancelledAt: "2026-12-06T19:00" },
    json(200, {
      amount_cents: 3125,
      minutes_before: null,
      notice: null,
      suggest_billable: true,
    }),
    [{ kind: "no_show" }],
    {
      status: "previewed",
      amountCents: 3125,
      minutesBefore: null,
      notice: null,
      suggestBillable: true,
    },
  ],
  [
    "an answer off the contract",
    { kind: "family", cancelledAt: "2026-12-06T19:00" },
    json(200, { amount_cents: 3125 }),
    [{ kind: "family", cancelled_at: "2026-12-06T19:00:00+01:00" }],
    { status: "failed" },
  ],
] as const)(
  "B4's preview: %s",
  async (_name, input, response, bodies, view) => {
    answer.current = response;
    expect(
      await previewCancellation({ lessonId: lesson.id, ...input }),
    ).toEqual(view);
    expect(calls).toEqual(bodies.map((body) => ({ ...PREVIEW, body })));
    expect(refresh).not.toHaveBeenCalled();
    expect(logLines()).toEqual([]);
  },
);

// However long the page has been open: the start is the API's now, and the clock this server's (Berlin is UTC+1).
test.each([
  [
    "before the start: now, cut to the minute",
    "14:59:59",
    200,
    "2026-12-07T15:59",
  ],
  ["from the start on: none", "15:00:00", 200, ""],
  ["when the lesson cannot be read: none", "14:59:59", 503, ""],
])("“Abgesagt am” as B4 opens %s", async (_name, now, status, cancelledAt) => {
  vi.useFakeTimers({ now: new Date(`2026-12-07T${now}Z`), toFake: ["Date"] });
  onTestFinished(() => void vi.useRealTimers());
  read.current = json(status, { ...lesson, starts_at: "2026-12-07T15:00:00Z" });
  expect(await readCancelledAt(lesson.id)).toEqual({ cancelledAt });
  expect(calls).toEqual([READ]);
  expect(refresh).not.toHaveBeenCalled();
});

// Each of A4's and the popover's actions checks the session with the admin role before anything else: a refused
// session reaches no API operation, the reads included.
test.each([
  ["A4's “Eintragen”", () => addLesson({ status: "idle" }, a4())],
  ["A4's quote", () => quoteLesson(quoteInput())],
  ["A4's payer read", () => readStudentPayer(STUDENT)],
  [
    "the popover's “Speichern”",
    () => editLesson(opened, { status: "idle" }, popover({ minutes: "45" })),
  ],
  [
    "the popover's “Neu ermitteln”",
    () =>
      resolveLessonPayer({ status: "idle" }, form({ lessonId: resolvable.id })),
  ],
  [
    "B4's “Absage speichern”",
    () => recordCancellation(openedB4, { status: "idle" }, b4()),
  ],
  ["B4's “Abgesagt am”", () => readCancelledAt(lesson.id)],
  [
    "B4's preview",
    () =>
      previewCancellation({
        lessonId: lesson.id,
        kind: "no_show",
        cancelledAt: "",
      }),
  ],
])("%s without an admin session calls no API", async (_name, act) => {
  answer.current = created;
  requireSession.mockRejectedValueOnce(new Error("NEXT_REDIRECT"));
  await expect(act()).rejects.toThrow("NEXT_REDIRECT");
  expect(requireSession).toHaveBeenCalledWith({ role: "admin" });
  expect(calls).toEqual([]);
});

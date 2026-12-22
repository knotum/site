import { beforeEach, expect, test, vi } from "vitest";

import { createKnotumApiClient } from "@knotum/api-client";
import { notConfirmedLessons } from "@knotum/api-client/stub/fixtures";
import { notConfirmed } from "@/content/lessons";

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

import { confirmLesson } from "./actions";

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
    const lines = [console.info, console.warn, console.error].flatMap((log) =>
      vi.mocked(log).mock.calls.map(([line]) => String(line)),
    );
    expect(lines).toHaveLength(1);
    const [, context] = /^\[admin\] [\w ]+ (\{.*\})$/.exec(lines[0]!) ?? [];
    expect(
      Object.keys(JSON.parse(context!) as object).every((key) =>
        ["lessonId", "code", "status", "cause", "requestId"].includes(key),
      ),
    ).toBe(true);
  },
);

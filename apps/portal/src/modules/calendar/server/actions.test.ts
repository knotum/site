import { redirect } from "next/navigation";
import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";

import { createKnotumApiClient, RequestNotSent } from "@knotum/api-client";
import { startStub, type RunningStub } from "@knotum/api-client/stub";
import {
  adminAccount,
  calendarEvents,
  stubClient,
  students,
} from "@knotum/api-client/stub/fixtures";
import { calendarEvents as copy } from "@/content/calendar-events";

const { api, refresh, requireSession } = vi.hoisted(() => ({
  /** The stub and the access token of this test's own login: each login has its own copy of the data. */
  api: { url: "", token: "", ended: undefined as unknown },
  /** `refresh()` re-reads the page: the only way a row leaves the region. */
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
      baseUrl: api.url,
      fetch: async (request) => {
        if (api.ended) throw new RequestNotSent(api.ended);
        request.headers.set("Authorization", `Bearer ${api.token}`);
        return fetch(request);
      },
    }),
}));

import { apiFor } from "@/modules/auth/server";

import { assignCalendarEvent, dismissCalendarEvent } from "./actions";

const form = (fields: Record<string, string | undefined>) => {
  const data = new FormData();
  for (const [name, value] of Object.entries(fields)) {
    if (value !== undefined) data.set(name, value);
  }
  return data;
};

const client = () => apiFor(undefined as never);

/** The occurrences the API lists now, by id. */
async function listed(): Promise<string[]> {
  const { data } = await client().GET("/api/v1/billing/calendar/events");
  return data!.items.map(({ id }) => id);
}

const adminLines = () =>
  vi
    .mocked(console.info)
    .mock.calls.concat(vi.mocked(console.warn).mock.calls)
    .map(([line]) => String(line))
    .filter((line) => line.startsWith("[admin]"));
const errorLines = () =>
  vi
    .mocked(console.error)
    .mock.calls.map(([line]) => String(line))
    .filter((line) => line.startsWith("[admin]"));

let stub: RunningStub;
beforeAll(async () => {
  stub = await startStub();
  api.url = stub.url;
});
afterAll(() => stub.close());
beforeEach(async () => {
  refresh.mockClear();
  requireSession.mockClear();
  for (const level of ["info", "warn", "error"] as const) {
    vi.spyOn(console, level).mockImplementation(() => {});
  }
  // A login of its own: the test starts from the fixtures, whatever another test wrote.
  const response = await fetch(`${stub.url}/api/v1/auth/token`, {
    method: "POST",
    body: new URLSearchParams({
      grant_type: "password",
      username: adminAccount.username,
      password: adminAccount.password,
      client_id: stubClient.clientId,
      client_secret: stubClient.clientSecret,
    }),
  });
  api.token = (
    (await response.json()) as { access_token: string }
  ).access_token;
});

test("assigning sends the chosen student, subject and minutes with the ticked alias, and the event leaves only after the API created the lesson", async () => {
  const event = calendarEvents.unmatched;
  const sent = stub.assignments.length;

  const state = await assignCalendarEvent(
    event.id,
    {},
    form({
      student_id: students.miaSchneider.id,
      subject: " Mathe ",
      minutes: "45",
      alias: "Mia S.",
    }),
  );

  expect(state).toEqual({});
  expect(requireSession).toHaveBeenCalledWith({ role: "admin" });
  expect(stub.assignments.slice(sent)).toEqual([
    {
      eventId: event.id,
      body: {
        student_id: students.miaSchneider.id,
        subject: "Mathe",
        minutes: 45,
        alias: "Mia S.",
      },
    },
  ]);
  expect(refresh).toHaveBeenCalledOnce();
  expect(await listed()).not.toContain(event.id);
  // Nobody confirmed the lesson and it has started: L1's read ("Noch nicht bestätigt") lists it.
  const { data } = await client().GET("/api/v1/billing/lessons", {
    params: {
      query: {
        starts_before: new Date(Date.now() + 30 * 60_000).toISOString(),
        confirmed: false,
      },
    },
  });
  const created = data!.items.filter(
    (lesson) =>
      lesson.student_id === students.miaSchneider.id &&
      lesson.starts_at === event.starts_at,
  );
  expect(created).toEqual([
    expect.objectContaining({
      student_id: students.miaSchneider.id,
      subject: "Mathe",
      minutes: 45,
      starts_at: event.starts_at,
      status: "planned",
      confirmed_at: null,
    }),
  ]);
  // One line, ids only: no alias, name or subject.
  expect(adminLines()).toEqual([
    `[admin] calendar_assign ok {"eventId":"${event.id}","lessonId":"${created[0]!.id}"}`,
  ]);
});

test.each([
  {
    outcome: "a refusal",
    event: calendarEvents.ambiguous,
    student: students.leaBecker.id,
    message: copy.errors.byCode.lesson_already_exists,
    rereads: false,
    line: '[admin] calendar_assign refused {"eventId":"%s","status":409,"code":"lesson_already_exists"}',
  },
  {
    outcome: "a refusal of a stale row",
    event: calendarEvents.changed,
    student: students.noraKlein.id,
    message: copy.errors.byCode.calendar_event_already_assigned,
    rereads: true,
    line: '[admin] calendar_assign refused {"eventId":"%s","status":409,"code":"calendar_event_already_assigned"}',
  },
  {
    outcome: "an open outcome (503)",
    failNext: true,
    event: calendarEvents.unmatched,
    student: students.miaSchneider.id,
    message: copy.errors.unknown,
    rereads: true,
    line: '[admin] calendar_assign failed {"eventId":"%s","status":503,"code":"service_unavailable"}',
  },
])(
  "an assign the API did not take ($outcome) shows its message and re-reads only a stale row or an open outcome",
  async ({ event, student, message, rereads, line, ...setup }) => {
    if ("failNext" in setup) stub.failNextWrite(event.id);
    const state = await assignCalendarEvent(
      event.id,
      {},
      form({ student_id: student, subject: "Physik", minutes: "60" }),
    );

    expect(state).toEqual({ message });
    expect(requireSession).toHaveBeenCalledWith({ role: "admin" });
    expect(refresh).toHaveBeenCalledTimes(rereads ? 1 : 0);
    expect(await listed()).toContain(event.id);
    expect(adminLines().concat(errorLines())).toEqual([
      line.replace("%s", () => event.id),
    ]);
  },
);

test("dismissing an event sends one dismiss and it leaves the list", async () => {
  const event = calendarEvents.unmatched;
  const sent = stub.dismissals.length;
  expect(await dismissCalendarEvent(event.id)).toEqual({});
  expect(requireSession).toHaveBeenCalledWith({ role: "admin" });
  expect(stub.dismissals.slice(sent)).toEqual([event.id]);
  expect(refresh).toHaveBeenCalledOnce();
  expect(await listed()).not.toContain(event.id);
});

test("a session that ends before the call goes on to the login, not to an open outcome", async () => {
  try {
    redirect("/login");
  } catch (error) {
    api.ended = error;
  }
  await expect(dismissCalendarEvent(calendarEvents.unmatched.id)).rejects.toBe(
    api.ended,
  );
  api.ended = undefined;
  expect(refresh).not.toHaveBeenCalled();
});

test("an action without an admin session sends nothing", async () => {
  // `requireSession` redirects to the login, or answers 404 for another role, by throwing.
  const refused = Object.assign(new Error("not found"), { notFound: true });
  requireSession.mockRejectedValueOnce(refused).mockRejectedValueOnce(refused);
  const assignments = stub.assignments.length;
  const dismissals = stub.dismissals.length;
  await expect(
    assignCalendarEvent(
      calendarEvents.unmatched.id,
      {},
      form({
        student_id: students.miaSchneider.id,
        subject: "Mathe",
        minutes: "60",
      }),
    ),
  ).rejects.toBe(refused);
  await expect(dismissCalendarEvent(calendarEvents.unmatched.id)).rejects.toBe(
    refused,
  );
  expect(stub.assignments.length).toBe(assignments);
  expect(stub.dismissals.length).toBe(dismissals);
});

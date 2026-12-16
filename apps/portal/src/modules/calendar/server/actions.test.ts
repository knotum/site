import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  expect,
  test,
  vi,
} from "vitest";

import { startStub, type RunningStub } from "@knotum/api-client/stub";
import {
  adminAccount,
  calendarEvents,
  stubClient,
  students,
} from "@knotum/api-client/stub/fixtures";
import { calendarEvents as copy } from "@/content/calendar-events";

const { jar, env, refresh, visitor } = vi.hoisted(() => ({
  jar: new Map<string, { value: string; options: { maxAge?: number } }>(),
  env: {} as {
    knotumApi?: { url: string; clientId: string; clientSecret: string };
  },
  /** `refresh()` re-reads the page: the only way a row leaves the region. */
  refresh: vi.fn(),
  /** Each test logs in as a visitor of its own, so the login throttle starts afresh. */
  visitor: { address: "" },
}));

vi.mock("next/headers", () => ({
  headers: async () => new Headers({ "x-forwarded-for": visitor.address }),
  cookies: async () => ({
    get: (name: string) => {
      const cookie = jar.get(name);
      return cookie && cookie.options.maxAge !== 0
        ? { name, value: cookie.value }
        : undefined;
    },
    set: (name: string, value: string, options: { maxAge?: number }) =>
      jar.set(name, { value, options }),
  }),
}));
vi.mock("next/navigation", () => ({
  redirect: (path: string) => {
    throw Object.assign(new Error(`redirect to ${path}`), { path });
  },
  notFound: () => {
    throw Object.assign(new Error("not found"), { notFound: true });
  },
}));
vi.mock("next/server", () => ({ after: () => {} }));
vi.mock("next/cache", () => ({ refresh }));
vi.mock("@/lib/env", () => ({
  serverEnv: () => env,
  isProduction: () => false,
}));

import { apiFor, login, requireSession } from "@/modules/auth/server";
// eslint-disable-next-line import/no-restricted-paths -- the login gate admits only the admin, so a test builds a session of another role in the store, as auth's tests do.
import { sessionStore } from "@/modules/auth/server/session-store";

import { assignCalendarEvent, dismissCalendarEvent } from "./actions";

const form = (fields: Record<string, string | undefined>) => {
  const data = new FormData();
  for (const [name, value] of Object.entries(fields)) {
    if (value !== undefined) data.set(name, value);
  }
  return data;
};

/** The occurrences the API lists now, by id. */
async function listed(): Promise<string[]> {
  const { data } = await apiFor(await requireSession()).GET(
    "/api/v1/billing/calendar/events",
  );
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

const COOKIE = "knotum-portal";

let stub: RunningStub;
beforeAll(async () => {
  stub = await startStub();
});
afterAll(() => stub.close());
afterEach(() => vi.useRealTimers());
let visitors = 0;
beforeEach(async () => {
  visitor.address = `198.51.100.${(visitors += 1)}`;
  env.knotumApi = { url: stub.url, ...stubClient };
  jar.clear();
  refresh.mockClear();
  for (const level of ["info", "warn", "error"] as const) {
    vi.spyOn(console, level).mockImplementation(() => {});
  }
  await fetch(`${stub.url}/__stub/reset`, { method: "POST" });
  const data = new FormData();
  data.set("username", adminAccount.username);
  data.set("password", adminAccount.password);
  await expect(login({}, data)).rejects.toMatchObject({ path: "/" });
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
  // The lesson is ended and nobody confirmed it: "Noch nicht bestätigt" lists it (L1).
  const { data } = await apiFor(await requireSession()).GET(
    "/api/v1/billing/lessons",
    { params: { query: { ended: true, confirmed: false } } },
  );
  expect(data!.items).toEqual([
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
    `[admin] calendar_assign ok {"eventId":"${event.id}","lessonId":"${data!.items[0]!.id}"}`,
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
    if ("failNext" in setup) {
      await fetch(`${stub.url}/__stub/fail-next`, { method: "POST" });
    }
    const state = await assignCalendarEvent(
      event.id,
      {},
      form({ student_id: student, subject: "Physik", minutes: "60" }),
    );

    expect(state).toEqual({ message });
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
  expect(stub.dismissals.slice(sent)).toEqual([event.id]);
  expect(refresh).toHaveBeenCalledOnce();
  expect(await listed()).not.toContain(event.id);
});

test.each([
  { who: "without a session", rejects: { path: "/login" }, role: undefined },
  {
    who: "with a session of another role",
    rejects: { notFound: true },
    role: "tutor",
  },
])("an action $who sends nothing", async ({ rejects, role }) => {
  if (role === undefined) jar.clear();
  else {
    // The login gate admits only the admin: a session of another role is built in the store, as in auth's tests.
    Object.assign(sessionStore().get(jar.get(COOKIE)!.value)!, {
      roles: [role],
    });
  }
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
  ).rejects.toMatchObject(rejects);
  await expect(
    dismissCalendarEvent(calendarEvents.unmatched.id),
  ).rejects.toMatchObject(rejects);
  expect(stub.assignments.length).toBe(assignments);
  expect(stub.dismissals.length).toBe(dismissals);
});

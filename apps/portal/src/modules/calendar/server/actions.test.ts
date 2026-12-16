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

test("without the alias ticked the assign sends no alias", async () => {
  const sent = stub.assignments.length;
  await assignCalendarEvent(
    calendarEvents.ambiguous.id,
    {},
    form({
      student_id: students.jonasBecker.id,
      subject: "Physik",
      minutes: "90",
    }),
  );
  expect(stub.assignments.slice(sent).map(({ body }) => body)).toEqual([
    { student_id: students.jonasBecker.id, subject: "Physik", minutes: 90 },
  ]);
});

test.each([
  {
    refusal: "lesson_already_exists",
    event: calendarEvents.ambiguous,
    fields: { student_id: students.leaBecker.id },
  },
  {
    refusal: "calendar_alias_already_exists",
    event: calendarEvents.unmatched,
    fields: { student_id: students.noraKlein.id, alias: "Nora" },
  },
  {
    refusal: "calendar_event_already_assigned",
    event: calendarEvents.changed,
    fields: { student_id: students.noraKlein.id },
  },
  {
    refusal: "unknown_student",
    event: calendarEvents.unmatched,
    fields: { student_id: "00000000-0000-4000-8000-0000000009ff" },
  },
] as const)(
  "a refused assign ($refusal) shows its message and the event stays",
  async ({ refusal, event, fields }) => {
    const state = await assignCalendarEvent(
      event.id,
      {},
      form({ subject: "Physik", minutes: "60", ...fields }),
    );

    expect(state).toEqual({ message: copy.errors.byCode[refusal] });
    expect(refresh).not.toHaveBeenCalled();
    expect(await listed()).toContain(event.id);
    expect(adminLines()).toEqual([
      expect.stringMatching(
        `^\\[admin\\] calendar_assign refused .*"code":"${refusal}"`,
      ),
    ]);
  },
);

test.each([
  { field: "minutes off the quarter hour", fields: { minutes: "50" } },
  { field: "no student", fields: { student_id: "" } },
  { field: "an empty subject", fields: { subject: " " } },
])("a form with $field sends nothing", async ({ fields }) => {
  const sent = stub.assignments.length;
  const state = await assignCalendarEvent(
    calendarEvents.unmatched.id,
    {},
    form({
      student_id: students.miaSchneider.id,
      subject: "Mathe",
      minutes: "60",
      ...fields,
    }),
  );
  expect(state).toEqual({ message: copy.errors.byCode.validation_error });
  expect(stub.assignments.length).toBe(sent);
  expect(refresh).not.toHaveBeenCalled();
});

test.each([
  { kind: "without a lesson", event: calendarEvents.unmatched },
  { kind: "with a changed lesson", event: calendarEvents.changed },
])(
  "dismissing an event $kind sends one dismiss and it leaves the list",
  async ({ event }) => {
    const sent = stub.dismissals.length;
    expect(await dismissCalendarEvent(event.id)).toEqual({});
    expect(stub.dismissals.slice(sent)).toEqual([event.id]);
    expect(refresh).toHaveBeenCalledOnce();
    expect(await listed()).not.toContain(event.id);
  },
);

test("an action without a session sends nothing", async () => {
  jar.clear();
  const sent = stub.assignments.length;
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
  ).rejects.toMatchObject({ path: "/login" });
  await expect(
    dismissCalendarEvent(calendarEvents.unmatched.id),
  ).rejects.toMatchObject({ path: "/login" });
  expect(stub.assignments.length).toBe(sent);
});

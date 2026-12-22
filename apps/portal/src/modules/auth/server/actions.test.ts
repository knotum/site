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
  scopedTutorAccount,
  stubClient,
} from "@knotum/api-client/stub/fixtures";

const { jar, pending, env, visitor } = vi.hoisted(() => ({
  /** The response's cookies as the actions set them; `maxAge: 0` deletes. */
  jar: new Map<string, { value: string; options: { maxAge?: number } }>(),
  /** Tasks the actions hand to `after()`. */
  pending: [] as (() => unknown)[],
  env: {} as {
    knotumApi?: { url: string; clientId: string; clientSecret: string };
  },
  /** The client address of the requests; each test is its own visitor, so the throttle starts afresh. */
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
vi.mock("next/server", () => ({
  after: (task: () => unknown) => pending.push(task),
}));
vi.mock("@/lib/env", () => ({
  serverEnv: () => env,
  isProduction: () => false,
}));

import { loginPage } from "@/content/login";

import { login, logout } from "./actions";
import { apiFor, requireSession } from "./session";
import { sessionStore } from "./session-store";

const COOKIE = "knotum-portal";
const form = ({
  username,
  password,
}: {
  username: string;
  password: string;
}) => {
  const data = new FormData();
  data.set("username", username);
  data.set("password", password);
  return data;
};
/** Runs what the actions left for after the response: the revokes. */
const settle = async () => {
  while (pending.length > 0) await pending.shift()?.();
};
const authLines = () =>
  vi
    .mocked(console.info)
    .mock.calls.concat(vi.mocked(console.warn).mock.calls)
    .map(([line]) => String(line))
    .filter((line) => line.startsWith("[auth]"));

// One stub for the file: the service token the revoke uses is cached per client, as in production.
let stub: RunningStub;
let seen = 0;
/** The revokes the stub received in this test. */
const revocations = () => stub.revocations.slice(seen);
beforeAll(async () => {
  stub = await startStub();
});
afterAll(() => stub.close());
afterEach(() => vi.useRealTimers());
let visitors = 0;
beforeEach(() => {
  visitor.address = `198.51.100.${(visitors += 1)}`;
  env.knotumApi = { url: stub.url, ...stubClient };
  seen = stub.revocations.length;
  jar.clear();
  pending.length = 0;
  for (const level of ["info", "warn", "error"] as const) {
    vi.spyOn(console, level).mockImplementation(() => {});
  }
});

test("the admin's session ends at logout, revoked by the client that logged in", async () => {
  await expect(login({}, form(adminAccount))).rejects.toMatchObject({
    path: "/",
  });
  const cookie = jar.get(COOKIE);
  expect(cookie?.options).toMatchObject({
    httpOnly: true,
    sameSite: "lax",
    path: "/",
  });
  expect(await requireSession()).toEqual({
    userId: adminAccount.me.user_id,
    partyId: adminAccount.me.party_id,
    roles: ["admin"],
  });

  const api = apiFor(await requireSession());
  await expect(logout()).rejects.toMatchObject({ path: "/login" });
  // A call that comes after the end sends nothing and ends on /login; it never reads as one that may have arrived.
  await expect(api.GET("/api/v1/auth/me")).rejects.toMatchObject({
    path: "/login",
  });
  expect(jar.get(COOKIE)?.options).toMatchObject({ maxAge: 0, path: "/" });
  await settle();
  expect(revocations()).toEqual([
    { clientId: stubClient.clientId, ended: true },
  ]);
  expect(authLines().map((line) => line.split(" ")[1])).toEqual([
    "signed_in",
    "logged_out",
  ]);

  // The cookie of the ended session opens nothing.
  jar.set(COOKIE, cookie!);
  await expect(requireSession()).rejects.toMatchObject({ path: "/login" });
});

test("a login without the admin role looks like a wrong password and is revoked", async () => {
  const timed = async (credentials: { username: string; password: string }) => {
    const startedAt = performance.now();
    const state = await login({}, form(credentials));
    return { state, elapsed: performance.now() - startedAt };
  };
  // Both answers come at a multiple of 500 ms, also when `/auth/me` alone takes longer than the first one.
  const send = globalThis.fetch;
  vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
    if (input instanceof Request && input.url.endsWith("/auth/me")) {
      await new Promise((resolve) => setTimeout(resolve, 550));
    }
    return send(input, init);
  });
  const { state: wrong, elapsed: wrongTook } = await timed({
    ...adminAccount,
    password: "wrong",
  });
  const { state: tutor, elapsed: tutorTook } = await timed(scopedTutorAccount);
  expect(wrongTook).toBeGreaterThan(490);
  expect(tutorTook).toBeGreaterThan(990);

  expect(wrong.message).toBeDefined();
  expect(tutor).toEqual({
    message: wrong.message,
    username: scopedTutorAccount.username,
  });
  expect(jar.has(COOKIE)).toBe(false);
  await settle();
  expect(revocations()).toEqual([
    { clientId: stubClient.clientId, ended: true },
  ]);
  // One line per attempt, ids only.
  expect(authLines()).toEqual([
    '[auth] invalid_grant {"status":400,"code":"invalid_grant"}',
    `[auth] not_admin {"userId":"${scopedTutorAccount.me.user_id}"}`,
  ]);
});

test("a page that needs the admin role answers a session of another role with a 404", async () => {
  await expect(login({}, form(adminAccount))).rejects.toMatchObject({
    path: "/",
  });
  await expect(requireSession({ role: "admin" })).resolves.toMatchObject({
    roles: ["admin"],
  });

  // The login gate admits only the admin: a session of another role is built in the store.
  Object.assign(sessionStore().get(jar.get(COOKIE)!.value)!, {
    roles: ["tutor"],
  });
  await expect(requireSession({ role: "admin" })).rejects.toMatchObject({
    notFound: true,
  });
  await expect(requireSession()).resolves.toMatchObject({ roles: ["tutor"] });
});

test("a session id the store does not know lands on /login", async () => {
  await expect(requireSession()).rejects.toMatchObject({ path: "/login" });
  jar.set(COOKIE, { value: "A".repeat(43), options: {} });
  await expect(requireSession()).rejects.toMatchObject({ path: "/login" });
});

test("a login that carries a session cookie ends that session first", async () => {
  await expect(login({}, form(adminAccount))).rejects.toMatchObject({
    path: "/",
  });
  const first = jar.get(COOKIE)!;
  await expect(login({}, form(adminAccount))).rejects.toMatchObject({
    path: "/",
  });

  expect(jar.get(COOKIE)?.value).not.toBe(first.value);
  await settle();
  expect(revocations()).toEqual([
    { clientId: stubClient.clientId, ended: true },
  ]);
  jar.set(COOKIE, first);
  await expect(requireSession()).rejects.toMatchObject({ path: "/login" });
});

test("a wrong password counts against the throttle; an attempt the API never checked the password of does not", async () => {
  env.knotumApi!.url = "http://127.0.0.1:9"; // nothing listens: the password is never checked
  for (let attempt = 0; attempt < 6; attempt += 1) {
    expect((await login({}, form(adminAccount))).message).toBe(
      loginPage.messages.failed,
    );
  }
  env.knotumApi!.url = stub.url;

  const wrong = form({ ...adminAccount, password: "wrong" });
  for (let attempt = 0; attempt < 5; attempt += 1) {
    expect((await login({}, wrong)).message).toBe(
      loginPage.messages.invalidCredentials,
    );
  }
  // Counted at the start: over the limit, not even the right password reaches the API. The form keeps the e-mail.
  const send = vi.spyOn(globalThis, "fetch");
  expect(await login({}, form(adminAccount))).toEqual({
    message: loginPage.messages.rateLimited,
    username: adminAccount.username,
  });
  expect(send).not.toHaveBeenCalled();
});

test("concurrent requests renew a session's token once, a minute before it expires", async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  await expect(login({}, form(adminAccount))).rejects.toMatchObject({
    path: "/",
  });
  const stored = sessionStore().get(jar.get(COOKIE)!.value)!;
  const { accessToken } = stored;

  vi.setSystemTime(stored.accessExpiresAt - 60_000);
  // A second refresh would present the rotated token, which the stub refuses: the session would end.
  await Promise.all([requireSession(), requireSession()]);
  expect(stored.accessToken).not.toBe(accessToken);
  // The next refresh presents the rotated refresh token; the spent one would end the session.
  vi.setSystemTime(stored.accessExpiresAt - 60_000);
  await expect(requireSession()).resolves.toBeDefined();
  expect(authLines().filter((line) => line.includes("session_ended"))).toEqual(
    [],
  );
});

test("a logout while the refresh is under way ends the session and revokes the rotated token too", async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  await expect(login({}, form(adminAccount))).rejects.toMatchObject({
    path: "/",
  });
  vi.setSystemTime(
    sessionStore().get(jar.get(COOKIE)!.value)!.accessExpiresAt - 60_000,
  );
  // The logout falls between the refresh grant and the answer of `/auth/me`.
  const send = globalThis.fetch;
  vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
    if (input instanceof Request && input.url.endsWith("/auth/me")) {
      await expect(logout()).rejects.toMatchObject({ path: "/login" });
    }
    return send(input, init);
  });

  await expect(requireSession()).rejects.toMatchObject({ path: "/login" });
  await settle();
  // The logout's own, and the one of the token the refresh brought after it.
  expect(revocations()).toHaveLength(2);
});

test("a session ends with the API session it holds", async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  await expect(login({}, form(adminAccount))).rejects.toMatchObject({
    path: "/",
  });

  vi.setSystemTime(sessionStore().get(jar.get(COOKIE)!.value)!.endsAt);
  await expect(requireSession()).rejects.toMatchObject({ path: "/login" });
  // Ended by the lifetime check, before any refresh is tried.
  expect(authLines().at(-1)).toMatch(/^\[auth\] session_expired /);
});

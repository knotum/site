import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";

import { startStub, type RunningStub } from "@knotum/api-client/stub";
import {
  adminAccount,
  scopedTutorAccount,
  stubClient,
} from "@knotum/api-client/stub/fixtures";

const { jar, pending, env } = vi.hoisted(() => ({
  /** The response's cookies as the actions set them; `maxAge: 0` deletes. */
  jar: new Map<string, { value: string; options: { maxAge?: number } }>(),
  /** Tasks the actions hand to `after()`. */
  pending: [] as (() => unknown)[],
  env: {} as {
    knotumApi?: { url: string; clientId: string; clientSecret: string };
  },
}));

vi.mock("next/headers", () => ({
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
}));
vi.mock("next/server", () => ({
  after: (task: () => unknown) => pending.push(task),
}));
vi.mock("@/lib/env", () => ({
  serverEnv: () => env,
  isProduction: () => false,
}));

import { login, logout } from "./actions";
import { apiFor, requireSession } from "./session";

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
  env.knotumApi = { url: stub.url, ...stubClient };
});
afterAll(() => stub.close());
beforeEach(() => {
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

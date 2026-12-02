import { beforeEach, expect, test, vi } from "vitest";

import { createAuthService } from "./auth-service";
import {
  ADMIN,
  BASE_URL,
  CLIENT,
  FakeCookieJar,
  FakeKnotumApi,
  RedirectSignal,
} from "./fake-knotum-api";
import { MemorySessionStore } from "./session-store";
import { createKnotumApiAuthApi } from "./knotum-api";
import { createLoginThrottle } from "./throttle";

const jar = vi.hoisted(() => ({ current: undefined as unknown }));
const service = vi.hoisted(() => ({ current: null as unknown }));

vi.mock("next/headers", () => ({ cookies: async () => jar.current }));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new RedirectSignal(url);
  },
}));
vi.mock("./runtime", () => ({ authService: () => service.current }));

const { requireAdminSession, KnotumApiUnavailableError } =
  await import("./session");

let knotumApi: FakeKnotumApi;
let clock: number;
let store: MemorySessionStore;

beforeEach(() => {
  knotumApi = new FakeKnotumApi();
  clock = Date.UTC(2026, 10, 10, 9, 0, 0);
  const now = () => clock;
  store = new MemorySessionStore({ now });
  service.current = createAuthService({
    api: createKnotumApiAuthApi(
      { baseUrl: BASE_URL, clientId: CLIENT.id, clientSecret: CLIENT.secret },
      knotumApi.fetch,
    ),
    store,
    throttle: createLoginThrottle({ now }),
    refreshes: new Map(),
    serviceToken: {},
    now,
    log: () => {},
  });
});

async function adminCookie(): Promise<string> {
  const result = await (
    service.current as ReturnType<typeof createAuthService>
  ).login({ email: ADMIN.email, password: ADMIN.password }, "shared");
  if (!result.ok) throw new Error(result.failure);
  // Tests run outside a production build: the cookie goes without its prefix.
  jar.current = new FakeCookieJar({ "portal-session": result.sessionId });
  return result.sessionId;
}

test("a live admin session hands out who is logged in, never a token", async () => {
  await adminCookie();
  const session = await requireAdminSession();
  expect(session).toEqual({
    userId: ADMIN.userId,
    partyId: ADMIN.partyId,
    roles: ["admin"],
  });
  expect(JSON.stringify(session)).not.toMatch(/sf_(at|rt)_/);
});

test("without a session cookie the request lands on /login", async () => {
  jar.current = new FakeCookieJar();
  await expect(requireAdminSession()).rejects.toEqual(
    new RedirectSignal("/login"),
  );
});

test("after invalid_grant on refresh the next request lands on /login", async () => {
  const id = await adminCookie();
  knotumApi.revokeSession(store.get(id)?.refreshToken ?? "");
  clock = (store.get(id)?.accessExpiresAt ?? 0) + 1;

  await expect(requireAdminSession()).rejects.toEqual(
    new RedirectSignal("/login"),
  );
  await expect(requireAdminSession()).rejects.toEqual(
    new RedirectSignal("/login"),
  );
});

test("knotum API unreachable keeps the session and shows an error instead of /login", async () => {
  const id = await adminCookie();
  clock = (store.get(id)?.accessExpiresAt ?? 0) + 1;
  knotumApi.down = true;

  await expect(requireAdminSession()).rejects.toBeInstanceOf(
    KnotumApiUnavailableError,
  );
  expect(store.get(id)).toBeDefined();
});

test("an unconfigured portal has no sessions", async () => {
  await adminCookie();
  service.current = null;
  await expect(requireAdminSession()).rejects.toEqual(
    new RedirectSignal("/login"),
  );
});

test("the admin area reads the cookie even unconfigured, so a build never prerenders it as a redirect", async () => {
  // Reading the cookie is what makes Next render the page per request; `next build` runs without the variables.
  const cookieJar = new FakeCookieJar();
  const read = vi.spyOn(cookieJar, "get");
  jar.current = cookieJar;
  service.current = null;

  await expect(requireAdminSession()).rejects.toBeInstanceOf(RedirectSignal);
  expect(read).toHaveBeenCalled();
});

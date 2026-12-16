import { afterEach, describe, expect, test, vi } from "vitest";

import { startStub, type RunningStub } from "../stub/server.ts";
import { stubClient } from "../stub/fixtures.ts";
import { createKnotumApiClient, KnotumApiError } from "./client.ts";
import { createServiceTokens } from "./service-token.ts";
import { requestToken } from "./token.ts";

const BASE_URL = "http://api.example.test";

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

describe("createKnotumApiClient", () => {
  test("each call sends its own x-request-id, never follows a redirect, skips every cache and cannot change that", async () => {
    const requests: Request[] = [];
    const api = createKnotumApiClient({
      baseUrl: BASE_URL,
      fetch: async (request) => {
        requests.push(request);
        return json(401, { code: "unauthorized", detail: "Not authenticated" });
      },
    });

    const { error } = await api.GET("/api/v1/auth/me");
    await api.GET("/api/v1/auth/me", {
      redirect: "follow",
      cache: "force-cache",
      baseUrl: "https://elsewhere.example",
    });

    expect(error?.code).toBe("unauthorized");
    expect(
      requests.map((r) => [new URL(r.url).origin, r.redirect, r.cache]),
    ).toEqual([
      [BASE_URL, "error", "no-store"],
      [BASE_URL, "error", "no-store"],
    ]);
    const [first, second] = requests.map((r) => r.headers.get("x-request-id"));
    expect(first).toMatch(/^[0-9a-f-]{36}$/);
    expect(second).not.toBe(first);
  });

  test("a call that outlasts its operation's timeout fails as `timeout`", async () => {
    const timer = new AbortController();
    const timeout = vi
      .spyOn(AbortSignal, "timeout")
      .mockReturnValue(timer.signal);
    const api = createKnotumApiClient({
      baseUrl: BASE_URL,
      fetch: (request) =>
        new Promise((_, reject) => {
          const abort = () => reject(request.signal.reason);
          if (request.signal.aborted) abort();
          request.signal.addEventListener("abort", abort);
        }),
    });

    const call = api.GET("/api/v1/auth/me");
    timer.abort(new DOMException("timed out", "TimeoutError"));

    await expect(call).rejects.toBeInstanceOf(KnotumApiError);
    await expect(call).rejects.toMatchObject({ reason: "timeout" });
    expect(timeout).toHaveBeenCalledWith(10_000);
  });

  test.each([
    ["an empty 502", new Response(null, { status: 502 })],
    ["an HTML 502", new Response("<html>Bad gateway</html>", { status: 502 })],
    ["an empty 200", new Response(null, { status: 200 })],
  ])("%s is an error (`off_contract`), never a default", async (_, answer) => {
    const api = createKnotumApiClient({
      baseUrl: BASE_URL,
      fetch: async () => answer,
    });

    await expect(api.GET("/api/v1/auth/me")).rejects.toMatchObject({
      name: "KnotumApiError",
      reason: "off_contract",
    });
  });

  test("a call that fails before it is sent is not blamed on the network", async () => {
    const api = createKnotumApiClient({
      baseUrl: BASE_URL,
      fetch: async () => json(200, {}),
    });

    await expect(
      api.GET("/api/v1/auth/me", { headers: { "x-bad": "a\nb" } }),
    ).rejects.not.toBeInstanceOf(KnotumApiError);
  });
});

describe("requestToken", () => {
  test.each([
    [
      "a token",
      json(200, {
        access_token: "at",
        token_type: "bearer",
        expires_in: 300,
        scope: "auth:users:login",
      }),
      { ok: true, token: expect.objectContaining({ access_token: "at" }) },
    ],
    [
      "an error envelope",
      json(400, { code: "invalid_grant", detail: "Invalid credentials" }),
      {
        ok: false,
        failure: { cause: "http", status: 400, code: "invalid_grant" },
      },
    ],
    [
      "a token without access_token",
      json(200, { token_type: "bearer", expires_in: 300, scope: "" }),
      { ok: false, failure: { cause: "off_contract" } },
    ],
    [
      "an error that is no envelope",
      new Response("<html>Bad gateway</html>", { status: 502 }),
      { ok: false, failure: { cause: "off_contract" } },
    ],
  ])("maps %s to its outcome", async (_, answer, outcome) => {
    let sent: Request | undefined;
    const api = createKnotumApiClient({
      baseUrl: BASE_URL,
      fetch: async (request) => {
        sent = request;
        return answer;
      },
    });

    const result = await requestToken(
      api,
      { clientId: "client", clientSecret: "secret" },
      { grant_type: "password", username: "a@example.test", password: "p w" },
    );

    expect(result).toEqual(outcome);
    expect(sent?.headers.get("authorization")).toBe(
      `Basic ${btoa("client:secret")}`,
    );
    expect(await sent?.text()).toBe(
      "grant_type=password&username=a%40example.test&password=p+w",
    );
  });
});

describe("createServiceTokens", () => {
  let stub: RunningStub | undefined;
  afterEach(() => stub?.close());

  test("a client's token is fetched once, shared and renewed only near its expiry", async () => {
    stub = await startStub();
    let tokenRequests = 0;
    const api = createKnotumApiClient({
      baseUrl: stub.url,
      fetch: (request) => {
        tokenRequests += 1;
        return fetch(request);
      },
    });
    let now = 0;
    const serviceToken = createServiceTokens(() => now);

    const [first, second] = await Promise.all([
      serviceToken(api, stubClient),
      serviceToken(api, stubClient),
    ]);
    now = 239_000; // the stub's token lives 300 s; renewed from 60 s before
    const third = await serviceToken(api, stubClient);
    now = 240_000;
    const fourth = await serviceToken(api, stubClient);

    expect(first.ok && first.accessToken).toBeTruthy();
    expect([second, third]).toEqual([first, first]);
    expect(fourth).not.toEqual(first);
    expect(tokenRequests).toBe(2);
  });

  test("a failed token request is not cached", async () => {
    stub = await startStub();
    const api = createKnotumApiClient({ baseUrl: stub.url });
    const serviceToken = createServiceTokens();
    const wrong = { ...stubClient, clientSecret: "wrong" };

    expect(await serviceToken(api, wrong)).toEqual({
      ok: false,
      failure: { cause: "http", status: 401, code: "invalid_client" },
    });
    expect((await serviceToken(api, stubClient)).ok).toBe(true);
  });
});

import { expect, test } from "vitest";

import { createKnotumApiClient } from "@knotum/api-client";
import { adminAccount } from "@knotum/api-client/stub/fixtures";

import { refreshTokens } from "./refresh";

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
const token = (refresh_token?: string) =>
  json(200, {
    access_token: "at-new",
    token_type: "bearer",
    expires_in: 300,
    scope: "billing:read billing:write crm:read",
    refresh_token,
    refresh_expires_in: 3_600,
  });
const me = (overrides: object) =>
  json(200, {
    ...adminAccount.me,
    client_id: "portal-test",
    principal_type: "user",
    ...overrides,
  });
const error = (status: number, code: string) =>
  json(status, { code, detail: code });
const networkDown = () => Promise.reject(new TypeError("fetch failed"));

type Answer = () => Response | Promise<Response>;

/**
 * Every answer of the refresh grant and of the `/auth/me` that follows it, with what becomes of the session and
 * which refresh token is revoked: the old one before the API rotated it, the new one after. One row per answer,
 * unformatted, keeps the table readable.
 */
// prettier-ignore
test.each<[string, Answer, Answer | null, string, string | undefined]>([
  ["renewed", () => token("rt-new"), () => me({}), "ok", undefined],
  ["invalid_grant", () => error(400, "invalid_grant"), null, "refused", undefined],
  ["internal_error", () => error(500, "internal_error"), null, "failed", "rt-old"],
  ["no answer", networkDown, null, "failed", "rt-old"],
  ["a token without a refresh token", () => token(), null, "failed", "rt-old"],
  ["me: role lost", () => token("rt-new"), () => me({ roles: ["tutor"] }), "role_lost", "rt-new"],
  ["me: another person", () => token("rt-new"), () => me({ user_id: "00000000-0000-4000-8000-000000000009" }), "role_lost", "rt-new"],
  ["me: internal_error", () => token("rt-new"), () => error(500, "internal_error"), "failed", "rt-new"],
])("a refresh answered %s", async (_answer, tokenAnswer, meAnswer, result, revoked) => {
  const api = createKnotumApiClient({
    baseUrl: "http://api.test",
    fetch: async (request) => {
      const path = new URL(request.url).pathname;
      if (path === "/api/v1/auth/token") return tokenAnswer();
      if (path === "/api/v1/auth/me" && meAnswer) return meAnswer();
      throw new Error(`unexpected call: ${path}`);
    },
  });
  const outcome = await refreshTokens(
    api,
    { clientId: "portal-test", clientSecret: "test-secret" },
    { refreshToken: "rt-old", userId: adminAccount.me.user_id! },
  );

  if (outcome.ok) {
    expect(result).toBe("ok");
    expect(outcome).toMatchObject({ accessToken: "at-new", refreshToken: "rt-new" });
  } else {
    expect(outcome.reason).toBe(result);
    expect(outcome.revoke).toBe(revoked);
  }
});

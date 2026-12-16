import { expect, test, vi } from "vitest";

import { createKnotumApiClient } from "@knotum/api-client";
import { adminAccount } from "@knotum/api-client/stub/fixtures";

import { authenticate, LOGIN_FAILURES } from "./login";

const json = (status: number, body: unknown, headers?: HeadersInit) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...headers },
  });
const apiError = (status: number, code: string, detail: string) =>
  json(status, { code, detail });

const token = json(200, {
  access_token: "at-test",
  token_type: "bearer",
  expires_in: 300,
  scope: "billing:read billing:write crm:read",
  refresh_token: "rt-test",
  refresh_expires_in: 28_800,
});
const me = (overrides: object) =>
  json(200, {
    ...adminAccount.me,
    client_id: "portal-test",
    principal_type: "user",
    ...overrides,
  });
const networkDown = () => Promise.reject(new TypeError("fetch failed"));
/** No answer until the call's timeout aborts it. */
const noAnswerInTime = (request: Request) =>
  new Promise<Response>((_, reject) =>
    request.signal.addEventListener("abort", () =>
      reject(request.signal.reason),
    ),
  );

type Answer = (request: Request) => Response | Promise<Response>;

/**
 * Every answer of `POST /auth/token` and, after a token, of `GET /auth/me` (the API's `auth/errors.py` and the
 * contract), with the outcome, the message, whether the throttle forgives the attempt and whether the API session
 * the login opened is revoked. One row per
 * answer, unformatted, keeps the table readable.
 */
// prettier-ignore
test.each<[string, Answer, Answer | null, string, string, boolean, boolean]>([
  ["unauthorized_client", () => apiError(400, "unauthorized_client", "Client may not use this grant"), null, "unauthorized_client", "unavailable", true, false],
  ["invalid_scope", () => apiError(400, "invalid_scope", "Invalid requested scope"), null, "invalid_scope", "invalidCredentials", false, false],
  ["invalid_grant", () => apiError(400, "invalid_grant", "Invalid credentials or refresh token"), null, "invalid_grant", "invalidCredentials", false, false],
  ["unsupported_grant_type", () => apiError(400, "unsupported_grant_type", "Unsupported grant_type"), null, "api_error", "failed", false, false],
  ["invalid_client", () => json(401, { code: "invalid_client", detail: "Invalid client credentials" }, { "WWW-Authenticate": "Bearer" }), null, "invalid_client", "unavailable", true, false],
  ["invalid_request", () => apiError(422, "invalid_request", "A required parameter is missing"), null, "invalid_request", "invalidCredentials", false, false],
  ["internal_error", () => apiError(500, "internal_error", "Internal server error"), null, "api_error", "failed", false, false],
  ["an error without the envelope", () => new Response("Bad Gateway", { status: 502 }), null, "unavailable", "failed", true, false],
  ["no answer", networkDown, null, "unavailable", "failed", true, false],
  ["no answer in time", noAnswerInTime, null, "timeout", "failed", false, false],
  ["a token off the contract", () => json(200, { token_type: "bearer" }), null, "unavailable", "failed", true, false],
  ["a token without a refresh token", () => json(200, { access_token: "at-test", token_type: "bearer", expires_in: 300, scope: "" }), null, "api_error", "failed", false, false],
  ["me: the admin", () => token.clone(), () => me({}), "signed_in", "", false, false],
  ["me: another role", () => token.clone(), () => me({ roles: ["tutor"] }), "not_admin", "invalidCredentials", false, true],
  ["me: the admin without billing:write", () => token.clone(), () => me({ scopes: ["billing:read", "crm:read"] }), "not_admin", "invalidCredentials", false, true],
  ["me: an application", () => token.clone(), () => me({ principal_type: "application", user_id: null }), "not_admin", "invalidCredentials", false, true],
  ["me: 401", () => token.clone(), () => apiError(401, "unauthorized", "Not authenticated"), "me_failed", "failed", false, true],
  ["me: internal_error", () => token.clone(), () => apiError(500, "internal_error", "Internal server error"), "me_failed", "failed", false, true],
  ["me: off the contract", () => token.clone(), () => me({ roles: undefined }), "me_failed", "failed", false, true],
  ["me: no answer", () => token.clone(), networkDown, "me_failed", "failed", false, true],
])(
  "token %s maps to one outcome",
  async (_answer, tokenAnswer, meAnswer, outcome, message, forgiven, revoked) => {
    // Every call's timeout, shortened from seconds: the other answers come at once.
    const timeout = AbortSignal.timeout.bind(AbortSignal);
    vi.spyOn(AbortSignal, "timeout").mockImplementation(() => timeout(200));
    const api = createKnotumApiClient({
      baseUrl: "http://api.test",
      fetch: async (request) => {
        const path = new URL(request.url).pathname;
        if (path === "/api/v1/auth/token") return tokenAnswer(request);
        if (path === "/api/v1/auth/me" && meAnswer) return meAnswer(request);
        throw new Error(`unexpected call: ${path}`);
      },
    });
    const result = await authenticate(
      api,
      { clientId: "portal-test", clientSecret: "test-secret" },
      { username: "admin@example.test", password: "test-password" },
    );

    expect(result.outcome).toBe(outcome);
    if (result.outcome === "signed_in") {
      expect(result.grant).toMatchObject({
        userId: adminAccount.me.user_id,
        refreshToken: "rt-test",
        refreshExpiresIn: 28_800,
      });
    } else {
      expect(LOGIN_FAILURES[result.outcome]).toEqual({ message, forgive: forgiven });
      expect(result.revoke).toBe(revoked ? "rt-test" : undefined);
    }
  },
);

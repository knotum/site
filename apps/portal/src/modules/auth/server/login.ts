import "server-only";

import * as z from "zod/mini";

import {
  KnotumApiError,
  requestToken,
  type ClientCredentials,
  type KnotumApiClient,
  type TokenFailure,
} from "@knotum/api-client";
import type { LoginMessage } from "@/content/login";

/** Goal 1 opens a session only for this role with these scopes (docs/specs/admin-app.md, Session, Login). */
const ADMIN_ROLE = "admin";
const ADMIN_SCOPES = ["billing:read", "billing:write", "crm:read"];

/** Why a login opened no session; each is its own `[auth]` outcome. */
export type LoginFailure =
  | "invalid_grant"
  | "invalid_scope"
  | "invalid_request"
  | "not_admin"
  | "invalid_client"
  | "unauthorized_client"
  /** No token answer the password could have been checked by: unreachable, or an answer off the contract. */
  | "unavailable"
  /** No answer in time: the API had the request and may have checked the password. */
  | "timeout"
  /** The token endpoint answered an error the login does not expect, or a token without a session. */
  | "api_error"
  /** `/auth/me` gave no usable answer after the token. */
  | "me_failed";

/**
 * What a visitor sees for each failure, and whether the throttle forgives the attempt. A login without the admin
 * role looks like a wrong password; only a client the API refuses, checked before the password, says "not
 * available". An attempt is forgiven only when the password was never checked: the API unreachable or off the
 * contract, `invalid_client`, `unauthorized_client` (docs/specs/admin-app.md, Session, Throttle); a timeout
 * counts.
 */
export const LOGIN_FAILURES: Record<
  LoginFailure,
  { message: LoginMessage; forgive: boolean }
> = {
  invalid_grant: { message: "invalidCredentials", forgive: false },
  invalid_scope: { message: "invalidCredentials", forgive: false },
  invalid_request: { message: "invalidCredentials", forgive: false },
  not_admin: { message: "invalidCredentials", forgive: false },
  invalid_client: { message: "unavailable", forgive: true },
  unauthorized_client: { message: "unavailable", forgive: true },
  unavailable: { message: "failed", forgive: true },
  timeout: { message: "failed", forgive: false },
  api_error: { message: "failed", forgive: false },
  me_failed: { message: "failed", forgive: false },
};

/** The tokens and the person of a login that passed the gate; the tokens never leave `modules/auth/server`. */
export interface SessionGrant {
  userId: string;
  partyId: string | null;
  roles: string[];
  accessToken: string;
  accessExpiresIn: number;
  refreshToken: string;
  refreshExpiresIn: number;
}

export type LoginResult =
  | { outcome: "signed_in"; grant: SessionGrant }
  | {
      outcome: LoginFailure;
      /** The refresh token of a session the API opened but the portal refuses: revoke it. */
      revoke?: string;
      /** For the log line: ids, status and code only. */
      context: Record<string, unknown>;
    };

const Me = z.object({
  principal_type: z.string(),
  user_id: z.nullable(z.string()),
  party_id: z.nullable(z.string()),
  roles: z.array(z.string()),
  scopes: z.array(z.string()),
});
export type Me = z.infer<typeof Me>;

/** Whether `/auth/me` describes the admin of goal 1: a person with the role and every scope it needs. */
export function isAdmin(me: Me): boolean {
  return (
    me.principal_type === "user" &&
    me.roles.includes(ADMIN_ROLE) &&
    ADMIN_SCOPES.every((scope) => me.scopes.includes(scope))
  );
}

function tokenFailure(failure: TokenFailure): {
  outcome: LoginFailure;
  context: Record<string, unknown>;
} {
  if (failure.cause !== "http") {
    // A timeout (or the caller's abort) came after sending: unlike no answer at all, it may follow the
    // password check, so it counts against the throttle.
    const sent = failure.cause === "timeout" || failure.cause === "aborted";
    return {
      outcome: sent ? "timeout" : "unavailable",
      context: { cause: failure.cause },
    };
  }
  const context = { status: failure.status, code: failure.code };
  switch (failure.code) {
    case "invalid_grant":
    case "invalid_scope":
    case "invalid_client":
    case "unauthorized_client":
    case "invalid_request":
      return { outcome: failure.code, context };
    case "validation_error":
      return { outcome: "invalid_request", context };
    default:
      return { outcome: "api_error", context };
  }
}

/** `GET /api/v1/auth/me` with an access token; the body parsed against the contract, or why not. */
export async function readMe(
  api: KnotumApiClient,
  accessToken: string,
): Promise<
  { ok: true; me: Me } | { ok: false; context: Record<string, unknown> }
> {
  try {
    const { data, response } = await api.GET("/api/v1/auth/me", {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!response.ok)
      return { ok: false, context: { status: response.status } };
    const me = Me.safeParse(data);
    return me.success
      ? { ok: true, me: me.data }
      : { ok: false, context: { cause: "off_contract" } };
  } catch (error) {
    if (error instanceof KnotumApiError) {
      return { ok: false, context: { cause: error.reason } };
    }
    throw error;
  }
}

/**
 * The password login: the token with the admin's scopes, then `/auth/me`. Every answer of the token endpoint and
 * of `/auth/me` maps to one outcome; only the admin of goal 1 gets a grant.
 */
export async function authenticate(
  api: KnotumApiClient,
  client: ClientCredentials,
  credentials: { username: string; password: string },
): Promise<LoginResult> {
  const token = await requestToken(api, client, {
    grant_type: "password",
    ...credentials,
    scope: ADMIN_SCOPES.join(" "),
  });
  if (!token.ok) return tokenFailure(token.failure);

  const { access_token, expires_in, refresh_token, refresh_expires_in } =
    token.token;
  // A password login opens an API session; without its refresh token the portal could neither keep nor end it.
  if (!refresh_token || !refresh_expires_in) {
    return { outcome: "api_error", context: { cause: "no_refresh_token" } };
  }

  const me = await readMe(api, access_token);
  if (!me.ok) {
    return { outcome: "me_failed", revoke: refresh_token, context: me.context };
  }
  const userId = me.me.user_id;
  if (!isAdmin(me.me) || userId === null) {
    return {
      outcome: "not_admin",
      revoke: refresh_token,
      context: { userId: userId ?? undefined },
    };
  }
  return {
    outcome: "signed_in",
    grant: {
      userId,
      partyId: me.me.party_id,
      roles: me.me.roles,
      accessToken: access_token,
      accessExpiresIn: expires_in,
      refreshToken: refresh_token,
      refreshExpiresIn: refresh_expires_in,
    },
  };
}

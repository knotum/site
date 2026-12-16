import "server-only";

import {
  requestToken,
  type ClientCredentials,
  type KnotumApiClient,
} from "@knotum/api-client";

import { isAdmin, readMe } from "./login";

/** A session's access token is renewed once a minute or less is left (docs/specs/admin-app.md, Session). */
export const REFRESH_BEFORE_MS = 60_000;

export type RefreshResult =
  | {
      ok: true;
      accessToken: string;
      accessExpiresIn: number;
      refreshToken: string;
    }
  | {
      ok: false;
      /** `refused`: the API spent the refresh token; `failed`: no usable answer; `role_lost`: no longer the admin. */
      reason: "refused" | "failed" | "role_lost";
      /** The refresh token the session held last, to revoke. */
      revoke?: string;
      context: Record<string, unknown>;
    };

/**
 * Renews a session's tokens with its refresh token, then re-reads `/auth/me`. `invalid_grant` ends the session;
 * a timeout, a 5xx or any other failure, a lost role included, ends it and revokes the refresh token it held.
 */
export async function refreshTokens(
  api: KnotumApiClient,
  client: ClientCredentials,
  session: { refreshToken: string; userId: string },
): Promise<RefreshResult> {
  const token = await requestToken(api, client, {
    grant_type: "refresh_token",
    refresh_token: session.refreshToken,
  });
  if (!token.ok) {
    const { failure } = token;
    return failure.cause === "http" && failure.code === "invalid_grant"
      ? { ok: false, reason: "refused", context: { ...failure } }
      : {
          ok: false,
          reason: "failed",
          revoke: session.refreshToken,
          context: { ...failure },
        };
  }

  const { access_token, expires_in, refresh_token } = token.token;
  if (!refresh_token) {
    return {
      ok: false,
      reason: "failed",
      revoke: session.refreshToken,
      context: { cause: "no_refresh_token" },
    };
  }
  const me = await readMe(api, access_token);
  if (!me.ok) {
    return {
      ok: false,
      reason: "failed",
      revoke: refresh_token,
      context: me.context,
    };
  }
  if (!isAdmin(me.me) || me.me.user_id !== session.userId) {
    return {
      ok: false,
      reason: "role_lost",
      revoke: refresh_token,
      context: {},
    };
  }
  return {
    ok: true,
    accessToken: access_token,
    accessExpiresIn: expires_in,
    refreshToken: refresh_token,
  };
}

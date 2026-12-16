import "server-only";

import type { KnotumApiClient } from "./client.ts";
import {
  type ClientCredentials,
  requestToken,
  type TokenFailure,
} from "./token.ts";

/** A cached token is renewed once it has less than this left. */
const RENEW_BEFORE_MS = 60_000;

export type ServiceTokenResult =
  { ok: true; accessToken: string } | { ok: false; failure: TokenFailure };

/** Gets the application client's own token (`client_credentials`). */
export type ServiceTokens = (
  api: KnotumApiClient,
  client: ClientCredentials,
) => Promise<ServiceTokenResult>;

/**
 * A cache of `client_credentials` tokens, one per client id: a token is reused
 * until a minute before it expires, concurrent callers share one request, and
 * a failure is never cached; a failed renewal keeps the old token while it is
 * still valid. The id and secret come in as arguments on every call; the cache
 * keeps only the access token. The portal uses it for the logout's revoke,
 * which the client that opened the session must send.
 */
export function createServiceTokens(
  now: () => number = Date.now,
): ServiceTokens {
  type Cached = { accessToken: string; renewAt: number; expiresAt: number };
  const tokens = new Map<string, Cached | Promise<ServiceTokenResult>>();

  return async (api, client) => {
    const id = client.clientId;
    const cached = tokens.get(id);
    if (cached instanceof Promise) return cached;
    if (cached && now() < cached.renewAt) {
      return { ok: true, accessToken: cached.accessToken };
    }
    const fallBack = (): ServiceTokenResult | undefined => {
      if (cached && now() < cached.expiresAt) {
        tokens.set(id, cached);
        return { ok: true, accessToken: cached.accessToken };
      }
      tokens.delete(id);
      return undefined;
    };

    const pending = (async (): Promise<ServiceTokenResult> => {
      try {
        const result = await requestToken(api, client, {
          grant_type: "client_credentials",
        });
        if (!result.ok) return fallBack() ?? result;
        const { access_token, expires_in } = result.token;
        const expiresAt = now() + expires_in * 1000;
        tokens.set(id, {
          accessToken: access_token,
          renewAt: expiresAt - RENEW_BEFORE_MS,
          expiresAt,
        });
        return { ok: true, accessToken: access_token };
      } catch (error) {
        fallBack();
        throw error;
      }
    })();
    tokens.set(id, pending);
    return pending;
  };
}

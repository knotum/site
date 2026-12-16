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
 * a failure is never cached. The id and secret come in as arguments on every
 * call; the cache keeps only the access token. The portal uses it for the
 * logout's revoke, which the client that opened the session must send.
 */
export function createServiceTokens(
  now: () => number = Date.now,
): ServiceTokens {
  const tokens = new Map<
    string,
    { accessToken: string; renewAt: number } | Promise<ServiceTokenResult>
  >();

  return async (api, client) => {
    const cached = tokens.get(client.clientId);
    if (cached instanceof Promise) return cached;
    if (cached && now() < cached.renewAt) {
      return { ok: true, accessToken: cached.accessToken };
    }

    const pending = (async (): Promise<ServiceTokenResult> => {
      try {
        const result = await requestToken(api, client, {
          grant_type: "client_credentials",
        });
        if (!result.ok) {
          tokens.delete(client.clientId);
          return result;
        }
        const { access_token, expires_in } = result.token;
        tokens.set(client.clientId, {
          accessToken: access_token,
          renewAt: now() + expires_in * 1000 - RENEW_BEFORE_MS,
        });
        return { ok: true, accessToken: access_token };
      } catch (error) {
        tokens.delete(client.clientId);
        throw error;
      }
    })();
    tokens.set(client.clientId, pending);
    return pending;
  };
}

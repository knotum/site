import "server-only";

import { randomBytes } from "node:crypto";

import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { after } from "next/server";
import * as React from "react";

import {
  createKnotumApiClient,
  KnotumApiError,
  RequestNotSent,
  type KnotumApiClient,
} from "@knotum/api-client";
import { createServiceTokens } from "@knotum/api-client/service-token";
import { isProduction, serverEnv } from "@/lib/env";
import { routes } from "@/lib/routes";

import { logAuth } from "./log";
import type { SessionGrant } from "./login";
import {
  REFRESH_BEFORE_MS,
  refreshTokens,
  type RefreshResult,
} from "./refresh";
import {
  sessionStore,
  touchSession,
  type StoredSession,
} from "./session-store";

/** What a page, route handler or action learns about the person: no token, no session id. */
export type Session = Readonly<{
  userId: string;
  partyId: string | null;
  roles: readonly string[];
}>;

type CookieJar = Awaited<ReturnType<typeof cookies>>;

/** Cookies ignore ports, and the website shares `localhost` in development (docs/specs/admin-app.md, Session). */
export function sessionCookieName(): string {
  return isProduction() ? "__Host-knotum-portal" : "knotum-portal";
}

/** A session id: 32 random bytes, base64url. Anything else is no session, before the store is asked. */
export function looksLikeSessionId(value: string | undefined): boolean {
  return value !== undefined && /^[\w-]{43}$/.test(value);
}

/** The session cookie's attributes; a `__Host-` cookie is only replaced or deleted with the same ones. */
function cookieAttributes(maxAge: number) {
  return {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: isProduction(),
    maxAge,
  } as const;
}

/** Whether `/login` can log anyone in: without the client secret the portal is not configured. */
export function loginAvailable(): boolean {
  return serverEnv().knotumApi !== undefined;
}

/** A client of the configured API without a person's token. */
export function apiClient(baseUrl: string): KnotumApiClient {
  return createKnotumApiClient({ baseUrl });
}

type Taint = (message: string, lifetime: object, value: string) => void;

/**
 * React's taint API (`experimental.taint`) as a second guard: a tainted token cannot be passed to the client.
 * Only the server build's React has it; the plain React of the tests does not.
 */
const taintUniqueValue = (
  React as unknown as { experimental_taintUniqueValue?: Taint }
).experimental_taintUniqueValue;

function taintTokens(session: StoredSession): void {
  for (const token of [session.accessToken, session.refreshToken]) {
    taintUniqueValue?.(
      "A knotum API token never leaves the server.",
      session,
      token,
    );
  }
}

/** Stores a login's grant as a new session and sets its cookie; the id is new at every login. */
export function openSession(
  jar: CookieJar,
  grant: SessionGrant,
  clientId: string,
  now = Date.now(),
): void {
  const id = randomBytes(32).toString("base64url");
  const session: StoredSession = {
    clientId,
    userId: grant.userId,
    partyId: grant.partyId,
    roles: Object.freeze([...grant.roles]),
    accessToken: grant.accessToken,
    accessExpiresAt: now + grant.accessExpiresIn * 1000,
    refreshToken: grant.refreshToken,
    endsAt: now + grant.refreshExpiresIn * 1000,
    lastSeenAt: now,
  };
  taintTokens(session);
  sessionStore().set(id, session);
  jar.set(sessionCookieName(), id, cookieAttributes(grant.refreshExpiresIn));
}

const serviceTokens = createServiceTokens();

/**
 * `POST /api/v1/auth/revoke` for a refresh token, with a `client_credentials` token of the client that opened
 * the session: the API ends only its own client's sessions and answers `204` either way. A failure is logged.
 */
export async function revoke(
  refreshToken: string,
  clientId: string,
): Promise<void> {
  const config = serverEnv().knotumApi;
  if (config?.clientId !== clientId) {
    logAuth("revoke_failed", { cause: "client_changed" });
    return;
  }
  const api = apiClient(config.url);
  const token = await serviceTokens(api, config);
  if (!token.ok) {
    logAuth("revoke_failed", { step: "service_token", ...token.failure });
    return;
  }
  try {
    const { response } = await api.POST("/api/v1/auth/revoke", {
      body: { refresh_token: refreshToken },
      headers: { Authorization: `Bearer ${token.accessToken}` },
    });
    if (!response.ok) logAuth("revoke_failed", { status: response.status });
  } catch (error) {
    if (!(error instanceof KnotumApiError)) throw error;
    logAuth("revoke_failed", { cause: error.reason });
  }
}

/**
 * Ends the session the request's cookie names, if any: deletes it from the store and its cookie, and revokes it
 * after the response. Returns the ended session.
 */
export function endSession(jar: CookieJar): StoredSession | undefined {
  const id = jar.get(sessionCookieName())?.value;
  if (id === undefined) return undefined;
  jar.set(sessionCookieName(), "", cookieAttributes(0));
  const session = sessionStore().delete(id);
  if (session) after(() => revoke(session.refreshToken, session.clientId));
  return session;
}

/** The session id behind each `Session` handed out, for `apiFor`. */
const sessionIds = new WeakMap<Session, string>();

/**
 * Renews the session's tokens, once for all concurrent requests of the session. A refresh that fails ends the
 * session; one that failed after the API answered revokes the refresh token the session held.
 */
function renew(id: string, stored: StoredSession): Promise<boolean> {
  stored.refreshing ??= (async () => {
    const config = serverEnv().knotumApi;
    // Only the client that opened the session may renew it; a changed configuration ends it.
    const result: RefreshResult =
      config?.clientId === stored.clientId
        ? await refreshTokens(apiClient(config.url), config, stored)
        : { ok: false, reason: "failed", context: { cause: "client_changed" } };
    if (result.ok) {
      // A logout while the refresh was under way: the rotated token belongs to no session any more.
      if (sessionStore().get(id) !== stored) {
        const { refreshToken } = result;
        after(() => revoke(refreshToken, stored.clientId));
        return false;
      }
      stored.accessToken = result.accessToken;
      stored.accessExpiresAt = Date.now() + result.accessExpiresIn * 1000;
      stored.refreshToken = result.refreshToken;
      taintTokens(stored);
      return true;
    }
    sessionStore().delete(id);
    const { revoke: refreshToken } = result;
    if (refreshToken) after(() => revoke(refreshToken, stored.clientId));
    logAuth("session_ended", {
      userId: stored.userId,
      reason: result.reason,
      ...result.context,
    });
    return false;
  })().finally(() => {
    stored.refreshing = undefined;
  });
  return stored.refreshing;
}

/**
 * The session of the request, or a redirect to `/login`. Every page, route handler and server action calls it
 * itself (docs/specs/admin-app.md, Rules of the arc): `proxy.ts` only redirects early. It enforces the lifetime
 * (24 hours idle, never past the API session) and renews the access token when a minute or less is left.
 * With `role`, a session without that role is answered with a 404, as the area does not exist for it.
 */
export async function requireSession({
  role,
}: { role?: string } = {}): Promise<Session> {
  const id = (await cookies()).get(sessionCookieName())?.value;
  const stored = id === undefined ? undefined : sessionStore().get(id);
  if (id === undefined || stored === undefined) redirect(routes.login);

  const now = Date.now();
  if (!touchSession(stored, now)) {
    sessionStore().delete(id);
    logAuth("session_expired", { userId: stored.userId });
    redirect(routes.login);
  }
  if (
    stored.accessExpiresAt - now <= REFRESH_BEFORE_MS &&
    !(await renew(id, stored))
  ) {
    redirect(routes.login);
  }

  if (role !== undefined && !stored.roles.includes(role)) notFound();

  const session: Session = Object.freeze({
    userId: stored.userId,
    partyId: stored.partyId,
    roles: stored.roles,
  });
  sessionIds.set(session, id);
  return session;
}

/** What `redirect()` throws, to hand on instead of throwing it here. */
function redirectToLogin(): unknown {
  try {
    redirect(routes.login);
  } catch (error) {
    return error;
  }
}

/**
 * The API client of a session: each call carries the session's current access token. A session that ended since
 * `requireSession()` (a logout in another tab, a failed refresh) sends nothing more: the call throws the redirect
 * to `/login`, as `requireSession()` does. Whoever catches a call's errors lets it through.
 */
export function apiFor(session: Session): KnotumApiClient {
  const id = sessionIds.get(session);
  const config = serverEnv().knotumApi;
  if (id === undefined || config === undefined) {
    throw new TypeError("apiFor() takes a session from requireSession().");
  }
  return createKnotumApiClient({
    baseUrl: config.url,
    fetch: (request) => {
      const stored = sessionStore().get(id);
      if (stored === undefined) {
        return Promise.reject(new RequestNotSent(redirectToLogin()));
      }
      request.headers.set("Authorization", `Bearer ${stored.accessToken}`);
      return fetch(request);
    },
  });
}

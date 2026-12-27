import "server-only";

import { createSweeper } from "@knotum/server/sweeper";

/** A session as the server keeps it: the tokens stay here, the browser holds only the session's id. */
export interface StoredSession {
  /** The API client that opened the session: only it may refresh or revoke it. */
  readonly clientId: string;
  readonly userId: string;
  readonly partyId: string | null;
  readonly roles: readonly string[];
  accessToken: string;
  /** Epoch ms. */
  accessExpiresAt: number;
  refreshToken: string;
  /** Epoch ms: the login's `refresh_expires_in`, never extended. */
  readonly endsAt: number;
  /** Epoch ms of the last request that used the session. */
  lastSeenAt: number;
  /** The refresh in flight: concurrent requests of the session share it. */
  refreshing?: Promise<boolean>;
}

/** 24 hours without a request end a session (Q2). */
const IDLE_LIMIT_MS = 24 * 60 * 60_000;

/**
 * Whether a session's lifetime is over: 24 hours without a request, or the API session's end, which a session
 * never outlives (docs/specs/admin-app.md, Session, Lifetime).
 */
export function sessionEnded(session: StoredSession, now: number): boolean {
  return now - session.lastSeenAt >= IDLE_LIMIT_MS || now >= session.endsAt;
}

/** A request uses the session at `now`: false if its lifetime is over, else the request is its last use. */
export function touchSession(session: StoredSession, now: number): boolean {
  if (sessionEnded(session, now)) return false;
  session.lastSeenAt = now;
  return true;
}

/** Where sessions live (docs/specs/admin-app.md, Session, Store); v1 keeps them in process memory. */
export interface SessionStore {
  get(id: string): StoredSession | undefined;
  set(id: string, session: StoredSession): void;
  /** Removes the session and returns it, if it was there. */
  delete(id: string): StoredSession | undefined;
}

function memorySessionStore(): SessionStore {
  const sessions = new Map<string, StoredSession>();
  // A session whose cookie never comes back is dropped once its lifetime is over.
  const sweeper = createSweeper({
    sweep: () => {
      const now = Date.now();
      for (const [id, session] of sessions) {
        if (sessionEnded(session, now)) sessions.delete(id);
      }
    },
    isEmpty: () => sessions.size === 0,
  });
  return {
    get: (id) => sessions.get(id),
    set(id, session) {
      sessions.set(id, session);
      sweeper.ensureRunning();
    },
    delete(id) {
      const session = sessions.get(id);
      sessions.delete(id);
      return session;
    },
  };
}

/** Next bundles server code more than once (actions, pages, the proxy): one store per process, on `globalThis`. */
const STORE = Symbol.for("knotum.portal.sessions");

/** The process's session store. One replica: a restart ends every session (Q2). */
export function sessionStore(): SessionStore {
  const holder = globalThis as typeof globalThis & {
    [STORE]?: SessionStore;
  };
  holder[STORE] ??= memorySessionStore();
  return holder[STORE];
}

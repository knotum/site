import "server-only";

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
  return {
    get: (id) => sessions.get(id),
    set: (id, session) => void sessions.set(id, session),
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

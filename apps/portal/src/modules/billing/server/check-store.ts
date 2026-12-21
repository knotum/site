import "server-only";

import { randomBytes } from "node:crypto";

/**
 * What a preview showed, kept on the server for its create (docs/specs/admin-app.md, AD-14 and AD-15): the lessons
 * as the preview listed them and its fingerprint never pass through the browser, which holds only the check's id,
 * so it cannot swap them. A check is taken once: a second create of the same preview finds none and sends nothing.
 */
export type StoredCheck = Readonly<{
  /** The person whose preview it was: another session's check is none. */
  userId: string;
  /** The preview's `lesson_ids`, by start: what the create sends. */
  lessonIds: readonly string[];
  /** The preview's fingerprint; null while it reported a blocker, so no create. */
  fingerprint: string | null;
  /** The lessons of its `payer_changed` warning, for "Neu ermitteln". */
  payerChanged: readonly string[];
}>;

/** A check older than this is gone: the preview it showed may say something else now. */
const LIFETIME_MS = 30 * 60_000;

/** The most checks the store holds; a new one drops the oldest. A `Map` keeps them in the order they were kept. */
const MAX_CHECKS = 200;

type Entry = StoredCheck & { storedAt: number };

/** Next bundles server code more than once (actions, pages): one store per process, on `globalThis`, like the sessions. */
const STORE = Symbol.for("knotum.portal.invoice-checks");

function checks(): Map<string, Entry> {
  const holder = globalThis as typeof globalThis & {
    [STORE]?: Map<string, Entry>;
  };
  holder[STORE] ??= new Map();
  return holder[STORE];
}

/**
 * Keeps a preview's check and returns its id: 32 random bytes, base64url. Expired checks go on the way, and the
 * oldest while the store is full.
 */
export function keepCheck(check: StoredCheck, now = Date.now()): string {
  const store = checks();
  for (const [id, entry] of store) {
    if (now - entry.storedAt >= LIFETIME_MS) store.delete(id);
  }
  for (const id of store.keys()) {
    if (store.size < MAX_CHECKS) break;
    store.delete(id);
  }
  const id = randomBytes(32).toString("base64url");
  store.set(id, { ...check, storedAt: now });
  return id;
}

/**
 * Takes the check `id` of this person out of the store: undefined when there is none, it is another person's, or
 * it is too old. Taken once, it is gone.
 */
export function takeCheck(
  id: unknown,
  userId: string,
  now = Date.now(),
): StoredCheck | undefined {
  if (typeof id !== "string") return undefined;
  const store = checks();
  const entry = store.get(id);
  if (entry === undefined || entry.userId !== userId) return undefined;
  store.delete(id);
  if (now - entry.storedAt >= LIFETIME_MS) return undefined;
  return {
    userId: entry.userId,
    lessonIds: entry.lessonIds,
    fingerprint: entry.fingerprint,
    payerChanged: entry.payerChanged,
  };
}

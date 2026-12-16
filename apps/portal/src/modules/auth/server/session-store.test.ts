import { expect, test } from "vitest";

import { sessionEnded, type StoredSession } from "./session-store";

const HOUR = 60 * 60_000;
const session = (lastSeenAt: number): StoredSession => ({
  clientId: "portal-test",
  userId: "00000000-0000-4000-8000-000000000001",
  partyId: null,
  roles: ["admin"],
  accessToken: "at-test",
  accessExpiresAt: 0,
  refreshToken: "rt-test",
  endsAt: 30 * HOUR,
  lastSeenAt,
});

test.each([
  ["just used", false, 0, 1_000],
  ["idle for a minute under 24 hours", false, 0, 24 * HOUR - 60_000],
  ["idle for 24 hours", true, 0, 24 * HOUR],
  ["used an hour ago, at the API session's end", true, 29 * HOUR, 30 * HOUR],
])("a session %s has ended: %s", (_case, ended, lastSeenAt, now) => {
  expect(sessionEnded(session(lastSeenAt), now)).toBe(ended);
});

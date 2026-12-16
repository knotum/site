import "server-only";

import { clientIdFromHeaders } from "@knotum/server/client-id";
import { createRateLimiter } from "@knotum/server/rate-limit";

/** Login attempts per client key: 5 a minute and 20 an hour (docs/specs/admin-app.md, Session, Throttle). */
const limiter = createRateLimiter({
  windows: [
    { max: 5, windowMs: 60_000 },
    { max: 20, windowMs: 60 * 60_000 },
  ],
  maxClients: 10_000,
});

/**
 * Counts a login attempt at its start. `forgive()` takes it back, for an attempt whose password the API never
 * checked. The client key is trustworthy only behind Cloudflare's authenticated origin pulls (G1).
 */
export function countLoginAttempt(headers: Headers): {
  ok: boolean;
  forgive: () => void;
} {
  const client = clientIdFromHeaders(headers);
  const at = Date.now();
  return {
    ok: limiter.check(client, at).ok,
    forgive: () => limiter.forgive(client, at),
  };
}

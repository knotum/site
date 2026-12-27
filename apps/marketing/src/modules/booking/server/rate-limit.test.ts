import assert from "node:assert/strict";
import { beforeEach, test, vi } from "vitest";

import { createRateLimiter } from "@knotum/server/rate-limit";
import { SWEEP_INTERVAL_MS } from "@knotum/server/sweeper";

import { ANTI_SPAM } from "../model/config";

const { short, daily } = ANTI_SPAM.rateLimit;
const MINUTE = 60_000;

// The booking action's limiter lives at module scope: every test imports a fresh copy of the module.
beforeEach(() => {
  vi.resetModules();
});
const freshCheckRateLimit = async () =>
  (await import("./rate-limit")).checkRateLimit;

test("an address may try four times in ten minutes, then waits for the oldest attempt to age out", async () => {
  const checkRateLimit = await freshCheckRateLimit();
  const ip = "192.0.2.10";
  for (let attempt = 0; attempt < short.max; attempt += 1) {
    assert.deepEqual(checkRateLimit(ip, attempt * MINUTE), { ok: true });
  }
  assert.deepEqual(checkRateLimit(ip, 5 * MINUTE), {
    ok: false,
    retryAfterMs: short.windowMs - 5 * MINUTE,
  });
  assert.deepEqual(checkRateLimit(ip, short.windowMs), { ok: true });
});

test("an address may try fifteen times a day", async () => {
  const checkRateLimit = await freshCheckRateLimit();
  const ip = "192.0.2.11";
  // Spread out, so the ten-minute window never counts more than one.
  const at = (attempt: number) => attempt * short.windowMs;
  for (let attempt = 0; attempt < daily.max; attempt += 1) {
    assert.deepEqual(checkRateLimit(ip, at(attempt)), { ok: true });
  }
  const refused = checkRateLimit(ip, at(daily.max));
  assert.equal(refused.ok, false);
  assert.deepEqual(checkRateLimit(ip, daily.windowMs), { ok: true });
});

test("a refused attempt does not count against the address", async () => {
  const checkRateLimit = await freshCheckRateLimit();
  const ip = "192.0.2.12";
  for (let attempt = 0; attempt < short.max; attempt += 1) {
    checkRateLimit(ip, 0);
  }
  for (let retry = 1; retry <= 20; retry += 1) {
    assert.equal(checkRateLimit(ip, retry * 1_000).ok, false);
  }
  assert.deepEqual(checkRateLimit(ip, short.windowMs), { ok: true });
});

test("an address is forgotten after the longest window without another request", () => {
  vi.useFakeTimers();
  try {
    const limiter = createRateLimiter({
      windows: [short, daily],
      maxClients: ANTI_SPAM.rateLimit.maxClients,
    });
    limiter.check("192.0.2.20");
    // The last attempt falls between two sweeps, the worst case for the bound.
    vi.advanceTimersByTime(SWEEP_INTERVAL_MS / 2);
    limiter.check("192.0.2.20");
    assert.equal(limiter.trackedClients(), 1);

    // Still tracked until the sweep that looks one interval ahead.
    vi.advanceTimersByTime(daily.windowMs - 2 * SWEEP_INTERVAL_MS);
    assert.equal(limiter.trackedClients(), 1);

    // No further check(): only the sweep can forget it, at most 24 h after the attempt.
    vi.advanceTimersByTime(2 * SWEEP_INTERVAL_MS);
    assert.equal(limiter.trackedClients(), 0);
  } finally {
    vi.useRealTimers();
  }
});

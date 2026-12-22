import { redirect } from "next/navigation";
import { expect, test } from "vitest";

import { createKnotumApiClient, RequestNotSent } from "@knotum/api-client";

import { formatBerlinMoment } from "./format";
import { lastCalendarSync } from "./sync-status";

const calendarImport = (succeeded_at: string | null) => ({
  source: "calendar_import",
  succeeded_at,
  attempted_at: succeeded_at,
  failure: null,
  counts: null,
});
const invoiceRefresh = {
  source: "invoice_refresh",
  succeeded_at: null,
  attempted_at: null,
  failure: null,
  counts: null,
};
const body = (succeeded_at: string | null) => ({
  calendar_import: calendarImport(succeeded_at),
  invoice_refresh: invoiceRefresh,
});

const answer = (response: () => Response | Promise<Response>) =>
  lastCalendarSync(
    createKnotumApiClient({
      baseUrl: "http://api.test",
      fetch: async () => response(),
    }),
  );
const json = (status: number, payload: unknown) =>
  new Response(JSON.stringify(payload), {
    status,
    headers: { "Content-Type": "application/json" },
  });

const IMPORTED = "2026-12-08T14:04:00Z";

// One row per answer: the instant of the last import, or nothing; a failed read never throws.
test.each([
  ["an import", () => json(200, body(IMPORTED)), IMPORTED],
  [
    "a failed attempt since",
    () =>
      json(200, {
        ...body(IMPORTED),
        calendar_import: {
          ...calendarImport(IMPORTED),
          failure: "calendar_unavailable",
        },
      }),
    IMPORTED,
  ],
  ["a source that never ran", () => json(200, body(null)), undefined],
  ["a time that is no timestamp", () => json(200, body("42")), undefined],
  [
    "a time without its offset",
    () => json(200, body("2026-12-08T14:04:00")),
    undefined,
  ],
  [
    "an answer off the contract",
    () => json(200, { calendar_import: {} }),
    undefined,
  ],
  [
    "a refusal",
    () => json(403, { code: "forbidden", detail: "Missing required scope" }),
    undefined,
  ],
  [
    "a server error",
    () => json(500, { code: "internal_error", detail: "x" }),
    undefined,
  ],
  [
    "an unreachable API",
    () => Promise.reject(new TypeError("fetch failed")),
    undefined,
  ],
])("the footer's sync time for %s", async (_name, response, expected) => {
  expect(await answer(response)).toBe(expected);
});

// Read on 8 December in Berlin; the last two are 7 December in UTC, so Berlin's day decides.
test.each([
  ["a winter time", "2026-12-08T14:04:00Z", "15:04"],
  ["a summer time", "2026-07-08T14:04:00+00:00", "08.07., 16:04"],
  ["the first minutes of today", "2026-12-07T23:05:00Z", "00:05"],
  ["yesterday", "2026-12-07T22:55:00Z", "07.12., 23:55"],
])("the footer shows %s in Berlin", (_name, succeededAt, expected) => {
  expect(formatBerlinMoment(succeededAt, "2026-12-08")).toBe(expected);
});

test("a session that ends before the read goes on to the login", async () => {
  const ended = async () => {
    try {
      return redirect("/login");
    } catch (error) {
      throw new RequestNotSent(error);
    }
  };
  await expect(answer(ended)).rejects.toThrow("NEXT_REDIRECT");
});

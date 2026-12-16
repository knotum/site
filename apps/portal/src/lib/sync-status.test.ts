import { expect, test } from "vitest";

import { createKnotumApiClient } from "@knotum/api-client";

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

// One row per answer: the footer shows the time in Berlin, or nothing, and the read never throws.
test.each([
  ["a winter time", json(200, body("2026-12-08T14:04:00Z")), "15:04"],
  ["a summer time", json(200, body("2026-07-08T14:04:00+00:00")), "16:04"],
  ["a source that never ran", json(200, body(null)), undefined],
  ["a time that is no timestamp", json(200, body("gestern")), undefined],
  ["an answer off the contract", json(200, { calendar_import: {} }), undefined],
  [
    "a refusal",
    json(403, { code: "forbidden", detail: "Missing required scope" }),
    undefined,
  ],
  [
    "a server error",
    json(500, { code: "internal_error", detail: "x" }),
    undefined,
  ],
])("the footer's sync time for %s", async (_name, response, expected) => {
  expect(await answer(() => response)).toBe(expected);
});

test("the footer's sync time is nothing when the API is unreachable", async () => {
  expect(
    await answer(() => Promise.reject(new TypeError("fetch failed"))),
  ).toBeUndefined();
});

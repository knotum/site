import { expect, test, vi } from "vitest";

import { createKnotumApiClient } from "@knotum/api-client";
import { invoiceCases } from "@knotum/api-client/stub/fixtures";

import { addressOf } from "../model/address";
import { UNKNOWN_CODE } from "../model/invoices";
import {
  readInvoices,
  readInvoiceSummary,
  readOverdueInvoices,
} from "./invoices";

type Invoice = (typeof invoiceCases)[keyof typeof invoiceCases];

/** The requests the API received, as path and query. */
const asked: string[] = [];

const json = (body: unknown) =>
  new Response(JSON.stringify(body), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });

/** The summary the API sends: its counts and its open sum are its own, not the cases' added up. */
const summary = {
  counts: {
    all: 316,
    draft: 2,
    open: 6,
    overdue: 2,
    paid: 301,
    cancelled: 2,
    attention: 6,
  },
  open_cents: 79500,
  refresh_succeeded_at: "2026-12-08T08:00:00+00:00",
  sending_enabled: false,
};

/** An API whose list holds `total` invoices: any page before the end answers `items`, a page past it none. */
const apiWith = (items: readonly Invoice[], total = items.length) =>
  createKnotumApiClient({
    baseUrl: "http://api.test",
    fetch: async (request) => {
      const url = new URL(request.url);
      asked.push(decodeURIComponent(url.pathname + url.search));
      if (url.pathname.endsWith("/summary")) return json(summary);
      const offset = Number(url.searchParams.get("offset"));
      const limit = Number(url.searchParams.get("limit"));
      return json({
        items: offset < total ? items : [],
        total,
        limit,
        offset,
      });
    },
  });

const LIST = "/api/v1/billing/invoices";

// Each tab reads its view, a search its `q`, each page 50 invoices from its offset (I1); the box the first overdue.
test.each([
  ["“Alle”", { status: undefined }, "view=all&limit=50&offset=0"],
  [
    "“Offen”, page 2",
    { status: "offen", seite: "2" },
    "view=open&limit=50&offset=50",
  ],
  ["“Storniert”", { status: "storniert" }, "view=cancelled&limit=50&offset=0"],
  ["a search", { q: " Becker " }, "view=all&q=Becker&limit=50&offset=0"],
  ["a search of one character", { q: "B" }, "view=all&limit=50&offset=0"],
  [
    "a search of 200 characters ending in an emoji",
    { q: `${"a".repeat(199)}😀` },
    `view=all&q=${"a".repeat(199)}😀&limit=50&offset=0`,
  ],
  ["an unknown tab", { status: "attention" }, "view=all&limit=50&offset=0"],
  ["a page that is no page", { seite: "-1" }, "view=all&limit=50&offset=0"],
  [
    "a page beyond the API's largest offset",
    { seite: "99999999999" },
    "view=all&limit=50&offset=2147483600",
  ],
  [
    "a page past 2^53",
    { seite: "99999999999999999999" },
    "view=all&limit=50&offset=2147483600",
  ],
])("%s reads its page of the API's list", async (_name, params, query) => {
  asked.length = 0;
  await readInvoices(apiWith([invoiceCases.open], 316), addressOf(params));
  expect(asked[0]).toBe(`${LIST}?${query}`);
});

test("A2's box reads the first three overdue invoices", async () => {
  asked.length = 0;
  await readOverdueInvoices(apiWith([invoiceCases.overdue]));
  expect(asked).toEqual([`${LIST}?view=overdue&limit=3&offset=0`]);
});

test("a page past the last one shows the last one", async () => {
  asked.length = 0;
  const page = await readInvoices(
    apiWith([invoiceCases.open], 316),
    addressOf({ status: "bezahlt", seite: "9" }),
  );
  expect(asked).toEqual([
    `${LIST}?view=paid&limit=50&offset=400`,
    `${LIST}?view=paid&limit=50&offset=300`,
  ]);
  expect(page).toMatchObject({ total: 316, page: 7 });
});

test("a row shows the API's state, amounts and counts as it sent them, and its marks only while there is something to do", async () => {
  const { overduePartlyPaid, topup, draft } = invoiceCases;
  const missing = { ...draft, sevdesk_missing: true };
  const page = await readInvoices(
    apiWith([
      overduePartlyPaid,
      topup,
      missing,
      {
        ...missing,
        drift: true,
        sevdesk_amount_differs: true,
        display_state: "discarded",
      },
    ]),
    addressOf({}),
  );
  expect(page.rows).toEqual([
    expect.objectContaining({
      state: "overdue",
      number: "RE-2008",
      date: "24.11.2026",
      due: "07.12.2026",
      lessonCount: 3,
      topupMinutes: null,
      totalCents: 9000,
      openCents: 6000,
    }),
    expect.objectContaining({
      kind: "topup",
      flags: ["sevdeskAmountDiffers"],
      topupMinutes: 600,
      totalCents: 40000,
      openCents: 38000,
    }),
    expect.objectContaining({
      state: "draft",
      flags: ["sevdeskMissing"],
      number: null,
      due: null,
      openCents: null,
    }),
    // Recorded as discarded, the API keeps the flags: its "attention" ignores them too.
    expect.objectContaining({ state: "discarded", flags: [] }),
  ]);
});

test("the header's, the tabs' and the box's numbers are the summary's, as the API sent them", async () => {
  expect(await readInvoiceSummary(apiWith([]))).toEqual({
    counts: {
      all: 316,
      draft: 2,
      open: 6,
      overdue: 2,
      paid: 301,
      cancelled: 2,
    },
    openCents: 79500,
    refreshedAt: "Di., 08.12., 09:00",
  });
});

test("a state or kind without a label shows the generic mark and is logged once", async () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  const ahead = {
    ...invoiceCases.open,
    display_state: "something_new",
    kind: "something_new",
  } as unknown as Invoice;
  const api = apiWith([ahead]);
  await readInvoices(api, addressOf({}));
  const page = await readInvoices(api, addressOf({}));

  expect(page.rows[0]).toMatchObject({
    state: UNKNOWN_CODE,
    kind: UNKNOWN_CODE,
  });
  expect(warn.mock.calls.map(([line]) => line)).toEqual([
    '[admin] unknown_code {"field":"kind","code":"something_new"}',
    '[admin] unknown_code {"field":"display_state","code":"something_new"}',
  ]);
});

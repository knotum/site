import { expect, test, vi } from "vitest";

import { createKnotumApiClient } from "@knotum/api-client";
import {
  invoiceCases,
  invoiceDetails,
  topupAccount,
  topupStatement,
} from "@knotum/api-client/stub/fixtures";

import { addressOf } from "../model/address";
import { UNKNOWN_CODE } from "../model/invoices";
import {
  readInvoiceDetail,
  readInvoices,
  readInvoiceSummary,
  readOverdueInvoices,
  readTopupUsage,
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

/** An API that answers each path it knows with its status and body, any other with a 404 `not_found`. */
const apiAnswering = (answers: Record<string, [number, unknown]>) =>
  createKnotumApiClient({
    baseUrl: "http://api.test",
    fetch: async (request) => {
      const { pathname } = new URL(request.url);
      asked.push(pathname);
      const [status, body] = answers[pathname] ?? [
        404,
        { code: "not_found", detail: "Not found" },
      ];
      return new Response(JSON.stringify(body), {
        status,
        headers: { "Content-Type": "application/json" },
      });
    },
  });

const detailOf = (invoice: Invoice) => invoiceDetails.get(invoice.id)!;
const detailPath = (invoice: Invoice) => `${LIST}/${invoice.id}`;

// The aside shows the API's number, amounts, positions and history as sent (I2): a draft no number, even one
// sevDesk gave it; sevDesk's link and the recordings only in a state that offers them (A3, Actions per state; I3).
test.each([
  [
    "a draft with sevDesk's provisional number",
    invoiceCases.draftWithDrift,
    {
      state: "draft",
      number: null,
      flags: ["drift"],
      totalCents: 3000,
      sevdeskTotalCents: 3500,
      paidCents: null,
      openCents: null,
      sevdeskId: "90003",
      recordings: ["refresh", "discard"],
    },
  ],
  [
    "an overdue invoice after a part payment",
    invoiceCases.overduePartlyPaid,
    {
      number: "RE-2008",
      due: "07.12.2026",
      totalCents: 9000,
      paidCents: 3000,
      openCents: 6000,
      history: [
        { event: "created", when: "24.11.2026, 18:00", paidCents: null },
        { event: "sent", when: "24.11.2026, 19:00", paidCents: null },
        { event: "partly_paid", when: null, paidCents: 3000 },
        { event: "overdue", when: "07.12.2026", paidCents: null },
      ],
      recordings: ["refresh", "markCancelled"],
    },
  ],
  [
    "an unknown invoice",
    invoiceCases.unknown,
    {
      state: "unknown",
      number: null,
      sevdeskId: null,
      paidCents: null,
      recordings: ["reconcile"],
    },
  ],
  [
    "a top-up",
    invoiceCases.topup,
    {
      kind: "topup",
      prepaidAccountId: invoiceCases.topup.prepaid_account_id,
      hoursTotal: "10",
      positions: [
        {
          description: "Vorkasse Ben Schulz Mathe",
          studentName: "Ben Schulz",
          subject: "Mathe",
          minutes: 600,
          amountCents: 40000,
          voided: false,
        },
      ],
      recordings: ["refresh", "markCancelled", "acceptSevdeskAmount"],
    },
  ],
])("the aside shows %s as the API sent it", async (_name, invoice, shown) => {
  const read = await readInvoiceDetail(
    apiAnswering({ [detailPath(invoice)]: [200, detailOf(invoice)] }),
    invoice.id,
  );
  expect(read).toEqual({ invoice: expect.objectContaining(shown) });
});

// An invoice the API does not know, or an id of another form, is the not-found state by its code (Error codes).
test.each([
  ["an id the API does not know", invoiceCases.open.id, 1],
  ["an id of another form", "RE-2001", 0],
])("%s shows the not-found state", async (_name, id, requests) => {
  asked.length = 0;
  const read = await readInvoiceDetail(
    apiAnswering({
      [`${LIST}/${invoiceCases.open.id}`]: [
        404,
        { code: "invoice_not_found", detail: "Invoice not found" },
      ],
    }),
    id,
  );
  expect(read).toEqual({ missing: "invoice_not_found" });
  expect(asked).toHaveLength(requests);
});

test("any other refusal of the detail is the aside's error state", async () => {
  await expect(
    readInvoiceDetail(
      apiAnswering({
        [detailPath(invoiceCases.open)]: [
          403,
          { code: "forbidden", detail: "Not enough permissions" },
        ],
      }),
      invoiceCases.open.id,
    ),
  ).rejects.toThrow("403 forbidden");
});

// A top-up's use is its section of the statement; the hours only while it is the account's current top-up (Q16), and
// a negative balance as the API's euros, never as hours, which the API leaves out.
test.each([
  [
    "the current top-up",
    topupStatement,
    topupAccount,
    { left: "7", total: "10", leftText: "7", totalText: "10" },
    null,
    2,
  ],
  [
    "the current top-up of an account in the red",
    topupStatement,
    { ...topupAccount, balance_cents: -3750, hours_left: null },
    null,
    -3750,
    2,
  ],
  [
    "an earlier top-up",
    {
      ...topupStatement,
      sections: [...topupStatement.sections, topupStatement.sections[0]!],
    },
    topupAccount,
    null,
    null,
    1,
  ],
])(
  "%s shows its lessons and hours as the API sent them",
  async (_name, statement, account, hours, deficit, requests) => {
    asked.length = 0;
    const accountPath = `/api/v1/billing/prepaid-accounts/${topupAccount.id}`;
    const usage = await readTopupUsage(
      apiAnswering({
        [`${accountPath}/statement`]: [200, statement],
        [accountPath]: [200, account],
      }),
      {
        id: invoiceCases.topup.id,
        prepaidAccountId: topupAccount.id,
        hoursTotal: "10",
        totalCents: 38000,
      },
    );
    // Not the invoice's sum: the credit the statement holds.
    expect(usage?.creditCents).toBe(40000);
    expect(usage?.hours).toEqual(hours);
    expect(usage?.deficitCents).toBe(deficit);
    expect(usage?.lessons.map((lesson) => lesson.amountCents)).toEqual([
      -4000, -4000, -4000,
    ]);
    expect(usage?.lessons[0]).toMatchObject({
      day: "Fr., 27.11.",
      studentName: "Ben Schulz",
      minutes: 60,
    });
    expect(asked).toHaveLength(requests);
  },
);

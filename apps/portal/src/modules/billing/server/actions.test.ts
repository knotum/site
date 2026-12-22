import { beforeEach, expect, test, vi } from "vitest";

import { createKnotumApiClient, RequestNotSent } from "@knotum/api-client";
import { payerBlocks } from "@knotum/api-client/stub/fixtures";
import { billing } from "@/content/billing";

const { calls, answers, refresh, requireSession } = vi.hoisted(() => ({
  /** Every request the API received: method, path and body. */
  calls: [] as { method: string; path: string; body: unknown }[],
  /** The API's answers, one per request, in order. */
  answers: [] as (() => Response | Promise<Response>)[],
  refresh: vi.fn(),
  requireSession: vi.fn(async () => ({
    userId: "admin",
    partyId: null,
    roles: ["admin"],
  })),
}));

vi.mock("next/cache", () => ({ refresh }));
vi.mock("@/modules/auth/server", () => ({
  requireSession,
  apiFor: () =>
    createKnotumApiClient({
      baseUrl: "http://api.test",
      fetch: async (request) => {
        const text = await request.text();
        calls.push({
          method: request.method,
          path: new URL(request.url).pathname,
          body: text === "" ? undefined : JSON.parse(text),
        });
        const next = answers.shift();
        if (!next) throw new Error("No answer left for this request.");
        return next();
      },
    }),
}));

import {
  createInvoice,
  createReadyInvoice,
  deferBlock,
  listReadyBlocks,
  previewInvoice,
  releaseBlock,
  resolveCheckPayers,
  settlePrepaid,
} from "./actions";

const copy = billing.check;
const id = (suffix: string) => `00000000-0000-4000-8000-000000000${suffix}`;
/** The Becker family's block: the API lists its lessons by start, whatever order they were asked in. */
const JONAS = id("711");
const LEA = id("712");
const OTHER = id("731");
const FINGERPRINT = "0f".repeat(32);

const json = (status: number, body: unknown) => () =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
const refusal = (status: number, code: string) =>
  json(status, { code, detail: "never shown" });
/** The session ended meanwhile: its client sends nothing and throws the login's redirect. */
const sessionEnded = () =>
  Promise.reject(new RequestNotSent(new Error("NEXT_REDIRECT")));
const unreachable = () => Promise.reject(new TypeError("fetch failed"));

const position = (lessonId: string, amountCents: number) => ({
  lesson_id: lessonId,
  student_id: id("201"),
  part_name: "Nachhilfe [%NEU%]",
  description: "01.12.2026, [%NEU%]",
  minutes: 60,
  quantity: "1",
  rate_cents_per_hour: 4000,
  rate_source: "default",
  amount_cents: amountCents,
});
/** The planned invoice: its positions come to 100,00 €, the API's total is 105,00 € on purpose. */
const planned = {
  invoice_date: "2026-12-08",
  delivery_from: "2026-12-01",
  delivery_until: "2026-12-02",
  header: "Rechnung Nr. [%DOKUMENTENNUMMER%]",
  head_text: "[%VOLLEANREDE%],<br>\nNachhilfe &amp; Termine:",
  foot_text:
    "Bitte <strong>bis zum [%ZAHLUNGSZIEL%]</strong> mit [%RECHNUNGSNUMMER%] überweisen.<br>\n[%KONTAKTPERSON%] [%NEU%]",
  tax_text: "Gemäß § 19 UStG [%NEU%].",
  time_to_pay_days: 14,
  positions: [position(JONAS, 4000), position(LEA, 6000)],
  total_cents: 10500,
};
const preview = (fields: Record<string, unknown> = {}) =>
  json(200, {
    lesson_ids: [JONAS, LEA],
    payer_id: id("602"),
    payer_name: "Katrin Becker",
    blockers: [],
    warnings: [{ code: "payer_changed", lesson_ids: [LEA] }],
    invoice: planned,
    fingerprint: FINGERPRINT,
    ...fields,
  });
const blocked = preview({
  blockers: [{ code: "no_sevdesk_contact", lesson_ids: [JONAS, LEA] }],
  warnings: [],
  invoice: null,
  fingerprint: null,
});
const invoice = (state: string, drift = false) =>
  json(201, {
    id: id("901"),
    state,
    drift,
    payer_id: id("602"),
    payer_name: "Katrin Becker",
    total_cents: 10500,
  });

const PREVIEW = { method: "POST", path: "/api/v1/billing/invoices/preview" };
const CREATE = { method: "POST", path: "/api/v1/billing/invoices" };

/** The `[admin]` lines the actions logged, every level. */
const logLines = () =>
  [console.info, console.warn, console.error].flatMap((log) =>
    vi.mocked(log).mock.calls.map(([line]) => String(line)),
  );

/** Each line names its operation and outcome, and its context holds ids, status and codes only. */
function expectIdOnlyLines(outcomes: string[]) {
  const lines = logLines();
  expect(lines.map((line) => /^\[admin\] (\w+ \w+) /.exec(line)?.[1])).toEqual(
    outcomes,
  );
  for (const line of lines) {
    const context = JSON.parse(line.replace(/^\[admin\] \w+ \w+ /, ""));
    expect(
      Object.keys(context as object).every((key) =>
        [
          "lessonIds",
          "lessonId",
          "invoiceId",
          "state",
          "drift",
          "status",
          "code",
          "blockers",
          "warnings",
          "cause",
          "requestId",
          "partyId",
          "accountId",
        ].includes(key),
      ),
    ).toBe(true);
  }
}

/** A preview of the family's block, asked in another order than the API lists it; its check's id. */
async function checked(answer = preview()) {
  answers.push(answer);
  const view = await previewInvoice([LEA, JONAS]);
  return "checkId" in view ? view.checkId : "";
}

beforeEach(() => {
  calls.length = 0;
  answers.length = 0;
  refresh.mockClear();
  requireSession.mockClear();
  vi.spyOn(console, "info").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
});

// The preview is a read: one request with the block's lessons, never a refresh; one line each.
test.each([
  [
    "the planned invoice with the API's total, texts as plain text, sevDesk's placeholders readable",
    preview(),
    {
      status: "ready",
      payerName: "Katrin Becker",
      warnings: ["payer_changed"],
      invoice: expect.objectContaining({
        invoiceDate: "Di., 08.12.",
        deliveryFrom: "Di., 01.12.",
        deliveryUntil: "Mi., 02.12.",
        header: "Rechnung Nr. [Rechnungsnummer]",
        headText: "[Anrede],\nNachhilfe & Termine:",
        footText:
          "Bitte bis zum [Fälligkeitsdatum] mit [Rechnungsnummer] überweisen.\n[Kontaktperson] [wird von sevDesk ergänzt]",
        taxText: "Gemäß § 19 UStG [wird von sevDesk ergänzt].",
        positions: Array(2).fill(
          expect.objectContaining({
            partName: "Nachhilfe [wird von sevDesk ergänzt]",
            description: "01.12.2026, [wird von sevDesk ergänzt]",
          }),
        ),
        totalCents: 10500,
      }),
    },
    "invoice_preview ready",
  ],
  [
    "every blocker, and nothing to create",
    blocked,
    { status: "blocked", blockers: ["no_sevdesk_contact"], warnings: [] },
    "invoice_preview blocked",
  ],
  [
    "lessons of two payers",
    refusal(422, "mixed_payers"),
    { status: "failed", message: copy.errors.mixed_payers, retry: false },
    "invoice_preview refused",
  ],
  [
    "sevDesk out of reach",
    refusal(502, "sevdesk_unavailable"),
    { status: "failed", message: copy.errors.sevdesk_unavailable, retry: true },
    "invoice_preview uncertain",
  ],
  [
    "an API that does not answer",
    unreachable,
    { status: "failed", message: copy.previewFailed, retry: true },
    "invoice_preview uncertain",
  ],
  [
    "an answer for other lessons than asked",
    preview({
      lesson_ids: [JONAS, OTHER],
      invoice: {
        ...planned,
        positions: [position(JONAS, 4000), position(OTHER, 6000)],
      },
    }),
    { status: "failed", message: copy.previewFailed, retry: true },
    "invoice_preview uncertain",
  ],
  [
    "a ready answer whose positions are other lessons than its own",
    preview({
      invoice: {
        ...planned,
        positions: [position(JONAS, 4000), position(OTHER, 6000)],
      },
    }),
    { status: "failed", message: copy.previewFailed, retry: true },
    "invoice_preview uncertain",
  ],
])("the check's preview: %s", async (_name, answer, view, line) => {
  answers.push(answer);
  expect(await previewInvoice([LEA, JONAS])).toMatchObject(view);
  expect(calls).toEqual([{ ...PREVIEW, body: { lesson_ids: [LEA, JONAS] } }]);
  expect(refresh).not.toHaveBeenCalled();
  expectIdOnlyLines([line]);
});

test("a preview of lessons that are no block's ids asks nothing", async () => {
  expect(await previewInvoice([JONAS, JONAS])).toMatchObject({
    status: "failed",
    retry: false,
  });
  expect(await previewInvoice(["../invoices"])).toMatchObject({
    status: "failed",
  });
  expect(calls).toEqual([]);
});

// AD-15: what the create sends is the preview's, kept on the server: its lessons as it listed them (by start, not
// as asked) and its fingerprint. Dropping or adding a lesson, or dropping the fingerprint, fails here.
test("the create sends exactly the lessons the preview listed, with its fingerprint", async () => {
  const checkId = await checked();
  answers.push(invoice("created"));
  await createInvoice(checkId);
  expect(calls.slice(1)).toEqual([
    { ...CREATE, body: { lesson_ids: [JONAS, LEA], fingerprint: FINGERPRINT } },
  ]);
});

// One create per check and answer: what the check shows, whether the page is read again, the one line. Only
// `created` holds a draft; an answer that leaves it open is never retried.
test.each([
  [
    "a draft in sevDesk",
    invoice("created"),
    { status: "created", invoiceId: id("901"), drift: false },
    true,
    "created",
  ],
  [
    "a draft whose sum sevDesk reports otherwise",
    invoice("created", true),
    { status: "created", invoiceId: id("901"), drift: true },
    true,
    "created",
  ],
  [
    "sevDesk's outcome not proven",
    invoice("unknown"),
    { status: "unknown", invoiceId: id("901") },
    true,
    "unknown",
  ],
  [
    "sevDesk refused the draft",
    invoice("failed"),
    { status: "failed" },
    true,
    "failed",
  ],
  [
    "the API's dry run",
    json(200, {
      lesson_ids: [JONAS, LEA],
      payer_id: id("602"),
      invoice: planned,
      fingerprint: FINGERPRINT,
      request: { method: "POST", url: "https://sevdesk.invalid", body: {} },
    }),
    {
      status: "dryRun",
      invoice: expect.objectContaining({
        header: "Rechnung Nr. [Rechnungsnummer]",
        totalCents: 10500,
      }),
    },
    false,
    "dry_run",
  ],
  [
    "an outdated preview",
    refusal(409, "preview_outdated"),
    { status: "outdated" },
    true,
    "outdated",
  ],
  [
    "a lesson charged meanwhile",
    refusal(409, "lesson_charged"),
    { status: "refused", message: copy.errors.lesson_charged },
    true,
    "refused",
  ],
  [
    "a lesson gone meanwhile",
    refusal(404, "lesson_not_found"),
    { status: "refused", message: copy.errors.lesson_not_found },
    true,
    "refused",
  ],
  [
    "a blocker turned up",
    refusal(422, "invoice_blocked"),
    { status: "refused", message: copy.errors.invoice_blocked },
    true,
    "refused",
  ],
  [
    "lessons of two payers",
    refusal(422, "mixed_payers"),
    { status: "refused", message: copy.errors.mixed_payers },
    true,
    "refused",
  ],
  [
    "sevDesk refused before anything was stored",
    refusal(502, "sevdesk_refused"),
    { status: "refused", message: copy.errors.sevdesk_refused },
    false,
    "refused",
  ],
  [
    "sevDesk not reached before anything was stored",
    refusal(502, "sevdesk_unavailable"),
    { status: "refused", message: copy.errors.sevdesk_unavailable },
    false,
    "refused",
  ],
  [
    "a server error",
    refusal(500, "internal_error"),
    { status: "open" },
    true,
    "uncertain",
  ],
  [
    "an API that does not answer",
    unreachable,
    { status: "open" },
    true,
    "uncertain",
  ],
  [
    "a 201 without the invoice",
    json(201, {}),
    { status: "open" },
    true,
    "uncertain",
  ],
])("the create: %s", async (_name, answer, view, readsAgain, outcome) => {
  const checkId = await checked();
  answers.push(answer);
  expect(await createInvoice(checkId)).toEqual(view);
  expect(calls.map(({ path }) => path)).toEqual([PREVIEW.path, CREATE.path]);
  expect(refresh).toHaveBeenCalledTimes(readsAgain ? 1 : 0);
  expectIdOnlyLines(["invoice_preview ready", `invoice_create ${outcome}`]);
});

// The server's half of "one create per click": a check is taken once, and only by the person who previewed it.
test.each([
  [
    "the same check a second time",
    async (checkId: string) => {
      answers.push(invoice("created"));
      await createInvoice(checkId);
      return createInvoice(checkId);
    },
    [PREVIEW.path, CREATE.path],
  ],
  [
    "another person's check",
    (checkId: string) => {
      requireSession.mockResolvedValueOnce({
        userId: "someone-else",
        partyId: null,
        roles: ["admin"],
      });
      return createInvoice(checkId);
    },
    [PREVIEW.path],
  ],
  ["a check id nobody kept", () => createInvoice("forged"), [PREVIEW.path]],
  [
    "a check older than 30 minutes",
    async (checkId: string) => {
      const later = Date.now() + 30 * 60_000;
      const clock = vi.spyOn(Date, "now").mockReturnValue(later);
      try {
        return await createInvoice(checkId);
      } finally {
        clock.mockRestore();
      }
    },
    [PREVIEW.path],
  ],
])(
  "a create of %s sends nothing and reloads the check",
  async (_name, act, paths) => {
    const checkId = await checked();
    expect(await act(checkId)).toEqual({ status: "outdated" });
    expect(calls.map(({ path }) => path)).toEqual(paths);
  },
);

test("a blocked preview creates nothing", async () => {
  const checkId = await checked(blocked);
  expect(await createInvoice(checkId)).toEqual({ status: "outdated" });
  expect(calls.map(({ path }) => path)).toEqual([PREVIEW.path]);
});

// "Neu ermitteln" asks the CRM anew for the lessons of the preview's `payer_changed`, in order, then the page is read
// again. Every write sent has its line, also when the session ends before the next one.
test.each([
  [
    "resolved",
    [json(200, {}), json(200, {})],
    { status: "resolved" },
    ["confirmed", "confirmed"],
  ],
  [
    "refused, and stops there",
    [refusal(409, "prepaid_account_closed")],
    { status: "refused", message: copy.errors.prepaid_account_closed },
    ["refused"],
  ],
  [
    "no answer to the first, and stops there",
    [unreachable],
    { status: "open" },
    ["uncertain"],
  ],
  [
    "the session ends after the first",
    [json(200, {}), sessionEnded],
    "NEXT_REDIRECT",
    ["confirmed"],
  ],
])("“Neu ermitteln”: %s", async (_name, replies, view, outcomes) => {
  const checkId = await checked(
    preview({
      warnings: [{ code: "payer_changed", lesson_ids: [JONAS, LEA] }],
    }),
  );
  answers.push(...replies);
  const answer = resolveCheckPayers(checkId);
  if (typeof view === "string") await expect(answer).rejects.toThrow(view);
  else {
    expect(await answer).toEqual(view);
    expect(refresh).toHaveBeenCalledTimes(1);
  }
  expect(calls.slice(1)).toEqual(
    [JONAS, LEA].slice(0, replies.length).map((lessonId) => ({
      method: "POST",
      path: `/api/v1/billing/lessons/${lessonId}/resolve-payer`,
      body: undefined,
    })),
  );
  expectIdOnlyLines([
    "invoice_preview ready",
    ...outcomes.map((outcome) => `resolve_payer ${outcome}`),
  ]);
});

// "Alle erstellen" (L8): a read of the ready blocks that fails offers nothing to create and logs its cause only.
test("“Alle erstellen” whose ready blocks cannot be read offers nothing", async () => {
  answers.push(unreachable);
  expect(await listReadyBlocks()).toEqual({ status: "failed" });
  expect(refresh).not.toHaveBeenCalled();
  expectIdOnlyLines(["invoice_run_list uncertain"]);
});

// The run's create reads the ready blocks again right before it: the API's create would take a deferred block's
// lessons too. A block gone from them, or a failed read, sends nothing.
const listed = (...blocks: object[]) =>
  json(200, { items: blocks, total: blocks.length });
const family = { ...payerBlocks.family, lesson_ids: [JONAS, LEA] };
test.each([
  [
    "still ready",
    [listed(payerBlocks.selfPaying, family), invoice("failed")],
    "failed",
    "failed",
  ],
  [
    "deferred in another tab",
    [listed(payerBlocks.selfPaying)],
    "notReady",
    "not_ready",
  ],
  ["not known to be ready", [unreachable], "notChecked", "not_checked"],
])("the run's create of a block %s", async (_name, replies, status, line) => {
  const checkId = await checked();
  answers.push(...replies);
  expect(await createReadyInvoice(checkId)).toEqual({ status });
  expect(calls.slice(1).map(({ path }) => path)).toEqual(
    ["/api/v1/billing/billable-payers", CREATE.path].slice(0, replies.length),
  );
  expectIdOnlyLines(["invoice_preview ready", `invoice_create ${line}`]);
});

const PARTY = id("602");
const DEFERRAL = {
  path: `/api/v1/billing/parties/${PARTY}/deferral`,
};
const PUT = { ...DEFERRAL, method: "PUT", body: { until: "2026-12-13" } };
const DELETE = { ...DEFERRAL, method: "DELETE", body: undefined };
const deferral = (until: string, partyId = PARTY) =>
  json(200, {
    party_id: partyId,
    until,
    created_at: "2026-12-08T14:05:00Z",
    updated_at: "2026-12-08T14:05:00Z",
  });
const defer = () => deferBlock(PARTY, "2026-12-13");
const release = () => releaseBlock(PARTY);
const deferCopy = billing.deferral;

// L7's writes, one row per outcome: the one request with the day as given, whether the page is read again, what
// the popover or the button shows, and the one `[admin]` line. A refusal changes nothing, but a day already
// reached reads the page again, so the choices are the new day's; an open answer reads it again, never retried.
const done = { status: "done" };
const shows = (status: string, message: string) => ({ status, message });
const noContent = () => new Response(null, { status: 204 });
test.each([
  [
    "deferred",
    defer,
    deferral("2026-12-13"),
    [PUT],
    1,
    done,
    "deferral_put confirmed",
  ],
  [
    "deferred, the API naming another day",
    defer,
    deferral("2026-12-14"),
    [PUT],
    1,
    shows("open", deferCopy.open),
    "deferral_put uncertain",
  ],
  [
    "deferred, the API naming another party",
    defer,
    deferral("2026-12-13", OTHER),
    [PUT],
    1,
    shows("open", deferCopy.open),
    "deferral_put uncertain",
  ],
  [
    "a forged party",
    () => deferBlock("../invoices", "2026-12-13"),
    noContent,
    [],
    0,
    shows("refused", deferCopy.failed),
    "deferral_put invalid_input",
  ],
  [
    "a day already reached",
    defer,
    refusal(422, "deferral_not_after_today"),
    [PUT],
    1,
    shows("refused", deferCopy.errors.deferral_not_after_today!),
    "deferral_put refused",
  ],
  [
    "a payer that is gone",
    defer,
    refusal(404, "party_not_found"),
    [PUT],
    0,
    shows("refused", deferCopy.errors.party_not_found!),
    "deferral_put refused",
  ],
  [
    "a code without a message",
    defer,
    refusal(403, "forbidden"),
    [PUT],
    0,
    shows("refused", deferCopy.failed),
    "deferral_put refused",
  ],
  [
    "a server error",
    defer,
    refusal(503, "service_unavailable"),
    [PUT],
    1,
    shows("open", deferCopy.open),
    "deferral_put uncertain",
  ],
  [
    "an API that does not answer",
    defer,
    unreachable,
    [PUT],
    1,
    shows("open", deferCopy.open),
    "deferral_put uncertain",
  ],
  [
    "a forged day",
    () => deferBlock(PARTY, "nächsten Montag"),
    noContent,
    [],
    0,
    shows("refused", deferCopy.failed),
    "deferral_put invalid_input",
  ],
  [
    "billed now",
    release,
    noContent,
    [DELETE],
    1,
    done,
    "deferral_delete confirmed",
  ],
  [
    "billed now, a payer that is gone",
    release,
    refusal(404, "party_not_found"),
    [DELETE],
    0,
    shows("refused", deferCopy.errors.party_not_found!),
    "deferral_delete refused",
  ],
  [
    "billed now, a server error",
    release,
    refusal(500, "internal_error"),
    [DELETE],
    1,
    shows("open", deferCopy.releaseOpen),
    "deferral_delete uncertain",
  ],
  [
    "billed now, a forged party",
    () => releaseBlock("../invoices"),
    noContent,
    [],
    0,
    shows("refused", deferCopy.releaseFailed),
    "deferral_delete invalid_input",
  ],
])(
  "a deferral: %s",
  async (_name, act, answer, requests, reads, view, line) => {
    answers.push(answer);
    expect(await act()).toEqual(view);
    expect(calls).toEqual(requests);
    expect(refresh).toHaveBeenCalledTimes(reads);
    expectIdOnlyLines([line]);
  },
);

const ACCOUNT = id("801");
/** The settle: the account in the path and no body, whatever the block showed. */
const SETTLE = {
  method: "POST",
  path: `/api/v1/billing/prepaid-accounts/${ACCOUNT}/settle`,
  body: undefined,
};
const settlement = (
  charged: string[],
  balanceCents: number,
  accountId = ACCOUNT,
) =>
  json(200, {
    id: accountId,
    payer_id: id("606"),
    payer_name: "Petra Schulz",
    opened_on: "2026-11-01",
    closed_on: null,
    default_topup_cents: 20000,
    note: null,
    balance_cents: balanceCents,
    students: [{ id: id("209"), name: "Ben Schulz" }],
    topup_pending: false,
    low_credit: balanceCents <= 4000,
    hours_left: balanceCents < 0 ? null : "1",
    charged_lesson_ids: charged,
  });
const settle = () => settlePrepaid(ACCOUNT);
const settleCopy = billing.settle;

// L11's settle (docs/testing.md, "Recordings"), one row per outcome: the one request with the account only,
// whether the page is read again, what the dialog shows, and the one `[admin]` line. The balance, negative or not,
// is the API's affair and the site never reads it. A refusal changes nothing; an open answer reads the page again
// and is never retried.
test.each([
  [
    "with enough credit",
    settle,
    settlement([id("751")], 12000),
    [SETTLE],
    1,
    done,
    "prepaid_settle confirmed",
  ],
  [
    "charging nothing",
    settle,
    settlement([], 12000),
    [SETTLE],
    1,
    shows("nothing", settleCopy.nothing),
    "prepaid_settle confirmed",
  ],
  [
    "the API naming another account",
    settle,
    settlement([id("751")], 12000, OTHER),
    [SETTLE],
    1,
    shows("open", settleCopy.open),
    "prepaid_settle uncertain",
  ],
  [
    "an answer off the contract, a name for a lesson",
    settle,
    settlement(["Ben Schulz"], 12000),
    [SETTLE],
    1,
    shows("open", settleCopy.open),
    "prepaid_settle uncertain",
  ],
  [
    "an account that is gone",
    settle,
    refusal(404, "prepaid_account_not_found"),
    [SETTLE],
    0,
    shows("refused", settleCopy.errors.prepaid_account_not_found!),
    "prepaid_settle refused",
  ],
  [
    "a code without a message",
    settle,
    refusal(403, "forbidden"),
    [SETTLE],
    0,
    shows("refused", settleCopy.failed),
    "prepaid_settle refused",
  ],
  [
    "a server error",
    settle,
    refusal(503, "service_unavailable"),
    [SETTLE],
    1,
    shows("open", settleCopy.open),
    "prepaid_settle uncertain",
  ],
  [
    "an API that does not answer",
    settle,
    unreachable,
    [SETTLE],
    1,
    shows("open", settleCopy.open),
    "prepaid_settle uncertain",
  ],
  [
    "a forged account",
    () => settlePrepaid("../invoices"),
    noContent,
    [],
    0,
    shows("refused", settleCopy.failed),
    "prepaid_settle invalid_input",
  ],
])("a settle: %s", async (_name, act, answer, requests, reads, view, line) => {
  answers.push(answer);
  expect(await act()).toEqual(view);
  expect(calls).toEqual(requests);
  expect(refresh).toHaveBeenCalledTimes(reads);
  expectIdOnlyLines([line]);
});

// Each action checks the session with the admin role before anything else: a refused session reaches no API.
test.each([
  ["the check's preview", () => previewInvoice([JONAS, LEA])],
  ["the check's create", () => createInvoice("any")],
  ["the run's create", () => createReadyInvoice("any")],
  ["the check's “Neu ermitteln”", () => resolveCheckPayers("any")],
  ["“Alle erstellen”'s ready blocks", () => listReadyBlocks()],
  ["“Zurückstellen”", defer],
  ["“Jetzt abrechnen”", release],
  ["“Mit Vorkasse verrechnen”", settle],
])("%s without an admin session calls no API", async (_n, act) => {
  answers.push(preview());
  requireSession.mockRejectedValueOnce(new Error("NEXT_REDIRECT"));
  await expect(act()).rejects.toThrow("NEXT_REDIRECT");
  expect(requireSession).toHaveBeenCalledWith({ role: "admin" });
  expect(calls).toEqual([]);
});

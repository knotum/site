import { redirect } from "next/navigation";
import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";

import { createKnotumApiClient, RequestNotSent } from "@knotum/api-client";
import {
  startStub,
  type RunningStub,
  type StubFailure,
} from "@knotum/api-client/stub";
import {
  adminAccount,
  invoiceCases,
  stubClient,
} from "@knotum/api-client/stub/fixtures";
import { invoices } from "@/content/invoices";

import type { Recording } from "../model/recordings";

const { api, refresh, requireSession } = vi.hoisted(() => ({
  /** The stub and the access token of this test's own login: each login has its own copy of the invoices. */
  api: {
    url: "",
    token: "",
    unreachable: false,
    /** What the API answers a recording instead of the stub's answer. */
    body: undefined as unknown,
    status: 200,
    sessionEnded: false,
    attempts: 0,
  },
  /** `refresh()` re-reads the page: the only way the aside shows what a recording changed. */
  refresh: vi.fn(),
  requireSession: vi.fn(async () => ({
    userId: "u",
    partyId: null,
    roles: ["admin"],
  })),
}));

vi.mock("next/cache", () => ({ refresh }));
vi.mock("@/modules/auth/server", () => ({
  requireSession,
  apiFor: () =>
    createKnotumApiClient({
      baseUrl: api.url,
      fetch: (request) => {
        // The session ended meanwhile: its client sends nothing and throws the login's redirect.
        if (api.sessionEnded) {
          return new Promise<Response>(() => redirect("/login")).catch(
            (error) => {
              throw new RequestNotSent(error);
            },
          );
        }
        api.attempts += 1;
        // An API that does not answer: the request may have reached it, or not.
        if (api.unreachable)
          return Promise.reject(new TypeError("fetch failed"));
        request.headers.set("Authorization", `Bearer ${api.token}`);
        const { body } = api;
        return body === undefined
          ? fetch(request)
          : fetch(request).then(() =>
              Response.json(body, { status: api.status }),
            );
      },
    }),
}));

import { apiFor } from "@/modules/auth/server";

import { recordInvoice } from "./actions";

const copy = invoices.recordings;
type Case = (typeof invoiceCases)[keyof typeof invoiceCases];

const record = (invoice: Case, recording: Recording) =>
  recordInvoice(invoice.id, recording);

/** The invoice as the API stores it now, for this login. */
async function stored(invoice: Case) {
  const { data } = await apiFor(undefined as never).GET(
    "/api/v1/billing/invoices/{invoice_id}",
    { params: { path: { invoice_id: invoice.id } } },
  );
  return data!;
}

const adminLines = () =>
  (["info", "warn", "error"] as const)
    .flatMap((level) => vi.mocked(console[level]).mock.calls)
    .map(([line]) => String(line))
    .filter((line) => line.startsWith("[admin]"));

let stub: RunningStub;
beforeAll(async () => {
  stub = await startStub();
  api.url = stub.url;
});
afterAll(() => stub.close());
beforeEach(async () => {
  api.unreachable = false;
  api.body = undefined;
  api.status = 200;
  api.sessionEnded = false;
  refresh.mockClear();
  requireSession.mockClear();
  for (const level of ["info", "warn", "error"] as const) {
    vi.spyOn(console, level).mockImplementation(() => {});
  }
  // A login of its own: the test starts from the fixtures, whatever another test recorded.
  const response = await fetch(`${stub.url}/api/v1/auth/token`, {
    method: "POST",
    body: new URLSearchParams({
      grant_type: "password",
      username: adminAccount.username,
      password: adminAccount.password,
      client_id: stubClient.clientId,
      client_secret: stubClient.clientSecret,
    }),
  });
  api.token = (
    (await response.json()) as { access_token: string }
  ).access_token;
});

// Each recording is one API operation without a body; the API's answer is what the aside shows (A3, I3).
test.each([
  {
    recording: "refresh",
    invoice: invoiceCases.draftWithDrift,
    operation: "refresh",
    shown: { status: "done", recording: "refresh", differences: ["sum"] },
    after: { display_state: "draft", drift: true },
    line: "invoice_refresh confirmed",
    state: "created",
  },
  {
    recording: "refresh",
    invoice: invoiceCases.sevdeskMissing,
    operation: "refresh",
    shown: { status: "missing" },
    after: { sevdesk_missing: true },
    line: "invoice_refresh confirmed",
    state: "issued",
  },
  {
    recording: "discard",
    invoice: invoiceCases.draft,
    operation: "discard",
    shown: {
      status: "done",
      recording: "discard",
      differences: [],
      consequence: "lessonsOpen",
    },
    after: { display_state: "discarded" },
    line: "invoice_discard confirmed",
    state: "discarded",
  },
  {
    recording: "markCancelled",
    invoice: invoiceCases.needsCheck,
    operation: "mark-cancelled",
    shown: {
      status: "done",
      recording: "markCancelled",
      differences: [],
      consequence: "lessonsOpen",
    },
    after: { display_state: "cancelled" },
    line: "invoice_mark_cancelled confirmed",
    state: "cancelled",
  },
  {
    recording: "reconcile",
    invoice: invoiceCases.unknown,
    operation: "reconcile",
    shown: {
      status: "reconciled",
      outcome: "undecided",
      candidates: [
        {
          sevdeskId: "90105",
          number: null,
          totalCents: 8000,
          createdAt: "Di., 08.12., 17:58",
        },
        {
          sevdeskId: "90106",
          number: null,
          totalCents: 7500,
          createdAt: "Di., 08.12., 17:59",
        },
      ],
    },
    after: { display_state: "unknown" },
    line: "invoice_reconcile confirmed",
    state: "unknown",
  },
  {
    recording: "acceptSevdeskAmount",
    invoice: invoiceCases.topup,
    operation: "accept-sevdesk-amount",
    shown: {
      status: "done",
      recording: "acceptSevdeskAmount",
      differences: [],
    },
    after: { sevdesk_amount_differs: false, drift: false },
    line: "invoice_accept_sevdesk_amount confirmed",
    state: "issued",
  },
] as const)(
  "$recording sends one call without a body, re-reads the page and shows the API's answer",
  async ({ recording, invoice, operation, shown, after, line, state }) => {
    const sent = stub.recordings.length;

    expect(await record(invoice, recording)).toEqual(shown);

    expect(requireSession).toHaveBeenCalledWith({ role: "admin" });
    expect(stub.recordings.slice(sent)).toEqual([
      { invoiceId: invoice.id, operation, body: "" },
    ]);
    expect(refresh).toHaveBeenCalledOnce();
    expect(await stored(invoice)).toMatchObject(after);
    // One line, ids only: no name, number or amount.
    expect(adminLines()).toEqual([
      `[admin] ${line} {"invoiceId":"${invoice.id}","state":"${state}"}`,
    ]);
  },
);

// What the invoice's end means for what it billed (#451), by the state and kind the API answers: a draft of a top-up
// never carried credit. A kind the site does not know has no consequence to show.
test.each([
  ["reconcile", "failed", "lessons", "lessonsOpen"],
  ["reconcile", "failed", "topup", "noCredit"],
  ["discard", "discarded", "topup", "noCredit"],
  ["markCancelled", "cancelled", "topup", "creditVoided"],
  ["markCancelled", "cancelled", "manual", undefined],
] as const)(
  "%s answered %s on an invoice of kind %s means %s",
  async (recording, state, kind, consequence) => {
    const { id } = invoiceCases.needsCheck;
    const invoice = { id, state, kind };
    api.body =
      recording === "reconcile" ? { invoice, candidates: [] } : invoice;
    expect(await record(invoiceCases.needsCheck, recording)).toHaveProperty(
      "consequence",
      consequence,
    );
  },
);

// A refusal changes nothing (A3): its message by code, the invoice as it was. A refused state may mean that the page
// was out of date, so it is read again.
test.each<{
  name: string;
  recording: Recording;
  invoice: Case;
  failure?: StubFailure;
  code: string;
  status: number;
}>([
  {
    name: "a young pending invoice's reconcile",
    recording: "reconcile",
    invoice: invoiceCases.pending,
    code: "invoice_reconcile_too_early",
    status: 409,
  },
  {
    name: "a Storno sevDesk does not hold",
    recording: "markCancelled",
    invoice: invoiceCases.open,
    code: "invoice_state",
    status: 409,
  },
  {
    name: "a draft that still exists in sevDesk",
    recording: "discard",
    invoice: invoiceCases.draftWithDrift,
    code: "invoice_state",
    status: 409,
  },
  {
    name: "a top-up of a credit account closed meanwhile",
    recording: "acceptSevdeskAmount",
    invoice: invoiceCases.topup,
    failure: { status: 409, code: "prepaid_account_closed" },
    code: "prepaid_account_closed",
    status: 409,
  },
  {
    name: "a sevDesk read that failed",
    recording: "acceptSevdeskAmount",
    invoice: invoiceCases.topup,
    failure: { status: 502, code: "sevdesk_unavailable" },
    code: "sevdesk_unavailable",
    status: 502,
  },
])(
  "$name is refused: its message, nothing changes, and a refused state reads the page again",
  async ({ recording, invoice, failure, code, status }) => {
    if (failure) stub.failNextWrite(invoice.id, failure);
    const before = await stored(invoice);
    const sent = stub.recordings.length;

    expect(await record(invoice, recording)).toEqual({
      status: "refused",
      code,
      message: copy.errors[code as keyof typeof copy.errors],
    });

    expect(stub.recordings.length - sent).toBe(1);
    expect(refresh).toHaveBeenCalledTimes(code === "invoice_state" ? 1 : 0);
    expect(await stored(invoice)).toEqual(before);
    expect(adminLines()).toEqual([
      expect.stringMatching(
        new RegExp(
          `^\\[admin\\] invoice_\\w+ refused \\{"invoiceId":"${invoice.id}","status":${status},"code":"${code}"\\}$`,
        ),
      ),
    ]);
  },
);

const cancelled = {
  id: invoiceCases.needsCheck.id,
  state: "cancelled",
  kind: "lessons",
};
const other = { ...cancelled, id: invoiceCases.draft.id };
test.each([
  ["markCancelled", 200, other],
  ["markCancelled", 200, { ...cancelled, state: "created" }],
  ["markCancelled", 200, { ...cancelled, state: "issued" }],
  ["markCancelled", 202, cancelled],
  ["discard", 200, cancelled],
  ["acceptSevdeskAmount", 200, { ...cancelled, state: "issued" }],
  ["acceptSevdeskAmount", 200, { ...cancelled, kind: "topup" }],
  [
    "refresh",
    200,
    {
      invoice: { ...other, state: "issued", sevdesk_missing: true },
      differences: [],
    },
  ],
  [
    "refresh",
    200,
    { invoice: { ...cancelled, sevdesk_missing: false }, differences: [] },
  ],
  [
    "reconcile",
    200,
    { invoice: { ...other, state: "created" }, candidates: [] },
  ],
  ["reconcile", 200, { invoice: cancelled, candidates: [] }],
] as const)(
  "%s with an unrelated answer (case %#) reads again without retrying",
  async (recording, status, body) => {
    api.status = status;
    api.body = body;
    api.attempts = 0;
    expect(await record(invoiceCases.needsCheck, recording)).toEqual({
      status: "uncertain",
      message: copy.uncertain,
    });
    expect(api.attempts).toBe(1);
    expect(refresh).toHaveBeenCalledOnce();
    expect(adminLines()).toEqual([
      expect.stringContaining('"cause":"off_contract"'),
    ]);
  },
);

// Without a sure answer the recording may have happened: the page is read again, and it is never sent again.
test.each([
  {
    name: "a server error",
    failure: "write",
    requests: 1,
    context: '"status":503,"code":"service_unavailable"',
  },
  {
    name: "an API that does not answer",
    failure: "network",
    requests: 0,
    context: '"cause":"network"',
  },
  {
    name: "a 200 off the contract",
    failure: "answer",
    requests: 1,
    context: '"status":200,"cause":"off_contract"',
  },
])(
  "a recording without a sure answer ($name) re-reads the page and is never sent again",
  async ({ failure, requests, context }) => {
    const invoice = invoiceCases.needsCheck;
    if (failure === "write") stub.failNextWrite(invoice.id);
    api.unreachable = failure === "network";
    if (failure === "answer") api.body = {};
    api.attempts = 0;
    const sent = stub.recordings.length;

    expect(await record(invoice, "markCancelled")).toEqual({
      status: "uncertain",
      message: copy.uncertain,
    });

    expect(api.attempts).toBe(1);
    expect(stub.recordings.length - sent).toBe(requests);
    expect(refresh).toHaveBeenCalledOnce();
    expect(adminLines()).toEqual([
      expect.stringContaining(
        `[admin] invoice_mark_cancelled uncertain {"invoiceId":"${invoice.id}",${context}`,
      ),
    ]);
  },
);

test("a recording without an admin session sends nothing", async () => {
  // `requireSession` redirects to the login, or answers 404 for another role, by throwing.
  const refused = Object.assign(new Error("not found"), { notFound: true });
  requireSession.mockRejectedValueOnce(refused);
  const sent = stub.recordings.length;

  await expect(record(invoiceCases.needsCheck, "markCancelled")).rejects.toBe(
    refused,
  );
  expect(stub.recordings.length).toBe(sent);

  // Ended between the page and the click: the login follows, and nothing is logged or shown as open.
  api.sessionEnded = true;
  await expect(
    record(invoiceCases.needsCheck, "markCancelled"),
  ).rejects.toThrow("NEXT_REDIRECT");
  expect(stub.recordings.length).toBe(sent);
  expect(adminLines()).toEqual([]);
});

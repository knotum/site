import "server-only";

import * as z from "zod/mini";

import type { components, KnotumApiClient } from "@knotum/api-client";
import { loggable } from "@knotum/server/log";
import { invoices } from "@/content/invoices";
import {
  formatBerlinDay,
  formatBerlinTime,
  formatCalendarDate,
} from "@/lib/format";
import { pageOf, readOne } from "@/lib/read-pages";

import { searchOf, type InvoiceAddress } from "../model/address";
import {
  INVOICES_PER_PAGE,
  OVERDUE_ITEMS,
  UNKNOWN_CODE,
  type DisplayState,
  type InvoiceFlag,
  type InvoiceKind,
  type InvoicePage,
  type InvoiceRow,
  type InvoiceSummary,
  type InvoiceTab,
  type Mark,
} from "../model/invoices";
import { logInvoices } from "./log";

type Schemas = components["schemas"];

/**
 * The states and kinds an invoice may carry are the keys of their labels in `content/`, and they must be exactly
 * the contract's: a code the contract gains fails the typecheck here until it has its label. At run time an API
 * ahead of the vendored contract may still send one without a label: it shows the generic mark and is logged
 * (docs/specs/admin-app.md, Error codes).
 */
function codesOf<Code extends string>(labels: Record<Code, unknown>) {
  return Object.keys(labels) as [Code, ...Code[]];
}
const STATES = codesOf(
  invoices.states satisfies Record<Schemas["DisplayState"], string>,
) satisfies Schemas["DisplayState"][];
const KINDS = codesOf(
  invoices.kinds satisfies Record<Schemas["InvoiceKind"], unknown>,
) satisfies Schemas["InvoiceKind"][];

/** Each tab reads the API's view of the same name. */
const VIEWS = {
  all: "all",
  draft: "draft",
  open: "open",
  overdue: "overdue",
  paid: "paid",
  cancelled: "cancelled",
} as const satisfies Record<InvoiceTab, Schemas["InvoiceView"]>;

/** Codes already logged as unknown: one line per code and process, not one per render. */
const loggedUnknown = new Set<string>();

/** `code` when it has a label, else the generic mark, logged once with the field it came in. */
function known<Code extends string>(
  codes: readonly Code[],
  field: "display_state" | "kind",
  code: string,
): Mark<Code> {
  if ((codes as readonly string[]).includes(code)) return code as Code;
  if (!loggedUnknown.has(`${field}:${code}`)) {
    loggedUnknown.add(`${field}:${code}`);
    logInvoices("unknown_code", { field, code: loggable(code) });
  }
  return UNKNOWN_CODE;
}

const day = z.iso.date();

/** The fields the screen reads of the API's `InvoiceResponse`. */
const Invoice = z.object({
  id: z.string(),
  display_state: z.string(),
  kind: z.string(),
  payer_name: z.string(),
  sevdesk_number: z.nullable(z.string()),
  invoice_date: day,
  due_on: z.nullable(day),
  lesson_count: z.int(),
  topup_minutes: z.nullable(z.int()),
  total_cents: z.int(),
  open_cents: z.nullable(z.int()),
  drift: z.boolean(),
  sevdesk_missing: z.boolean(),
  sevdesk_amount_differs: z.boolean(),
});
type Invoice = z.infer<typeof Invoice>;
const InvoiceList = pageOf(Invoice);

const Summary = z.object({
  counts: z.object({
    all: z.int(),
    draft: z.int(),
    open: z.int(),
    overdue: z.int(),
    paid: z.int(),
    cancelled: z.int(),
  }),
  open_cents: z.int(),
  refresh_succeeded_at: z.nullable(z.iso.datetime({ offset: true })),
});

/** A day of the API that must be one: off the contract is an error state, never a blank. */
function dateOf(value: string): string {
  const date = formatCalendarDate(value);
  if (date === undefined) throw new Error(`${value} is no day.`);
  return date;
}

/** States in which nothing is left to do for an invoice: the API's `attention` ignores its flags, so no mark shows. */
const FINAL_STATES: ReadonlySet<string> = new Set<DisplayState>([
  "failed",
  "cancelled",
  "discarded",
]);

function toRow(invoice: Invoice): InvoiceRow {
  const kind = known(KINDS, "kind", invoice.kind) satisfies Mark<InvoiceKind>;
  const flags: InvoiceFlag[] = [];
  if (!FINAL_STATES.has(invoice.display_state)) {
    if (invoice.drift) flags.push("drift");
    if (invoice.sevdesk_missing) flags.push("sevdeskMissing");
    if (invoice.sevdesk_amount_differs) flags.push("sevdeskAmountDiffers");
  }
  return {
    id: invoice.id,
    state: known(
      STATES,
      "display_state",
      invoice.display_state,
    ) satisfies Mark<DisplayState>,
    kind,
    flags,
    number: invoice.sevdesk_number,
    date: dateOf(invoice.invoice_date),
    payerName: invoice.payer_name,
    lessonCount: invoice.lesson_count,
    topupMinutes: kind === "topup" ? invoice.topup_minutes : null,
    due: invoice.due_on === null ? null : dateOf(invoice.due_on),
    totalCents: invoice.total_cents,
    openCents: invoice.open_cents,
  };
}

/**
 * The numbers of the header, the tabs and A2's box (`GET /billing/invoices/summary`): each view's count and the open
 * sum as the API sent them, and when its invoice refresh last succeeded.
 */
export async function readInvoiceSummary(
  api: KnotumApiClient,
): Promise<InvoiceSummary> {
  const path = "/api/v1/billing/invoices/summary";
  const summary = await readOne(`GET ${path}`, api.GET(path), Summary);
  const refreshed = summary.refresh_succeeded_at;
  return {
    counts: summary.counts,
    openCents: summary.open_cents,
    refreshedAt:
      refreshed === null
        ? null
        : `${formatBerlinDay(refreshed)}, ${formatBerlinTime(refreshed)}`,
  };
}

/** One page of a view, `limit` invoices from `offset`, in the API's order. */
function readInvoiceList(
  api: KnotumApiClient,
  query: { view: Schemas["InvoiceView"]; q?: string },
  limit: number,
  offset: number,
) {
  const path = "/api/v1/billing/invoices";
  return readOne(
    `GET ${path}`,
    api.GET(path, { params: { query: { ...query, limit, offset } } }),
    InvoiceList,
  );
}

/**
 * The page of the list an address names (`GET /billing/invoices`): the tab's view, the search when it has two
 * characters or more, 50 a page, newest first as the API orders them. A page past the last one (an old address, a
 * list that shrank) shows the last one. A refusal or an answer off the contract throws, and the region shows its
 * error state, never a default.
 */
export async function readInvoices(
  api: KnotumApiClient,
  address: Pick<InvoiceAddress, "tab" | "q" | "page">,
): Promise<InvoicePage> {
  const q = searchOf(address.q);
  const query = { view: VIEWS[address.tab], ...(q === undefined ? {} : { q }) };
  const read = (page: number) =>
    readInvoiceList(
      api,
      query,
      INVOICES_PER_PAGE,
      (page - 1) * INVOICES_PER_PAGE,
    );
  let page = address.page;
  let list = await read(page);
  if (list.items.length === 0 && list.total > 0 && page > 1) {
    page = Math.ceil(list.total / INVOICES_PER_PAGE);
    list = await read(page);
  }
  return { total: list.total, page, rows: list.items.map(toRow) };
}

/** The first overdue invoices for A2's box, in the API's order. */
export async function readOverdueInvoices(
  api: KnotumApiClient,
): Promise<readonly InvoiceRow[]> {
  const list = await readInvoiceList(
    api,
    { view: "overdue" },
    OVERDUE_ITEMS,
    0,
  );
  return list.items.map(toRow);
}

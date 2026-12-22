import "server-only";

import * as z from "zod/mini";

import type { components, KnotumApiClient } from "@knotum/api-client";
import { loggable } from "@knotum/server/log";
import { invoices } from "@/content/invoices";
import {
  formatBerlinDate,
  formatBerlinDay,
  formatBerlinTime,
  formatCalendarDate,
  formatCalendarDay,
  formatHours,
} from "@/lib/format";
import { pageOf, ReadFailed, readOne } from "@/lib/read-pages";

import { searchOf, type InvoiceAddress } from "../model/address";
import { recordingsFor } from "../model/recordings";
import {
  INVOICES_PER_PAGE,
  OVERDUE_ITEMS,
  UNKNOWN_CODE,
  SEVDESK_LINK_STATES,
  type CreditLesson,
  type DisplayState,
  type InvoiceDetail,
  type InvoiceDetailRead,
  type InvoiceEvent,
  type InvoiceFlag,
  type InvoiceHistoryEntry,
  type InvoiceKind,
  type InvoicePage,
  type InvoiceRow,
  type InvoiceSummary,
  type InvoiceTab,
  type Mark,
  type TopupUsage,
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
const EVENTS = codesOf(
  invoices.detail.events satisfies Record<Schemas["InvoiceEvent"], string>,
) satisfies Schemas["InvoiceEvent"][];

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
  field: "display_state" | "kind" | "event",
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
const instant = z.iso.datetime({ offset: true });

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

/** States in which nothing is left to do for an invoice sevDesk does not know: the API's `attention` ignores them. */
const FINAL_STATES: ReadonlySet<string> = new Set<DisplayState>([
  "failed",
  "cancelled",
  "discarded",
]);

function toRow(invoice: Invoice): InvoiceRow {
  const kind = known(KINDS, "kind", invoice.kind) satisfies Mark<InvoiceKind>;
  const state = known(
    STATES,
    "display_state",
    invoice.display_state,
  ) satisfies Mark<DisplayState>;
  const flags: InvoiceFlag[] = [];
  if (invoice.drift) flags.push("drift");
  if (invoice.sevdesk_missing && !FINAL_STATES.has(invoice.display_state)) {
    flags.push("sevdeskMissing");
  }
  if (invoice.sevdesk_amount_differs) flags.push("sevdeskAmountDiffers");
  return {
    id: invoice.id,
    state,
    kind,
    flags,
    // A draft's number is sevDesk's provisional one, final only once issued: a draft shows none (A3, Detail).
    number: state === "draft" ? null : invoice.sevdesk_number,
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

/** A lesson or a top-up's child and subject, as the invoice froze it. */
const Position = z.object({
  description: z.string(),
  student_name: z.string(),
  subject: z.string(),
  minutes: z.int(),
  amount_cents: z.int(),
  voided_at: z.nullable(instant),
});

const HistoryEntry = z.object({
  event: z.string(),
  at: z.nullable(instant),
  on: z.nullable(day),
  paid_cents: z.nullable(z.int()),
});

/** The fields the aside reads of the API's `InvoiceDetailResponse`. */
const Detail = z.extend(Invoice, {
  sevdesk_invoice_id: z.nullable(z.string()),
  sevdesk_total_cents: z.nullable(z.int()),
  paid_cents: z.nullable(z.int()),
  prepaid_account_id: z.nullable(z.string()),
  hours_total: z.nullable(z.string()),
  positions: z.array(Position),
  history: z.array(HistoryEntry),
});
type Detail = z.infer<typeof Detail>;

/** When an entry happened, with its year: its instant in Berlin, else its day; off the contract is an error state. */
function whenOf({ at, on }: z.infer<typeof HistoryEntry>): string | null {
  if (at !== null) {
    return `${dateOf(formatBerlinDate(at) ?? at)}, ${formatBerlinTime(at)}`;
  }
  return on === null ? null : dateOf(on);
}

/** Hours the API sent as a decimal string, formatted; one that is none is an error state, never a blank. */
function hoursOf(value: string): string {
  const text = formatHours(value);
  if (text === undefined) throw new Error(`${value} is no number of hours.`);
  return text;
}

function toDetail(detail: Detail): InvoiceDetail {
  const row = toRow(detail);
  const topup = row.kind === "topup";
  return {
    ...row,
    sevdeskTotalCents: detail.sevdesk_total_cents,
    paidCents: detail.paid_cents,
    sevdeskId:
      row.state !== UNKNOWN_CODE && SEVDESK_LINK_STATES.includes(row.state)
        ? detail.sevdesk_invoice_id
        : null,
    prepaidAccountId: topup ? detail.prepaid_account_id : null,
    hoursTotal: topup ? detail.hours_total : null,
    positions: detail.positions.map((position) => ({
      description: position.description,
      studentName: position.student_name,
      subject: position.subject,
      minutes: position.minutes,
      amountCents: position.amount_cents,
      voided: position.voided_at !== null,
    })),
    history: detail.history.map((entry): InvoiceHistoryEntry => ({
      event: known(EVENTS, "event", entry.event) satisfies Mark<InvoiceEvent>,
      when: whenOf(entry),
      paidCents: entry.paid_cents,
    })),
    recordings: recordingsFor(row),
  };
}

/** The contract's form of an invoice id: anything else names no invoice. */
const INVOICE_ID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * One invoice for the aside (`GET /billing/invoices/{id}`), its amounts, positions and history as the API sent
 * them. An invoice the API does not know is `missing` by its code (`invoice_not_found`), as is an id of another
 * form, which the API would refuse unread; any other refusal or an answer off the contract throws, and the aside
 * shows its error state.
 */
export async function readInvoiceDetail(
  api: KnotumApiClient,
  id: string,
): Promise<InvoiceDetailRead> {
  if (!INVOICE_ID.test(id)) return { missing: "invoice_not_found" };
  const path = "/api/v1/billing/invoices/{invoice_id}";
  try {
    const detail = await readOne(
      `GET ${path}`,
      api.GET(path, { params: { path: { invoice_id: id } } }),
      Detail,
    );
    return { invoice: toDetail(detail) };
  } catch (error) {
    if (error instanceof ReadFailed && error.code === "invoice_not_found") {
      return { missing: error.code };
    }
    throw error;
  }
}

/** A row of a credit account's statement, as far as the aside reads it. */
const StatementRow = z.object({
  kind: z.string(),
  id: z.string(),
  day,
  amount_cents: z.int(),
  voided_at: z.nullable(instant),
  invoice_id: z.nullable(z.string()),
  student_name: z.nullable(z.string()),
  subject: z.nullable(z.string()),
  minutes: z.nullable(z.int()),
});

const Statement = z.object({
  sections: z.array(
    z.object({ topup: z.nullable(StatementRow), rows: z.array(StatementRow) }),
  ),
});

const Account = z.object({
  balance_cents: z.int(),
  hours_left: z.nullable(z.string()),
});

/**
 * A top-up's use (A3, Detail; SFP-1c): the lessons of the statement's section its top-up starts, and while it is
 * the account's current top-up (the last section) the account's `hours_left` of the top-up's `hours_total`; the
 * hours of an earlier top-up are not shown (Q16). A negative balance shows as the API's euros, never as its rounded
 * hours. Null while the statement holds no section of it (a top-up not
 * credited yet). Its credit shows once it differs from the invoice's sum, after "Betrag übernehmen". Nothing is
 * added up: the lessons, hours and amounts are the API's.
 */
export async function readTopupUsage(
  api: KnotumApiClient,
  invoice: Pick<
    InvoiceDetail,
    "id" | "prepaidAccountId" | "hoursTotal" | "totalCents"
  >,
): Promise<TopupUsage | null> {
  const accountId = invoice.prepaidAccountId;
  if (accountId === null) return null;
  const statementPath =
    "/api/v1/billing/prepaid-accounts/{account_id}/statement";
  const statement = await readOne(
    `GET ${statementPath}`,
    api.GET(statementPath, { params: { path: { account_id: accountId } } }),
    Statement,
  );
  const index = statement.sections.findIndex(
    (section) => section.topup?.invoice_id === invoice.id,
  );
  if (index === -1) return null;
  const section = statement.sections[index]!;
  const lessons = section.rows
    .filter((row) => row.kind === "lesson" && row.voided_at === null)
    .map((row): CreditLesson => ({
      id: row.id,
      day: formatCalendarDay(row.day)!,
      studentName: row.student_name,
      subject: row.subject,
      minutes: row.minutes,
      amountCents: row.amount_cents,
    }));
  const credited = section.topup!.amount_cents;
  const use = {
    lessons,
    creditCents: credited === invoice.totalCents ? null : credited,
  };
  const total = invoice.hoursTotal;
  if (index !== statement.sections.length - 1) {
    return { ...use, hours: null, deficitCents: null };
  }
  const accountPath = "/api/v1/billing/prepaid-accounts/{account_id}";
  const { balance_cents: balance, hours_left: left } = await readOne(
    `GET ${accountPath}`,
    api.GET(accountPath, { params: { path: { account_id: accountId } } }),
    Account,
  );
  if (balance < 0) return { ...use, hours: null, deficitCents: balance };
  return {
    ...use,
    deficitCents: null,
    hours:
      left === null || total === null
        ? null
        : { left, total, leftText: hoursOf(left), totalText: hoursOf(total) },
  };
}

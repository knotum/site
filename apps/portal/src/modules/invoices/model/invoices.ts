/**
 * A3's invoices as the screen shows them (docs/specs/admin-app.md, A3 and I1). Client-safe: the server fills them
 * from the API's reads; every amount and count is the API's, in cents, and nothing here adds one up (AD-03).
 */
import type { invoices } from "@/content/invoices";

/**
 * A code the API sent without a label here (an API ahead of the vendored contract): the generic mark. Not
 * `"unknown"`, which is one of the API's display states; no API code is a "?".
 */
export const UNKNOWN_CODE = "?";
export type Mark<Code extends string> = Code | typeof UNKNOWN_CODE;

/** The API's `display_state`: a key of the state labels in `content/`, which the server checks against the contract. */
export type DisplayState = keyof typeof invoices.states;
/** What an invoice bills: a key of the kind labels in `content/`. */
export type InvoiceKind = keyof typeof invoices.kinds;
/** A flag the API sets on an invoice. */
export type InvoiceFlag = keyof Omit<typeof invoices.marks, "label">;

/** One row of the list. */
export type InvoiceRow = Readonly<{
  id: string;
  /** The API's `display_state`, shown as it came; one without a label is the generic mark. */
  state: Mark<DisplayState>;
  kind: Mark<InvoiceKind>;
  flags: readonly InvoiceFlag[];
  /** sevDesk's number; null for an invoice that has none yet (a draft). */
  number: string | null;
  /** "07.12.2026" */
  date: string;
  /** The payer's name as the API sends it: the recipient. */
  payerName: string;
  /** The API's `lesson_count`. */
  lessonCount: number;
  /** A top-up's `topup_minutes`, shown instead of the lessons; null for any other invoice. */
  topupMinutes: number | null;
  /** "21.12.2026"; null while the API has no due day. */
  due: string | null;
  /** The API's `total_cents`. */
  totalCents: number;
  /** The API's `open_cents`: null when it sends none, as for an overpaid invoice, which it sends as `needs_check`. */
  openCents: number | null;
}>;

/** One page of one view, as the API paged it. */
export type InvoicePage = Readonly<{
  /** The API's `total`: invoices in this view (and search) across all pages. */
  total: number;
  /** The page shown, counted from 1. */
  page: number;
  rows: readonly InvoiceRow[];
}>;

/** The tabs of A3: the API's views, without `attention`, which the mockup does not draw. */
export type InvoiceTab =
  "all" | "draft" | "open" | "overdue" | "paid" | "cancelled";

/** `GET /billing/invoices/summary` as the screen reads it. */
export type InvoiceSummary = Readonly<{
  /** The API's count of each tab's view. */
  counts: Readonly<Record<InvoiceTab, number>>;
  /** The API's open sum over the view `open`. */
  openCents: number;
  /** When the invoice refresh last succeeded, "Di., 08.12., 09:00" in Berlin; null while the API has none. */
  refreshedAt: string | null;
}>;

/** Invoices a page holds (I1). */
export const INVOICES_PER_PAGE = 50;

/** Overdue invoices A2's box lists. */
export const OVERDUE_ITEMS = 3;

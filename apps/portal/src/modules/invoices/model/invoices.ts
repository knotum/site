/**
 * A3's invoices as the screen shows them (docs/specs/admin-app.md, A3 and I1). Client-safe: the server fills them
 * from the API's reads; every amount and count is the API's, in cents, and nothing here adds one up (AD-03).
 */
import type { invoices } from "@/content/invoices";

import type { Recording } from "./recordings";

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

/** An entry of an invoice's history: a key of the event labels in `content/`, which the server checks too. */
export type InvoiceEvent = keyof typeof invoices.detail.events;

/** A position of an invoice as the API froze it: a lesson, or a top-up's child and subject. */
export type InvoicePosition = Readonly<{
  /** The position's text as sent: a lesson's day and time, a top-up's text. */
  description: string;
  studentName: string;
  subject: string;
  /** The minutes charged, or bought on a top-up. */
  minutes: number;
  /** The API's `amount_cents`. */
  amountCents: number;
  /** The charge stopped counting: the invoice failed, was discarded or cancelled. */
  voided: boolean;
}>;

/** An entry of the history the API stores. */
export type InvoiceHistoryEntry = Readonly<{
  event: Mark<InvoiceEvent>;
  /** "07.12.2026, 18:04" for an instant, "07.12.2026" for a day; null when the API names neither. */
  when: string | null;
  /** What sevDesk reports paid, on a part payment and a payment; null on any other entry. */
  paidCents: number | null;
}>;

/** One invoice as the aside shows it (`GET /billing/invoices/{id}`): its row's fields and what only the detail has. */
export type InvoiceDetail = InvoiceRow &
  Readonly<{
    /** The sum sevDesk last reported; null until read. */
    sevdeskTotalCents: number | null;
    /** What sevDesk last reported paid; null until a refresh read it. */
    paidCents: number | null;
    /** sevDesk's id for "In sevDesk öffnen"; null without one and in a state the link has no place in (A3). */
    sevdeskId: string | null;
    /** A top-up's credit account, whose statement shows its use; null for any other invoice. */
    prepaidAccountId: string | null;
    /** A top-up's hours as the API sent them, an exact decimal ("10"); null for any other invoice. */
    hoursTotal: string | null;
    positions: readonly InvoicePosition[];
    history: readonly InvoiceHistoryEntry[];
    /** The recordings its state and flags offer (A3, Actions per state; I3), in the aside's order. */
    recordings: readonly Recording[];
  }>;

/** An invoice as a message names it away from the aside: "RE-2001 · Eva Klein", without a number by its date. */
export const invoiceName = ({
  number,
  date,
  payerName,
}: Pick<InvoiceRow, "number" | "date" | "payerName">): string =>
  `${number ?? date} · ${payerName}`;

/** The detail's read: the invoice, or the API's error code for an invoice it does not know. */
export type InvoiceDetailRead =
  | Readonly<{ invoice: InvoiceDetail }>
  | Readonly<{ missing: keyof typeof invoices.detail.missing }>;

/** A lesson charged against a top-up's credit, from its account's statement. */
export type CreditLesson = Readonly<{
  id: string;
  /** "Fr., 27.11." */
  day: string;
  studentName: string | null;
  subject: string | null;
  minutes: number | null;
  /** The statement's `amount_cents`, signed as the API sent it (a charge is negative). */
  amountCents: number;
}>;

/** A top-up's use (SFP-1c): the lessons of its section of the statement and, for the current one, its hours or deficit. */
export type TopupUsage = Readonly<{
  lessons: readonly CreditLesson[];
  /** The credit the statement holds for the top-up, while it differs from the invoice's sum; else null. */
  creditCents: number | null;
  /**
   * The account's `hours_left` of the top-up's `hours_total`, each as the API sent it and formatted ("7", "10");
   * null unless the top-up is the account's current one, its balance is not negative and the API sends both (Q16).
   */
  hours: Readonly<{
    left: string;
    total: string;
    leftText: string;
    totalText: string;
  }> | null;
  /** The account's `balance_cents` while it is negative and the top-up is its current one: then `hours` is null. */
  deficitCents: number | null;
}>;

/**
 * The states whose actions include "In sevDesk öffnen" (A3, Actions per state): the link is shown only there,
 * and only with sevDesk's id.
 */
export const SEVDESK_LINK_STATES: readonly DisplayState[] = [
  "draft",
  "open",
  "overdue",
  "partly_paid",
  "needs_check",
  "paid",
  "cancelled",
];

/** An invoice in sevDesk's web app, by sevDesk's id (`sevdesk_invoice_id`). */
export const sevdeskInvoiceUrl = (id: string) =>
  `https://my.sevdesk.de/fi/detail/type/RE/id/${encodeURIComponent(id)}`;

/** Invoices a page holds (I1). */
export const INVOICES_PER_PAGE = 50;

/** Overdue invoices A2's box lists. */
export const OVERDUE_ITEMS = 3;

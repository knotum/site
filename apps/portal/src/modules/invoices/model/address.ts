/**
 * A3's address (docs/specs/admin-app.md, A3): the tab (`?status=`), the search (`?q=`), the page (`?seite=`) and
 * the selected invoice (`?rechnung=`, its detail is I2's). The list's state lives only here, so every tab, page and
 * search is a link or a GET form.
 */
import { routes } from "@/lib/routes";

import { INVOICES_PER_PAGE, type InvoiceTab } from "./invoices";

/** The search parameters of A3. */
export const INVOICE_PARAMS = {
  tab: "status",
  q: "q",
  page: "seite",
  invoice: "rechnung",
} as const;

/** The list, where the focus goes when the detail closes and its row is on another page. */
export const INVOICE_LIST_ID = "invoice-list";

/** The link that opened an invoice's detail, which gets the focus back. */
export const invoiceLinkId = (invoice: string) => `invoice-link-${invoice}`;

/** Each tab's value of `?status=`; the first tab, "Alle", has none. */
export const TAB_SLUGS = {
  all: null,
  draft: "entwuerfe",
  open: "offen",
  overdue: "ueberfaellig",
  paid: "bezahlt",
  cancelled: "storniert",
} as const satisfies Record<InvoiceTab, string | null>;

/** The tabs in the mockup's order. */
export const TABS = Object.keys(TAB_SLUGS) as InvoiceTab[];

/** The API's bounds of a search text (`q`): shorter is no search, longer is cut. */
const SEARCH_MIN = 2;
export const SEARCH_MAX = 200;

/** The last page whose `offset` the API takes (at most 2^31 - 1). */
const MAX_PAGE = Math.floor((2 ** 31 - 1) / INVOICES_PER_PAGE) + 1;

export type InvoiceAddress = Readonly<{
  tab: InvoiceTab;
  /** The search text, trimmed; undefined without one. */
  q: string | undefined;
  /** The page, counted from 1. */
  page: number;
  /** The selected invoice's id (I2); undefined without one. */
  invoice: string | undefined;
}>;

type SearchParams = Readonly<Record<string, string | string[] | undefined>>;

const first = (value: string | string[] | undefined) =>
  Array.isArray(value) ? value[0] : value;

/**
 * A3's address from its search parameters. An unknown tab is "Alle"; a page that is no whole number from 1 is the
 * first, and one beyond what the API can be asked for is the highest it can, which the read treats like any page
 * past the last.
 */
export function addressOf(params: SearchParams): InvoiceAddress {
  const slug = first(params[INVOICE_PARAMS.tab]);
  const tab = TABS.find((name) => TAB_SLUGS[name] === slug) ?? "all";
  const q = first(params[INVOICE_PARAMS.q])?.trim() || undefined;
  const digits = first(params[INVOICE_PARAMS.page]) ?? "";
  // Digits only, then clamped: a page past 2^53 is still a page past the last, not page 1.
  const page = /^\d+$/.test(digits) ? Math.min(Number(digits), MAX_PAGE) : 1;
  const invoice = first(params[INVOICE_PARAMS.invoice]) || undefined;
  return { tab, q, page: Math.max(page, 1), invoice };
}

/**
 * The search text the API takes: 2 to 200 characters, counted in code points as the API counts them; anything
 * shorter is no search, anything longer is cut without splitting a character.
 */
export function searchOf(q: string | undefined): string | undefined {
  const characters = Array.from(q ?? "");
  return characters.length >= SEARCH_MIN
    ? characters.slice(0, SEARCH_MAX).join("")
    : undefined;
}

/** The address of A3 with these parts; a part at its default is left out. */
export function invoicesHref({
  tab,
  q,
  page,
  invoice,
}: Partial<InvoiceAddress>): string {
  const query = new URLSearchParams();
  const slug = tab === undefined ? null : TAB_SLUGS[tab];
  if (slug !== null) query.set(INVOICE_PARAMS.tab, slug);
  if (q) query.set(INVOICE_PARAMS.q, q);
  if (page !== undefined && page > 1) {
    query.set(INVOICE_PARAMS.page, String(page));
  }
  if (invoice) query.set(INVOICE_PARAMS.invoice, invoice);
  const search = query.toString();
  return search ? `${routes.admin.invoices}?${search}` : routes.admin.invoices;
}

/** A tab keeps the search and lands on its first page (I1). */
export const tabHref = (address: InvoiceAddress, tab: InvoiceTab) =>
  invoicesHref({ tab, q: address.q });

/** A page of the list keeps the tab and the search. */
export const pageHref = (address: InvoiceAddress) => (page: number) =>
  invoicesHref({ tab: address.tab, q: address.q, page });

/** An invoice's detail (I2) keeps the list as it is. */
export const invoiceHref = (address: InvoiceAddress, id: string) =>
  invoicesHref({ ...address, invoice: id });

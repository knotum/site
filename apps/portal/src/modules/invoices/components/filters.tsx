import { Search } from "lucide-react";
import Form from "next/form";

import { Input } from "@knotum/ui/forms/field";
import { NavLink, TabNav } from "@knotum/ui/primitives/link";
import { invoices as copy } from "@/content/invoices";
import { routes } from "@/lib/routes";

import {
  INVOICE_PARAMS,
  SEARCH_MAX,
  TAB_SLUGS,
  TABS,
  tabHref,
  type InvoiceAddress,
} from "../model/address";
import type { InvoiceSummary } from "../model/invoices";

/**
 * A3's tabs (docs/specs/admin-app.md, A3, Filters): one link per view with the API's count; "Entwürfe" only while
 * there are drafts or it is the tab shown. A tab keeps the search and opens its first page.
 */
export function InvoiceTabs({
  summary,
  address,
}: {
  summary: InvoiceSummary;
  address: InvoiceAddress;
}) {
  return (
    <TabNav label={copy.tabs.label}>
      {TABS.filter(
        (tab) =>
          tab !== "draft" || summary.counts.draft > 0 || address.tab === tab,
      ).map((tab) => (
        <NavLink
          key={tab}
          variant="tab"
          href={tabHref(address, tab)}
          active={tab === address.tab}
          count={summary.counts[tab]}
        >
          {copy.tabs[tab]}
        </NavLink>
      ))}
    </TabNav>
  );
}

/**
 * The search (`?q=`, number or recipient): a GET form that keeps the tab and sends no page, so a new search opens
 * the first page. It works before hydration.
 */
export function InvoiceSearch({ address }: { address: InvoiceAddress }) {
  const slug = TAB_SLUGS[address.tab];
  return (
    <Form
      action={routes.admin.invoices}
      role="search"
      className="w-full sm:w-64"
    >
      {slug === null ? null : (
        <input type="hidden" name={INVOICE_PARAMS.tab} value={slug} />
      )}
      <Input
        key={address.q}
        type="search"
        name={INVOICE_PARAMS.q}
        defaultValue={address.q}
        minLength={2}
        maxLength={SEARCH_MAX}
        placeholder={copy.search.placeholder}
        aria-label={copy.search.label}
        icon={<Search />}
        className="py-2 text-small"
      />
    </Form>
  );
}

import type { Metadata } from "next";

import { Heading } from "@knotum/ui/typography/heading";
import { invoicesPage } from "@/content/admin";
import { requireSession } from "@/modules/auth/server";
import {
  InvoiceFilters,
  InvoiceListRegion,
  InvoicesHeader,
  type InvoicesSearchParams,
} from "@/modules/invoices/server";

export const metadata: Metadata = invoicesPage.metadata;

/**
 * A3 Rechnungen (docs/specs/admin-app.md, A3 and I1): the header with the summary's numbers, the tabs and the
 * search, then the list, each reading its own data. The detail (`?rechnung=`) is I2's.
 */
export default async function InvoicesPage({
  searchParams,
}: {
  searchParams: InvoicesSearchParams;
}) {
  const session = await requireSession({ role: "admin" });
  return (
    <>
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <Heading as="h1" size="h4">
          {invoicesPage.title}
        </Heading>
        <InvoicesHeader session={session} />
      </div>
      <InvoiceFilters session={session} searchParams={searchParams} />
      <InvoiceListRegion session={session} searchParams={searchParams} />
    </>
  );
}

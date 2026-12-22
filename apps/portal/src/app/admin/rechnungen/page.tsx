import type { Metadata } from "next";

import { Heading } from "@knotum/ui/typography/heading";
import { invoicesPage } from "@/content/admin";
import { requireSession } from "@/modules/auth/server";
import { RecordingsProvider } from "@/modules/invoices";
import {
  InvoiceDetailRegion,
  InvoiceFilters,
  InvoiceListRegion,
  InvoicesHeader,
  type InvoicesSearchParams,
} from "@/modules/invoices/server";

export const metadata: Metadata = invoicesPage.metadata;

/**
 * A3 Rechnungen (docs/specs/admin-app.md, A3, I1 and I2): the header with the summary's numbers, the tabs and the
 * search, then the list and beside it the detail of the invoice `?rechnung=` names (below 1024 px after the
 * list), each reading its own data. The recordings are held above both, so their answers outlive a failed read.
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
      <RecordingsProvider>
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start">
          <div className="min-w-0 flex-1">
            <InvoiceListRegion session={session} searchParams={searchParams} />
          </div>
          <InvoiceDetailRegion session={session} searchParams={searchParams} />
        </div>
      </RecordingsProvider>
    </>
  );
}

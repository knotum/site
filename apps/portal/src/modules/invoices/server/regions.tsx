import "server-only";

import { cache, Suspense } from "react";

import { RegionBoundary } from "@/components/layout/region-boundary";
import { invoices as copy } from "@/content/invoices";
import { HoldWritesOnAppear } from "@/lib/list-change";
import { apiFor, type Session } from "@/modules/auth/server";

import { DetailAside } from "../components/detail-aside";
import { InvoiceSearch, InvoiceTabs } from "../components/filters";
import { InvoiceDetail, TopupUsageBox } from "../components/invoice-detail";
import { InvoiceList } from "../components/invoice-list";
import { InvoiceRecordings } from "../components/invoice-recordings";
import { RecordingsElsewhere } from "../components/recordings-provider";
import {
  InvoiceSummaryLine,
  OpenInvoices,
  RefreshLine,
} from "../components/summary";
import { addressOf, invoicesHref } from "../model/address";
import type { InvoiceDetail as Invoice } from "../model/invoices";
import {
  readInvoiceDetail,
  readInvoices,
  readInvoiceSummary,
  readOverdueInvoices,
  readTopupUsage,
} from "./invoices";

/** A3's search parameters, as the page receives them. */
export type InvoicesSearchParams = Promise<
  Record<string, string | string[] | undefined>
>;

/** The summary feeds the header, the tabs and A2's box: one read per request. */
const summaryOf = cache((session: Session) =>
  readInvoiceSummary(apiFor(session)),
);

async function HeaderRead({ session }: { session: Session }) {
  const summary = await summaryOf(session);
  return (
    <>
      <InvoiceSummaryLine summary={summary} />
      <RefreshLine summary={summary} />
    </>
  );
}

/** The header's numbers and refresh time, from the summary; a failed read takes only this line down. */
export function InvoicesHeader({ session }: { session: Session }) {
  return (
    <RegionBoundary title={copy.header.title}>
      <Suspense fallback={null}>
        <HeaderRead session={session} />
      </Suspense>
    </RegionBoundary>
  );
}

async function FiltersRead({
  session,
  searchParams,
}: {
  session: Session;
  searchParams: InvoicesSearchParams;
}) {
  const [summary, address] = await Promise.all([
    summaryOf(session),
    searchParams.then(addressOf),
  ]);
  return <InvoiceTabs summary={summary} address={address} />;
}

async function SearchRead({
  searchParams,
}: {
  searchParams: InvoicesSearchParams;
}) {
  return <InvoiceSearch address={addressOf(await searchParams)} />;
}

/**
 * A3's tabs with the API's counts, and the search, which reads nothing and so stays when the counts fail.
 */
export function InvoiceFilters({
  session,
  searchParams,
}: {
  session: Session;
  searchParams: InvoicesSearchParams;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <RegionBoundary title={copy.tabs.label}>
        <Suspense fallback={null}>
          <FiltersRead session={session} searchParams={searchParams} />
        </Suspense>
      </RegionBoundary>
      <Suspense fallback={null}>
        <SearchRead searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function ListRead({
  session,
  searchParams,
}: {
  session: Session;
  searchParams: InvoicesSearchParams;
}) {
  const address = addressOf(await searchParams);
  const list = await readInvoices(apiFor(session), address);
  return <InvoiceList list={list} address={{ ...address, page: list.page }} />;
}

/**
 * A3's list (docs/specs/admin-app.md, I1), self-contained: one page of the tab's view, behind its own error
 * boundary and `Suspense`, so a failed read takes only this region down. Above it, how a recording went whose
 * invoice is not open.
 */
export function InvoiceListRegion({
  session,
  searchParams,
}: {
  session: Session;
  searchParams: InvoicesSearchParams;
}) {
  return (
    <>
      <RecordingsElsewhere />
      <RegionBoundary title={copy.list.title}>
        <Suspense fallback={null}>
          <ListRead session={session} searchParams={searchParams} />
        </Suspense>
      </RegionBoundary>
    </>
  );
}

async function OpenInvoicesRead({ session }: { session: Session }) {
  const [summary, overdue] = await Promise.all([
    summaryOf(session),
    readOverdueInvoices(apiFor(session)),
  ]);
  return <OpenInvoices summary={summary} overdue={overdue} />;
}

/** A2's box of open invoices (A2, Aside), self-contained like every region. */
export function OpenInvoicesRegion({ session }: { session: Session }) {
  return (
    <RegionBoundary title={copy.aside.title}>
      <Suspense fallback={null}>
        <OpenInvoicesRead session={session} />
      </Suspense>
    </RegionBoundary>
  );
}

async function TopupUsageRead({
  session,
  invoice,
}: {
  session: Session;
  invoice: Invoice;
}) {
  const usage = await readTopupUsage(apiFor(session), invoice);
  if (usage === null) return null;
  return (
    <>
      {/* The recordings below move down now. */}
      <HoldWritesOnAppear />
      <TopupUsageBox usage={usage} />
    </>
  );
}

/** A top-up's use, from its account: a failed read takes only this box down, the invoice stays. */
function TopupUsageRegion({
  session,
  invoice,
}: {
  session: Session;
  invoice: Invoice;
}) {
  return (
    <RegionBoundary title={copy.detail.usage.title}>
      <Suspense fallback={null}>
        <TopupUsageRead session={session} invoice={invoice} />
      </Suspense>
    </RegionBoundary>
  );
}

async function DetailRead({ session, id }: { session: Session; id: string }) {
  const read = await readInvoiceDetail(apiFor(session), id);
  if (!("invoice" in read)) return <InvoiceDetail read={read} />;
  const { invoice } = read;
  return (
    <InvoiceDetail
      read={read}
      usage={
        invoice.prepaidAccountId === null ? null : (
          <TopupUsageRegion session={session} invoice={invoice} />
        )
      }
      actions={
        <InvoiceRecordings
          invoice={{
            id: invoice.id,
            number: invoice.number,
            date: invoice.date,
            payerName: invoice.payerName,
            state: invoice.state,
            recordings: invoice.recordings,
            totalCents: invoice.totalCents,
            sevdeskTotalCents: invoice.sevdeskTotalCents,
          }}
        />
      }
    />
  );
}

async function AsideRead({
  session,
  searchParams,
}: {
  session: Session;
  searchParams: InvoicesSearchParams;
}) {
  const address = addressOf(await searchParams);
  if (address.invoice === undefined) return null;
  return (
    <DetailAside
      key={address.invoice}
      invoiceId={address.invoice}
      label={copy.detail.label}
      closeLabel={copy.detail.close}
      closeHref={invoicesHref({ ...address, invoice: undefined })}
    >
      <RegionBoundary title={copy.detail.label}>
        <Suspense fallback={null}>
          <DetailRead session={session} id={address.invoice} />
        </Suspense>
      </RegionBoundary>
    </DetailAside>
  );
}

/**
 * A3's aside (docs/specs/admin-app.md, A3, Detail; I2): the invoice `?rechnung=` names, beside the list, with its
 * own error boundary and `Suspense` inside the aside, so a failed read leaves the list and the way back to it.
 * Nothing without `?rechnung=`.
 */
export function InvoiceDetailRegion({
  session,
  searchParams,
}: {
  session: Session;
  searchParams: InvoicesSearchParams;
}) {
  return (
    <Suspense fallback={null}>
      <AsideRead session={session} searchParams={searchParams} />
    </Suspense>
  );
}

import "server-only";

import { cache, Suspense } from "react";

import { RegionBoundary } from "@/components/layout/region-boundary";
import { billing as copy } from "@/content/billing";
import { routes } from "@/lib/routes";
import { apiFor, type Session } from "@/modules/auth/server";

import {
  DeferredBlocks,
  ReadyBlocks,
  type PageHref,
} from "../components/block-lists";
import {
  CreateInvoiceButton,
  InvoiceCheckProvider,
} from "../components/invoice-check";
import { ReadyAside, SummaryLine } from "../components/summary";
import {
  PAGE_PARAMS,
  pageFromParam,
  READY_HEADING_ID,
  type BlockState,
} from "../model/blocks";
import { readBlocks, readBlockSummary } from "./blocks";

/** A2's search parameters, as the page receives them. */
export type BillingSearchParams = Promise<
  Record<string, string | string[] | undefined>
>;

/** The summary feeds the header and the aside: one read per request. */
const summaryOf = cache((session: Session) =>
  readBlockSummary(apiFor(session)),
);

/** The pages of A2's three block lists, from its address. */
async function pagesOf(searchParams: BillingSearchParams) {
  const params = await searchParams;
  const pages = {
    ready: pageFromParam(params[PAGE_PARAMS.ready]),
    blocked: pageFromParam(params[PAGE_PARAMS.blocked]),
    deferred: pageFromParam(params[PAGE_PARAMS.deferred]),
  } satisfies Record<BlockState, number>;
  /** The address of `state`'s page `page`, keeping the other lists' pages. */
  const href =
    (state: BlockState): PageHref =>
    (page) => {
      const query = new URLSearchParams();
      for (const [other, value] of Object.entries(pages)) {
        const shown = other === state ? page : value;
        if (shown > 1) {
          query.set(PAGE_PARAMS[other as BlockState], String(shown));
        }
      }
      const search = query.toString();
      return search
        ? `${routes.admin.billing}?${search}`
        : routes.admin.billing;
    };
  return { pages, href };
}

async function SummaryLineRead({ session }: { session: Session }) {
  return <SummaryLine summary={await summaryOf(session)} />;
}

/** The header's line of ready and deferred blocks, from the summary; a failed read takes only this line down. */
export function BlockSummaryLine({ session }: { session: Session }) {
  return (
    <RegionBoundary title={copy.header.title}>
      <Suspense fallback={null}>
        <SummaryLineRead session={session} />
      </Suspense>
    </RegionBoundary>
  );
}

async function ReadyAsideRead({ session }: { session: Session }) {
  return <ReadyAside summary={await summaryOf(session)} />;
}

/** The aside's ready sum and count (A2), self-contained like every region. */
export function ReadyAsideRegion({ session }: { session: Session }) {
  return (
    <RegionBoundary title={copy.aside.label}>
      <Suspense fallback={null}>
        <ReadyAsideRead session={session} />
      </Suspense>
    </RegionBoundary>
  );
}

async function ReadyBlocksRead({
  session,
  searchParams,
}: {
  session: Session;
  searchParams: BillingSearchParams;
}) {
  const { pages, href } = await pagesOf(searchParams);
  const api = apiFor(session);
  const [ready, blocked] = await Promise.all([
    readBlocks(api, "ready", pages.ready, { withRows: true }),
    readBlocks(api, "blocked", pages.blocked, { withRows: true }),
  ]);
  return (
    <ReadyBlocks
      ready={ready}
      blocked={blocked}
      readyHref={href("ready")}
      blockedHref={href("blocked")}
      readyActions={(block) => (
        <CreateInvoiceButton
          target={{
            lessonIds: block.lessonIds,
            totalCents: block.totalCents,
          }}
        />
      )}
    />
  );
}

/**
 * "Bereit" of A2 (docs/specs/admin-app.md, L4), self-contained: the ready and the blocked blocks with their rows,
 * behind its own error boundary and `Suspense`, so a failed read takes only this region down. Each ready block opens
 * the check (L5), whose dialog sits above the region's boundary: a create's outcome stays while its block leaves,
 * and also when reading "Bereit" again fails.
 */
export function ReadyBlocksRegion({
  session,
  searchParams,
}: {
  session: Session;
  searchParams: BillingSearchParams;
}) {
  return (
    <InvoiceCheckProvider fallbackFocusId={READY_HEADING_ID}>
      <RegionBoundary title={copy.ready.title}>
        <Suspense fallback={null}>
          <ReadyBlocksRead session={session} searchParams={searchParams} />
        </Suspense>
      </RegionBoundary>
    </InvoiceCheckProvider>
  );
}

async function DeferredBlocksRead({
  session,
  searchParams,
}: {
  session: Session;
  searchParams: BillingSearchParams;
}) {
  const { pages, href } = await pagesOf(searchParams);
  const deferred = await readBlocks(
    apiFor(session),
    "deferred",
    pages.deferred,
    { withRows: false },
  );
  return <DeferredBlocks deferred={deferred} href={href("deferred")} />;
}

/** "Zurückgestellt" of A2 (L4), self-contained; not rendered without a deferred block. */
export function DeferredBlocksRegion({
  session,
  searchParams,
}: {
  session: Session;
  searchParams: BillingSearchParams;
}) {
  return (
    <RegionBoundary title={copy.deferred.title}>
      <Suspense fallback={null}>
        <DeferredBlocksRead session={session} searchParams={searchParams} />
      </Suspense>
    </RegionBoundary>
  );
}

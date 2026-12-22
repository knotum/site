import "server-only";

import { cache, Suspense } from "react";

import { RegionBoundary } from "@/components/layout/region-boundary";
import { billing as copy } from "@/content/billing";
import { berlinToday } from "@/lib/format";
import { HoldWritesOnAppear } from "@/lib/list-change";
import { routes } from "@/lib/routes";
import { apiFor, type Session } from "@/modules/auth/server";

import {
  DeferredBlocks,
  READY_HEADING_ID,
  ReadyBlocks,
  type PageHref,
} from "../components/block-lists";
import { CreateAllButton, CreateAllProvider } from "../components/create-all";
import { DeferButton, ReleaseButton } from "../components/deferral";
import {
  CreateInvoiceButton,
  InvoiceCheckProvider,
} from "../components/invoice-check";
import { SettleButton, SettleProvider } from "../components/settle";
import { ReadyAside, SummaryLine } from "../components/summary";
import {
  PAGE_PARAMS,
  pageFromParam,
  type BlockState,
  type PayerBlock,
} from "../model/blocks";
import { readBlocks, readBlockSummary } from "./blocks";
import { deferralOffer } from "./deferral";
import { settleOffer } from "./settle";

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
  const summary = await summaryOf(session);
  return (
    <ReadyAside
      summary={summary}
      actions={summary.readyCount > 0 ? <CreateAllButton /> : null}
    />
  );
}

/**
 * The aside's ready sum and count (A2), self-contained like every region, with "Alle erstellen" while a block is
 * ready (L8), which creates drafts only until the send (I4). The run's dialog sits above the region's
 * boundary: its outcomes stay while the created blocks leave, and also when reading the aside again fails.
 */
export function ReadyAsideRegion({ session }: { session: Session }) {
  return (
    <CreateAllProvider fallbackFocusId={READY_HEADING_ID}>
      <RegionBoundary title={copy.aside.label}>
        <Suspense fallback={null}>
          <ReadyAsideRead session={session} />
        </Suspense>
      </RegionBoundary>
    </CreateAllProvider>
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
  // The choices are those of the Berlin day on the server when the page is read, never the browser's (L7).
  const today = berlinToday();
  const defer = (block: PayerBlock) => {
    const offer = deferralOffer(block, today);
    return offer === null ? null : (
      <DeferButton offer={offer} fallbackFocusId={READY_HEADING_ID} />
    );
  };
  return (
    <>
      {/* "Zurückgestellt" below, whose rows write, moves down now. */}
      <HoldWritesOnAppear />
      <ReadyBlocks
        ready={ready}
        blocked={blocked}
        readyHref={href("ready")}
        blockedHref={href("blocked")}
        readyActions={(block) => (
          <>
            {defer(block)}
            <CreateInvoiceButton
              target={{
                lessonIds: block.lessonIds,
                totalCents: block.totalCents,
              }}
            />
          </>
        )}
        blockedActions={(block) => {
          const settle = settleOffer(block);
          return (
            <>
              {defer(block)}
              {settle === null ? null : <SettleButton offer={settle} />}
            </>
          );
        }}
      />
    </>
  );
}

/**
 * "Bereit" of A2 (docs/specs/admin-app.md, L4), self-contained: the ready and the blocked blocks with their rows,
 * behind its own error boundary and `Suspense`, so a failed read takes only this region down. Each block with a
 * payer offers "Zurückstellen" (L7); each prepaid block "Mit Vorkasse verrechnen" (L11); each ready block opens the
 * check (L5). The check's and the settle's dialogs sit above the region's boundary: an outcome stays while its
 * block leaves, and also when reading "Bereit" again fails.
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
      <SettleProvider fallbackFocusId={READY_HEADING_ID}>
        <RegionBoundary title={copy.ready.title}>
          <Suspense fallback={null}>
            <ReadyBlocksRead session={session} searchParams={searchParams} />
          </Suspense>
        </RegionBoundary>
      </SettleProvider>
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
  return (
    <DeferredBlocks
      deferred={deferred}
      href={href("deferred")}
      actions={(block) =>
        block.payerId === null ? null : (
          <ReleaseButton
            partyId={block.payerId}
            fallbackFocusId={READY_HEADING_ID}
          />
        )
      }
    />
  );
}

/** "Zurückgestellt" of A2 (L4), self-contained; not rendered without a deferred block. "Jetzt abrechnen" is L7's. */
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

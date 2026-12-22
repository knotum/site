import type { Metadata } from "next";

import { Heading } from "@knotum/ui/typography/heading";
import { billingPage } from "@/content/admin";
import { requireSession } from "@/modules/auth/server";
import {
  BlockSummaryLine,
  DeferredBlocksRegion,
  READY_HEADING_ID,
  ReadyAsideRegion,
  ReadyBlocksRegion,
  type BillingSearchParams,
} from "@/modules/billing/server";
import { CalendarEventsRegion } from "@/modules/calendar/server";
import { OpenInvoicesRegion } from "@/modules/invoices/server";
import {
  ConfirmOutcomeProvider,
  NOT_CONFIRMED_HEADING_ID,
  RecordCancellationProvider,
} from "@/modules/lessons";
import { AddLessonAction, NotConfirmedRegion } from "@/modules/lessons/server";

export const metadata: Metadata = billingPage.metadata;

/**
 * A2 Abrechnen (docs/specs/admin-app.md, A2): the header with the summary's numbers and "Termin eintragen", then
 * its regions in the mockup's order beside the aside, each reading its own data.
 */
export default async function BillingPage({
  searchParams,
}: {
  searchParams: BillingSearchParams;
}) {
  const session = await requireSession({ role: "admin" });
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <Heading as="h1" size="h4">
            {billingPage.title}
          </Heading>
          <BlockSummaryLine session={session} />
        </div>
        <AddLessonAction session={session} />
      </div>
      <div className="flex flex-col gap-5 xl:flex-row xl:items-start">
        <div className="flex min-w-0 flex-1 flex-col gap-5">
          <CalendarEventsRegion session={session} />
          {/* B4's dialog and how the rows' writes ended sit above both lists a lesson may leave (L1, L2, L6). */}
          <RecordCancellationProvider fallbackFocusId={READY_HEADING_ID}>
            <ConfirmOutcomeProvider
              headingId={NOT_CONFIRMED_HEADING_ID}
              fallbackFocusId={READY_HEADING_ID}
            >
              <NotConfirmedRegion session={session} />
              <ReadyBlocksRegion
                session={session}
                searchParams={searchParams}
              />
            </ConfirmOutcomeProvider>
          </RecordCancellationProvider>
          <DeferredBlocksRegion session={session} searchParams={searchParams} />
        </div>
        <aside
          aria-label={billingPage.aside}
          className="flex flex-col gap-5 xl:w-72 xl:shrink-0"
        >
          <ReadyAsideRegion session={session} />
          <OpenInvoicesRegion session={session} />
        </aside>
      </div>
    </>
  );
}

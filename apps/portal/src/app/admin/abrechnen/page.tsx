import type { Metadata } from "next";
import { Suspense } from "react";

import { Heading } from "@knotum/ui/typography/heading";
import { billingPage } from "@/content/admin";
import { calendarEvents } from "@/content/calendar-events";
import { CalendarEventsRegion } from "@/modules/calendar/server";
import { requireSession } from "@/modules/auth/server";

import { RegionBoundary } from "./_components/region-boundary";

export const metadata: Metadata = billingPage.metadata;

/** A2 Abrechnen (docs/specs/admin-app.md): each region reads on its own, behind its own boundary. */
export default async function BillingPage() {
  const session = await requireSession({ role: "admin" });
  return (
    <div className="flex flex-col gap-5">
      <Heading as="h1" size="h4">
        {billingPage.title}
      </Heading>
      <RegionBoundary
        message={calendarEvents.failed}
        retryLabel={calendarEvents.retry}
      >
        <Suspense fallback={null}>
          <CalendarEventsRegion session={session} />
        </Suspense>
      </RegionBoundary>
    </div>
  );
}

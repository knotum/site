import type { Metadata } from "next";

import { Heading } from "@knotum/ui/typography/heading";
import { billingPage } from "@/content/admin";
import { requireSession } from "@/modules/auth/server";
import { CalendarEventsRegion } from "@/modules/calendar/server";
import { NotConfirmedRegion } from "@/modules/lessons/server";

export const metadata: Metadata = billingPage.metadata;

/** A2 Abrechnen (docs/specs/admin-app.md, A2): its regions, each reading its own data. */
export default async function BillingPage() {
  const session = await requireSession({ role: "admin" });
  return (
    <>
      <Heading as="h1" size="h4">
        {billingPage.title}
      </Heading>
      <CalendarEventsRegion session={session} />
      <NotConfirmedRegion session={session} />
    </>
  );
}

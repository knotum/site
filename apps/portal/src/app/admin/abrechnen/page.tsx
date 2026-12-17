import type { Metadata } from "next";

import { Heading } from "@knotum/ui/typography/heading";
import { billingPage } from "@/content/admin";
import { requireSession } from "@/modules/auth/server";
import { CalendarEventsRegion } from "@/modules/calendar/server";
import { AddLessonAction, NotConfirmedRegion } from "@/modules/lessons/server";

export const metadata: Metadata = billingPage.metadata;

/** A2 Abrechnen (docs/specs/admin-app.md, A2): its header with "Termin eintragen", then its regions. */
export default async function BillingPage() {
  const session = await requireSession({ role: "admin" });
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Heading as="h1" size="h4">
          {billingPage.title}
        </Heading>
        <AddLessonAction session={session} />
      </div>
      <CalendarEventsRegion session={session} />
      <NotConfirmedRegion session={session} />
    </>
  );
}

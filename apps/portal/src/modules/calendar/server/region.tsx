import "server-only";

import { Suspense } from "react";

import { RegionBoundary } from "@/components/layout/region-boundary";
import { calendarEvents as copy } from "@/content/calendar-events";
import { apiFor, type Session } from "@/modules/auth/server";

import { CalendarEvents } from "../components/calendar-events";
import { readCalendarEvents } from "./events";

async function CalendarEventsRead({ session }: { session: Session }) {
  return <CalendarEvents {...await readCalendarEvents(apiFor(session))} />;
}

/**
 * A2's region above "Noch nicht bestätigt" (docs/specs/admin-app.md, L10), self-contained: the calendar's
 * occurrences without a lesson, and those whose lesson's appointment changed or vanished, from
 * `GET /billing/calendar/events`, behind its own error boundary and `Suspense`, so a failed read takes only this
 * region down.
 */
export function CalendarEventsRegion({ session }: { session: Session }) {
  return (
    <RegionBoundary title={copy.title}>
      <Suspense fallback={null}>
        <CalendarEventsRead session={session} />
      </Suspense>
    </RegionBoundary>
  );
}

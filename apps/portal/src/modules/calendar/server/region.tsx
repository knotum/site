import "server-only";

import { Suspense } from "react";

import { Card } from "@knotum/ui/primitives/card";
import { Heading } from "@knotum/ui/typography/heading";
import { Text } from "@knotum/ui/typography/text";
import { RegionBoundary } from "@/components/layout/region-boundary";
import { calendarEvents as copy } from "@/content/calendar-events";
import { apiFor, type Session } from "@/modules/auth/server";

import { EventRow } from "../components/event-row";
import { readCalendarEvents } from "./events";

const HEADING_ID = "calendar-events-heading";

async function CalendarEventsRead({ session }: { session: Session }) {
  const { total, rows, options } = await readCalendarEvents(apiFor(session));
  // An empty region is not rendered (docs/specs/admin-app.md, A2, Regions).
  if (total === 0) return null;
  return (
    <Card asChild surface="flat">
      <section aria-labelledby={HEADING_ID} className="flex flex-col px-5 pt-2">
        <div className="flex items-baseline justify-between gap-3 py-2">
          <Heading as="h2" size="title" id={HEADING_ID}>
            {copy.title}
          </Heading>
          <Text as="span" size="small" tone="muted" className="font-semibold">
            {total}
          </Text>
        </div>
        <ul>
          {rows.map((row) => (
            <li key={row.id}>
              <EventRow row={row} options={options} />
            </li>
          ))}
        </ul>
      </section>
    </Card>
  );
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

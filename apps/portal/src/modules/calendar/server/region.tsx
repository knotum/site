import "server-only";

import { Heading } from "@knotum/ui/typography/heading";
import { Text } from "@knotum/ui/typography/text";
import { calendarEvents as copy } from "@/content/calendar-events";
import { apiFor, type Session } from "@/modules/auth/server";

import { EventRow } from "../components/event-row";
import { readCalendarEvents } from "./events";

const HEADING_ID = "calendar-events-heading";

/**
 * A2's region above "Noch nicht bestätigt" (docs/specs/admin-app.md, L10): the calendar's occurrences without a
 * lesson, and those whose lesson's appointment changed or vanished, from `GET /billing/calendar/events`. Not
 * rendered while the API lists none; a failed read throws to the region's boundary.
 */
export async function CalendarEventsRegion({ session }: { session: Session }) {
  const { total, rows, options } = await readCalendarEvents(apiFor(session));
  if (total === 0) return null;
  return (
    <section
      aria-labelledby={HEADING_ID}
      className="rounded-2xl border border-line bg-surface px-5 pt-3 pb-1"
    >
      <div className="flex items-baseline justify-between gap-4 pb-2">
        <Heading as="h2" size="title" wrap="normal" id={HEADING_ID}>
          {copy.title}
        </Heading>
        <Text as="span" size="small" tone="muted" className="tabular-nums">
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
  );
}

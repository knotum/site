"use client";

import { useState } from "react";

import { Card } from "@knotum/ui/primitives/card";
import { Heading } from "@knotum/ui/typography/heading";
import { Text } from "@knotum/ui/typography/text";
import { calendarEvents as copy } from "@/content/calendar-events";
import { useRowList } from "@/lib/list-change";

import type { CalendarEventsView, EventRow as Row } from "../model/event";
import { EventRow } from "./event-row";

const HEADING_ID = "calendar-events-heading";

/**
 * "Aus dem Kalender": the API's count, one row per occurrence and a status line for the answer of a write whose
 * row has left: a refusal that says the row was stale would otherwise look like a success. An empty region is not
 * rendered (docs/specs/admin-app.md, A2, Regions) unless it still has such an answer to show.
 */
export function CalendarEvents({ total, rows, options }: CalendarEventsView) {
  const list = useRowList(rows.map(({ id }) => id));
  /** The last write's message with its row; the row itself shows it while it is listed. */
  const [answer, setAnswer] = useState<{ row: Row; message: string }>();
  const orphan =
    answer && !rows.some(({ id }) => id === answer.row.id) ? answer : undefined;

  if (total === 0 && orphan === undefined) return null;
  return (
    <Card asChild surface="flat">
      <section aria-labelledby={HEADING_ID} className="flex flex-col px-5 pt-2">
        <div className="flex items-baseline justify-between gap-3 py-2">
          <Heading as="h2" size="title" id={HEADING_ID}>
            {copy.title}
          </Heading>
          <Text
            as="span"
            role="status"
            aria-label={copy.count.replace("{count}", String(total))}
            size="small"
            tone="muted"
            className="font-semibold"
          >
            {total}
          </Text>
        </div>
        <div role="status">
          {orphan ? (
            <Text
              size="small"
              tone="inherit"
              className="pb-3 font-semibold text-on-status-critical"
            >
              {[orphan.row.day, orphan.row.time, orphan.row.name]
                .filter(Boolean)
                .join(" · ")}
              : {orphan.message}
            </Text>
          ) : null}
        </div>
        <ul {...list}>
          {rows.map((row) => (
            <EventRow
              key={row.id}
              row={row}
              options={options}
              onAnswer={(message) =>
                setAnswer(message === undefined ? undefined : { row, message })
              }
            />
          ))}
        </ul>
      </section>
    </Card>
  );
}

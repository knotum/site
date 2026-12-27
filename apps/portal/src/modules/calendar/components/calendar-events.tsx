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
 * "Aus dem Kalender": the API's count, one row per occurrence and a status line for each answer of a write whose
 * row has left: a refusal that says the row was stale would otherwise look like a success. An empty region is not
 * rendered (docs/specs/admin-app.md, A2, Regions) unless it still has such an answer to show.
 */
export function CalendarEvents({ total, rows, options }: CalendarEventsView) {
  /** The messages since the last write began, each with its row; the row itself shows it while it is listed. */
  const [answers, setAnswers] = useState<{ row: Row; message: string }[]>([]);
  const orphans = answers.filter(
    (answer) => !rows.some(({ id }) => id === answer.row.id),
  );
  // A status line that comes or goes moves the rows as well.
  const list = useRowList([
    ...rows.map(({ id }) => id),
    "status",
    ...orphans.map(({ row }) => row.id),
  ]);

  if (total === 0 && orphans.length === 0) return null;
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
          {orphans.map(({ row, message }) => (
            <Text
              key={row.id}
              size="small"
              tone="inherit"
              className="pb-3 font-semibold text-on-status-critical"
            >
              {[row.day, row.time, row.name].filter(Boolean).join(" · ")}:{" "}
              {message}
            </Text>
          ))}
        </div>
        <ul {...list}>
          {rows.map((row) => (
            <EventRow
              key={row.id}
              row={row}
              options={options}
              onAnswer={(message) =>
                setAnswers((earlier) =>
                  message === undefined ? [] : [...earlier, { row, message }],
                )
              }
            />
          ))}
        </ul>
      </section>
    </Card>
  );
}

"use client";

import { useEffect, useRef } from "react";

import { Card } from "@knotum/ui/primitives/card";
import { Heading } from "@knotum/ui/typography/heading";
import { Text } from "@knotum/ui/typography/text";
import { notConfirmed } from "@/content/lessons";

import {
  NOT_CONFIRMED_HEADING_ID as HEADING_ID,
  type NotConfirmedList,
} from "../model/not-confirmed";
import { NotConfirmedRow } from "./not-confirmed-row";

/**
 * "Noch nicht bestätigt": the API's count and one row per lesson (docs/specs/admin-app.md, A2). When the row that
 * held focus leaves, focus moves to the first outcome of the row now in its place (or of the last row).
 */
export function NotConfirmedLessons({ total, lessons }: NotConfirmedList) {
  const list = useRef<HTMLUListElement>(null);
  /** The index of the row that last held focus, while focus is in the list. */
  const focusedRow = useRef<number | undefined>(undefined);
  const rows = lessons.map((lesson) => `${lesson.id}:${lesson.minutes}`);
  const rowKeys = rows.join();

  useEffect(() => {
    const index = focusedRow.current;
    const active = document.activeElement;
    if (index === undefined || (active !== null && active !== document.body)) {
      return;
    }
    const items = list.current?.children ?? [];
    const target = items[Math.min(index, items.length - 1)];
    target?.querySelector<HTMLButtonElement>('button[type="submit"]')?.focus();
  }, [rowKeys]);

  return (
    <Card asChild surface="flat">
      <section aria-labelledby={HEADING_ID} className="flex flex-col px-5 pt-2">
        <div className="flex items-baseline justify-between gap-3 py-2">
          <Heading as="h2" size="title" id={HEADING_ID} tabIndex={-1}>
            {notConfirmed.title}
          </Heading>
          <Text
            as="span"
            role="status"
            aria-label={notConfirmed.count.replace("{count}", String(total))}
            size="small"
            tone="muted"
            className="font-semibold"
          >
            {total}
          </Text>
        </div>
        <ul
          ref={list}
          onFocus={(event) => {
            const row = (event.target as Element).closest("li");
            focusedRow.current = row
              ? Array.prototype.indexOf.call(list.current?.children, row)
              : undefined;
          }}
          onBlur={(event) => {
            // Focus moved elsewhere on purpose: forget the row. A row that leaves blurs to nothing.
            if (event.relatedTarget !== null) focusedRow.current = undefined;
          }}
          className="flex flex-col divide-y divide-line border-t border-line"
        >
          {lessons.map((lesson, index) => (
            // Keyed by lesson and minutes: a re-read with other minutes starts the row's chips afresh.
            <NotConfirmedRow
              key={rows[index]}
              lesson={lesson}
              listHeadingId={HEADING_ID}
            />
          ))}
        </ul>
      </section>
    </Card>
  );
}

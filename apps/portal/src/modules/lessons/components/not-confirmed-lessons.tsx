"use client";

import { Card } from "@knotum/ui/primitives/card";
import { Heading } from "@knotum/ui/typography/heading";
import { Text } from "@knotum/ui/typography/text";
import { notConfirmed } from "@/content/lessons";
import { useRowList } from "@/lib/list-change";

import {
  NOT_CONFIRMED_HEADING_ID as HEADING_ID,
  type NotConfirmedList,
} from "../model/not-confirmed";
import { NotConfirmedRow } from "./not-confirmed-row";

/** "Noch nicht bestätigt": the API's count and one row per lesson (docs/specs/admin-app.md, A2). */
export function NotConfirmedLessons({ total, lessons }: NotConfirmedList) {
  const rows = lessons.map((lesson) => `${lesson.id}:${lesson.minutes}`);
  const list = useRowList(rows);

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
          {...list}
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

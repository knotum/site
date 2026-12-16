import { Card } from "@knotum/ui/primitives/card";
import { Heading } from "@knotum/ui/typography/heading";
import { Text } from "@knotum/ui/typography/text";
import { notConfirmed } from "@/content/lessons";

import type { NotConfirmedList } from "../model/not-confirmed";
import { NotConfirmedRow } from "./not-confirmed-row";

const HEADING_ID = "not-confirmed-heading";

/** "Noch nicht bestätigt": the API's count and one row per lesson (docs/specs/admin-app.md, A2). */
export function NotConfirmedLessons({ total, lessons }: NotConfirmedList) {
  return (
    <Card asChild surface="flat">
      <section aria-labelledby={HEADING_ID} className="flex flex-col px-5 pt-2">
        <div className="flex items-baseline justify-between gap-3 py-2">
          <Heading as="h2" size="title" id={HEADING_ID}>
            {notConfirmed.title}
          </Heading>
          <Text as="span" size="small" tone="muted" className="font-semibold">
            {total}
          </Text>
        </div>
        <ul className="flex flex-col divide-y divide-line border-t border-line">
          {lessons.map((lesson) => (
            <NotConfirmedRow key={lesson.id} lesson={lesson} />
          ))}
        </ul>
      </section>
    </Card>
  );
}

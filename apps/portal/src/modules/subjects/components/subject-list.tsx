"use client";

import { useState } from "react";

import { Card } from "@knotum/ui/primitives/card";
import { Text } from "@knotum/ui/typography/text";
import { subjects as copy } from "@/content/subjects";
import { useRowList } from "@/lib/list-change";

import type {
  SubjectRow as SubjectRowData,
  SubjectsView,
} from "../model/subject";
import { Problem } from "./problem";
import { SubjectRow } from "./subject-row";

/**
 * The CRM's subjects by title, each with its sevDesk part. Without sevDesk's parts the list
 * still shows and says why nothing can be linked (docs/specs/admin-app.md, L12). The last write's message stands on its
 * row, or above the list once that row left.
 */
export function SubjectList({ rows, parts }: SubjectsView) {
  const [answer, setAnswer] = useState<{
    row: SubjectRowData;
    message: string;
  }>();
  const orphan = answer && !rows.some(({ id }) => id === answer.row.id);
  const list = useRowList([
    ...rows.map(({ id }) => String(id)),
    orphan ? "answer" : "",
  ]);
  return (
    <Card asChild surface="flat">
      <section aria-label={copy.title} className="flex flex-col px-5 py-2">
        {parts === null ? (
          <Text role="status" size="small" className="py-3 font-semibold">
            {copy.partsFailed}
          </Text>
        ) : null}
        {orphan ? (
          <div className="py-3">
            <Problem message={`${answer.row.title}: ${answer.message}`} />
          </div>
        ) : null}
        {rows.length === 0 ? (
          <Text size="small" tone="muted" className="py-3">
            {copy.empty}
          </Text>
        ) : (
          <ul {...list}>
            {rows.map((row) => (
              <SubjectRow
                key={row.id}
                row={row}
                parts={parts}
                message={answer?.row.id === row.id ? answer.message : undefined}
                onAnswer={(of, message) =>
                  setAnswer(
                    message === undefined ? undefined : { row: of, message },
                  )
                }
              />
            ))}
          </ul>
        )}
      </section>
    </Card>
  );
}

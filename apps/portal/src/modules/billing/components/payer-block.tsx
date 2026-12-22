import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@knotum/ui/data/table";
import { Card } from "@knotum/ui/primitives/card";
import { Tag } from "@knotum/ui/primitives/tag";
import { Heading } from "@knotum/ui/typography/heading";
import { Text } from "@knotum/ui/typography/text";
import { billing as copy } from "@/content/billing";
import { formatCents } from "@/lib/format";
import { EditLessonPopover } from "@/modules/lessons";

import {
  READY_HEADING_ID,
  UNKNOWN_CODE,
  type BlockRow,
  type Mark,
  type PayerBlock,
} from "../model/blocks";

/**
 * The columns of a block's rows, left to right, with their alignment. The cancellation chip stands in the duration's
 * column, between it and the amount as in the mockup: with a column of its own, names and amounts are cut at 1280 px.
 */
const COLUMNS = [
  ["day", "start"],
  ["time", "start"],
  ["student", "start"],
  ["subject", "start"],
  ["minutes", "start"],
  ["amount", "end"],
] as const satisfies readonly (readonly [
  keyof typeof copy.columns,
  "start" | "end",
])[];

/** A label of a code the API sent, or the generic mark for one without a label here. */
export function labelOf<Code extends string>(
  labels: Readonly<Record<Code, string | null>>,
  code: Mark<Code>,
): string | null {
  return code === UNKNOWN_CODE ? copy.unknownCode : labels[code as Code];
}

/** A block's title: its payer, or for a block without one its students (A2). */
export function blockTitle(block: PayerBlock): string {
  return block.payerName ?? block.students.join(", ");
}

/**
 * The API's marks of a block: its route, the payer's deferral on a blocked block, its blockers and warnings. A
 * deferred block shows them too: its blockers wait until the deferral ends.
 */
export function BlockMarks({ block }: { block: PayerBlock }) {
  const route = labelOf(copy.routes, block.route);
  const deferred =
    block.state !== "deferred" && block.deferredUntil !== null
      ? copy.block.deferredMark.replace("{date}", block.deferredUntil)
      : null;
  if (
    route === null &&
    deferred === null &&
    block.blockers.length === 0 &&
    block.warnings.length === 0
  ) {
    return null;
  }
  return (
    <ul aria-label={copy.block.marks} className="flex flex-wrap gap-1.5">
      {route === null ? null : (
        <li>
          <Tag tone="neutral">{route}</Tag>
        </li>
      )}
      {deferred === null ? null : (
        <li>
          <Tag tone="neutral">{deferred}</Tag>
        </li>
      )}
      {block.blockers.map((code) => (
        <li key={code}>
          <Tag tone="critical">{labelOf(copy.blockers, code)}</Tag>
        </li>
      ))}
      {block.warnings.map((code) => (
        <li key={code}>
          <Tag tone="caution">{labelOf(copy.warnings, code)}</Tag>
        </li>
      ))}
    </ul>
  );
}

/**
 * One open lesson. Its student's name opens the popover "Termin bearbeiten" (L2), whose trigger also names the day
 * and time for screen readers; a row of a `payer_missing` block offers "Neu ermitteln" there. The popover renders
 * in place, so the name's cell does not truncate: only the name does, with its tooltip on the name alone.
 */
function Row({ row, resolvePayer }: { row: BlockRow; resolvePayer: boolean }) {
  return (
    <TableRow>
      <TableCell numeric>{row.day}</TableCell>
      <TableCell numeric>{row.time}</TableCell>
      <TableCell>
        <EditLessonPopover
          lesson={row.edit}
          resolvePayer={resolvePayer}
          listHeadingId={READY_HEADING_ID}
          className="max-w-full"
        >
          <span className="truncate" title={row.studentName}>
            {row.studentName}
          </span>
          <span className="sr-only">
            , {row.day}, {row.time}
          </span>
        </EditLessonPopover>
      </TableCell>
      <TableCell truncate title={row.subject}>
        {row.subject}
      </TableCell>
      <TableCell numeric>
        {copy.minutes.replace("{minutes}", String(row.minutes))}
        {row.plannedMinutes === null ? null : (
          <Text as="span" size="caption" tone="muted" className="block">
            {copy.planned.replace("{minutes}", String(row.plannedMinutes))}
          </Text>
        )}
        {row.cancellation === null ? null : (
          <span className="block pt-1">
            <Tag tone="caution">{copy.cancellation[row.cancellation]}</Tag>
          </span>
        )}
      </TableCell>
      <TableCell numeric align="end">
        {formatCents(row.amountCents)}
      </TableCell>
    </TableRow>
  );
}

/**
 * One block of "Bereit": payer, students, the API's marks, the block's sum (`total_cents`, never its rows added
 * up, AD-03) and its open lessons. `actions` is where the block's buttons go ("Zurückstellen", L7; "Rechnung
 * erstellen", L5; the manual and prepaid actions, L11); a row opens L2's popover.
 */
export function PayerBlockCard({
  block,
  actions,
}: {
  block: PayerBlock;
  actions?: React.ReactNode;
}) {
  const headingId = `block-${block.lessonIds[0]}`;
  const title = blockTitle(block);
  return (
    <Card asChild surface="flat">
      <section aria-labelledby={headingId} className="flex flex-col pt-4">
        <div className="flex flex-wrap items-start justify-between gap-3 px-4 pb-3">
          <div className="flex min-w-0 flex-col gap-1.5">
            <Heading as="h3" size="card-title-sm" id={headingId}>
              {title}
            </Heading>
            {block.payerName === null ? null : (
              <Text size="caption" tone="muted">
                {block.students.join(", ")}
              </Text>
            )}
            <BlockMarks block={block} />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Text size="small" className="font-semibold tabular-nums">
              <span className="sr-only">{copy.block.sum} </span>
              {formatCents(block.totalCents)}
            </Text>
            {actions}
          </div>
        </div>
        <Table
          label={`${title}: ${copy.block.lessons(block.lessonCount)}`}
          columns={["md", "lg", "fill", "md", "xl", "md"]}
          className="min-w-160 border-t border-line"
        >
          {/* The header row stays in the table's layout, so every browser ties the cells to their column; only
              its text is hidden, as the mockup shows no column titles. */}
          <TableHead className="border-0 bg-transparent">
            <TableRow>
              {COLUMNS.map(([key, align]) => (
                <TableHeader
                  key={key}
                  align={align}
                  className="p-0 first:p-0 last:p-0"
                >
                  <span className="sr-only">{copy.columns[key]}</span>
                </TableHeader>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {block.rows.map((row) => (
              <Row
                key={row.id}
                row={row}
                resolvePayer={block.blockers.includes("payer_missing")}
              />
            ))}
          </TableBody>
        </Table>
      </section>
    </Card>
  );
}

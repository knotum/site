import { Fragment } from "react";

import { Pager } from "@knotum/ui/data/pager";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@knotum/ui/data/table";
import { TextLink } from "@knotum/ui/primitives/link";
import { Tag } from "@knotum/ui/primitives/tag";
import { Text } from "@knotum/ui/typography/text";
import { invoices as copy } from "@/content/invoices";
import { formatCents } from "@/lib/format";

import {
  invoiceHref,
  pageHref,
  searchOf,
  type InvoiceAddress,
} from "../model/address";
import {
  INVOICES_PER_PAGE,
  UNKNOWN_CODE,
  type DisplayState,
  type InvoicePage,
  type InvoiceRow,
  type Mark,
} from "../model/invoices";
import { PagedList } from "./paged-list";

type TagProps = React.ComponentProps<typeof Tag>;

/** The status tones of A3 (U1): each display state's chip; a state without a label is neutral. */
const STATE_TONES = {
  paid: { tone: "positive" },
  partly_paid: { tone: "caution" },
  needs_check: { tone: "caution" },
  pending: { tone: "caution" },
  unknown: { tone: "caution" },
  overdue: { tone: "critical" },
  failed: { tone: "critical" },
  open: { tone: "outline" },
  draft: { tone: "neutral" },
  cancelled: { tone: "neutral", struck: true },
  discarded: { tone: "neutral", struck: true },
} as const satisfies Record<DisplayState, Pick<TagProps, "tone" | "struck">>;

/** The chip of an invoice's display state, as the API sent it. */
export function StateTag({ state }: { state: Mark<DisplayState> }) {
  if (state === UNKNOWN_CODE) {
    return <Tag tone="neutral">{copy.unknownCode}</Tag>;
  }
  return <Tag {...STATE_TONES[state]}>{copy.states[state]}</Tag>;
}

/** The state chip and the API's flags beside it. */
function StatusCell({ row }: { row: InvoiceRow }) {
  return (
    <div className="flex flex-wrap gap-1">
      <StateTag state={row.state} />
      {row.flags.length > 0 ? (
        <ul aria-label={copy.marks.label} className="flex flex-wrap gap-1">
          {row.flags.map((flag) => (
            <li key={flag}>
              <Tag tone="caution">{copy.marks[flag]}</Tag>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

/**
 * The recipient and, below it, a mark of its kind: "Vorkasse" for a top-up. Beside it, the mark would cut the name.
 * Below 1280 px the column is narrow, so a long name wraps instead of being cut.
 */
function RecipientCell({ row }: { row: InvoiceRow }) {
  // A kind without a label is the generic mark, neutral like an unknown state.
  const kind =
    row.kind === UNKNOWN_CODE
      ? { label: copy.unknownCode, tone: "neutral" as const }
      : { label: copy.kinds[row.kind], tone: "info" as const };
  return (
    <TableCell>
      <div className="flex min-w-0 flex-col items-start gap-1">
        <span
          className="max-w-full truncate font-semibold max-xl:whitespace-normal"
          title={row.payerName}
        >
          {row.payerName}
        </span>
        {kind.label === null ? null : (
          <>
            {" "}
            <Tag tone={kind.tone}>{kind.label}</Tag>
          </>
        )}
      </div>
    </TableCell>
  );
}

/** An invoice number that may wrap after its hyphens, so a long one never runs into the next column. */
function InvoiceNumber({ number }: { number: string }) {
  return number.split(/(?<=-)/).map((part, index) => (
    <Fragment key={index}>
      {index === 0 ? null : <wbr />}
      {part}
    </Fragment>
  ));
}

/** The columns left to right: width and alignment. */
const COLUMNS = [
  ["status", "2xl", "start"],
  ["number", "xl", "start"],
  ["date", "md", "start"],
  ["recipient", "fill", "start"],
  ["lessons", "sm", "end"],
  ["due", "md", "start"],
  ["amount", "lg", "end"],
] as const satisfies readonly (readonly [
  keyof typeof copy.columns,
  React.ComponentProps<typeof Table>["columns"][number],
  "start" | "end",
])[];

function InvoiceTableRow({
  row,
  address,
}: {
  row: InvoiceRow;
  address: InvoiceAddress;
}) {
  return (
    <TableRow current={row.id === address.invoice}>
      <TableCell>
        <StatusCell row={row} />
      </TableCell>
      <TableCell className="font-semibold tabular-nums">
        <TextLink
          variant="underline"
          href={invoiceHref(address, row.id)}
          aria-label={
            row.number === null
              ? copy.noNumber
                  .replace("{payer}", row.payerName)
                  .replace("{date}", row.date)
              : undefined
          }
        >
          {row.number === null ? "–" : <InvoiceNumber number={row.number} />}
        </TextLink>
      </TableCell>
      <TableCell numeric>{row.date}</TableCell>
      <RecipientCell row={row} />
      <TableCell numeric align="end">
        {row.topupMinutes === null
          ? row.lessonCount
          : copy.minutes.replace("{minutes}", String(row.topupMinutes))}
      </TableCell>
      <TableCell numeric>{row.due ?? "–"}</TableCell>
      <TableCell numeric align="end" className="font-semibold">
        {formatCents(row.totalCents)}
      </TableCell>
    </TableRow>
  );
}

/**
 * A3's list (docs/specs/admin-app.md, A3 and I1): one page of the tab's view with its rows as the API sent them,
 * newest first, and the pager at the bottom, which reads the API's `total`. The number links to the invoice's
 * detail (`?rechnung=`, I2); its row is `aria-current`.
 */
export function InvoiceList({
  list,
  address,
}: {
  list: InvoicePage;
  address: InvoiceAddress;
}) {
  return (
    <PagedList
      label={copy.list.title}
      page={list.page}
      pager={
        // No bar without an invoice: the pager shows none then.
        <Pager
          page={list.page}
          pageSize={INVOICES_PER_PAGE}
          total={list.total}
          href={pageHref(address)}
          labels={copy.pager}
          className="border-t border-line"
        />
      }
    >
      {list.total === 0 ? (
        <Text size="small" tone="muted" className="px-5 py-4">
          {searchOf(address.q) === undefined
            ? copy.list.empty
            : copy.list.noHits}
        </Text>
      ) : (
        <Table
          label={copy.list.title}
          columns={COLUMNS.map(([, width]) => width)}
        >
          <TableHead>
            <TableRow>
              {COLUMNS.map(([name, , align]) => (
                <TableHeader key={name} align={align}>
                  {copy.columns[name]}
                </TableHeader>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {list.rows.map((row) => (
              <InvoiceTableRow key={row.id} row={row} address={address} />
            ))}
          </TableBody>
        </Table>
      )}
    </PagedList>
  );
}

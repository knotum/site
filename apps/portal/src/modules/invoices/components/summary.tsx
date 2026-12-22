import { Card } from "@knotum/ui/primitives/card";
import { ArrowLink } from "@knotum/ui/primitives/link";
import { Text } from "@knotum/ui/typography/text";
import { invoices as copy } from "@/content/invoices";
import { formatCents } from "@/lib/format";
import { routes } from "@/lib/routes";

import type { InvoiceRow, InvoiceSummary } from "../model/invoices";
import { StateTag } from "./invoice-list";

const count = (template: string, value: number) =>
  template.replace("{count}", String(value));

/**
 * The line beside A3's title (docs/specs/admin-app.md, A3, Header): the API's counts of the views `open` and
 * `overdue` and its open sum.
 */
export function InvoiceSummaryLine({ summary }: { summary: InvoiceSummary }) {
  return (
    <Text size="small" tone="muted" className="tabular-nums">
      <strong className="font-semibold text-ink">
        {count(copy.header.open, summary.counts.open)}
      </strong>
      {" · "}
      {formatCents(summary.openCents)}
      {" · "}
      <span className="font-semibold text-on-status-critical">
        {count(copy.header.overdue, summary.counts.overdue)}
      </span>
    </Text>
  );
}

/** "sevDesk · Stand <time>" from the API's last invoice refresh; nothing while it has none (SF6-5). */
export function RefreshLine({ summary }: { summary: InvoiceSummary }) {
  if (summary.refreshedAt === null) return null;
  return (
    <Text size="caption" tone="muted" className="tabular-nums sm:ml-auto">
      {copy.header.refreshed.replace("{time}", summary.refreshedAt)}
    </Text>
  );
}

/**
 * A2's box of open invoices (A2, Aside): the API's count of the view `open` and its open sum, then the first
 * overdue invoices with what is open on each and their state chip, and the way to A3.
 */
export function OpenInvoices({
  summary,
  overdue,
}: {
  summary: InvoiceSummary;
  overdue: readonly InvoiceRow[];
}) {
  return (
    <Card asChild surface="flat">
      <section
        aria-label={copy.aside.title}
        className="flex flex-col gap-3 p-5"
      >
        <div className="flex items-baseline justify-between gap-2">
          <Text as="span" size="caption" tone="muted" className="font-semibold">
            {copy.aside.title}
          </Text>
          <Text as="span" size="small" className="font-semibold tabular-nums">
            {summary.counts.open} · {formatCents(summary.openCents)}
          </Text>
        </div>
        {overdue.length > 0 ? (
          <ul aria-label={copy.aside.overdue} className="flex flex-col gap-3">
            {overdue.map((row) => (
              <li
                key={row.id}
                className="flex items-start justify-between gap-3"
              >
                <span className="flex min-w-0 flex-col">
                  <Text
                    as="span"
                    size="small"
                    className="truncate font-semibold"
                    title={row.payerName}
                  >
                    {row.payerName}
                  </Text>
                  <Text
                    as="span"
                    size="caption"
                    tone="muted"
                    className="tabular-nums"
                  >
                    {[
                      row.number,
                      row.due === null
                        ? null
                        : copy.aside.due.replace("{date}", row.due),
                    ]
                      .filter((part) => part !== null)
                      .join(" · ")}
                  </Text>
                </span>
                <span className="flex shrink-0 flex-col items-end gap-1">
                  {row.openCents === null ? null : (
                    <Text
                      as="span"
                      size="small"
                      className="font-semibold tabular-nums"
                    >
                      {formatCents(row.openCents)}
                    </Text>
                  )}
                  <StateTag state={row.state} />
                </span>
              </li>
            ))}
          </ul>
        ) : null}
        <ArrowLink href={routes.admin.invoices} className="text-small">
          {copy.aside.all}
        </ArrowLink>
      </section>
    </Card>
  );
}

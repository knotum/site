import { Card } from "@knotum/ui/primitives/card";
import { Text } from "@knotum/ui/typography/text";
import { billing as copy } from "@/content/billing";
import { formatCents } from "@/lib/format";

import type { BlockSummary } from "../model/blocks";

/**
 * The line beside the page title (docs/specs/admin-app.md, A2, Header): ready blocks, their sum and the deferred
 * blocks, as the API's summary counts them; blocked blocks are left out.
 */
export function SummaryLine({ summary }: { summary: BlockSummary }) {
  return (
    <Text size="small" tone="muted" className="tabular-nums">
      <strong className="font-semibold text-ink">
        {copy.header.ready.replace("{count}", String(summary.readyCount))}
      </strong>
      {" · "}
      {formatCents(summary.readyTotalCents)}
      {" · "}
      {copy.header.deferred.replace("{count}", String(summary.deferredCount))}
    </Text>
  );
}

/**
 * The aside's ready part (A2): the summary's ready sum and count. `actions` is where "Alle erstellen" goes (L8);
 * the open invoices below it are I1's.
 */
export function ReadyAside({
  summary,
  actions,
}: {
  summary: BlockSummary;
  actions?: React.ReactNode;
}) {
  return (
    <Card asChild surface="flat">
      <section
        aria-label={copy.aside.label}
        className="flex flex-col gap-1 p-5"
      >
        <Text as="span" size="caption" tone="muted" className="font-semibold">
          {copy.aside.title}
        </Text>
        <Text as="span" size="lead" className="font-semibold tabular-nums">
          {formatCents(summary.readyTotalCents)}
        </Text>
        <Text as="span" size="small" tone="muted" className="tabular-nums">
          {copy.aside.invoices(summary.readyCount)}
        </Text>
        {actions}
      </section>
    </Card>
  );
}

import { Meter } from "@knotum/ui/data/meter";
import { Button } from "@knotum/ui/primitives/button";
import { Card } from "@knotum/ui/primitives/card";
import { SmartLink } from "@knotum/ui/primitives/link";
import { Eyebrow } from "@knotum/ui/typography/eyebrow";
import { cn } from "@knotum/ui/utils/cn";
import { Heading } from "@knotum/ui/typography/heading";
import { Text } from "@knotum/ui/typography/text";
import { invoices } from "@/content/invoices";
import { formatCents } from "@/lib/format";

import {
  UNKNOWN_CODE,
  sevdeskInvoiceUrl,
  type InvoiceDetail as Invoice,
  type InvoiceDetailRead,
  type TopupUsage,
} from "../model/invoices";
import { InvoiceMarks, KindTag, StateTag } from "./invoice-list";

const copy = invoices.detail;

const minutes = (value: number) =>
  copy.minutes.replace("{minutes}", String(value)).replace(" ", "\u00a0");

/** The parts of one line: where it breaks, the dot stays with the part before it. */
const joined = (parts: string[]) => parts.join("\u00a0· ");

/** The API's text with a clock time kept on one line with its "Uhr". */
const keepTime = (text: string) => text.replaceAll(" Uhr", "\u00a0Uhr");

/** A heading of the aside's parts: the small uppercase label of the mockup. */
function PartHeading({ children }: { children: string }) {
  return (
    <h3>
      <Eyebrow dot={false} tone="muted">
        {children}
      </Eyebrow>
    </h3>
  );
}

/** The amount box's label: the due day of an unpaid invoice, from the API's state and `due_on`; else "Betrag". */
function dueLabel({ state, due }: Invoice): string {
  if (due === null) return copy.amount;
  if (state === "overdue") return copy.overdueSince.replace("{date}", due);
  if (state === "open" || state === "partly_paid") {
    return copy.dueOn.replace("{date}", due);
  }
  return copy.amount;
}

/**
 * The amounts beside the total, each as the API sent it: sevDesk's sum while the API marks a difference, and
 * what sevDesk reports paid and open whenever it sends both. Money paid on
 * an invoice without an open sum (one to check, such as an overpaid one, or cancelled) shows too.
 */
function AmountLines({ invoice }: { invoice: Invoice }) {
  const differs =
    invoice.flags.includes("drift") ||
    invoice.flags.includes("sevdeskAmountDiffers");
  const lines: [string, number][] = [];
  if (differs && invoice.sevdeskTotalCents !== null) {
    lines.push([copy.sevdeskTotal, invoice.sevdeskTotalCents]);
  }
  const { paidCents: paid, openCents: open } = invoice;
  if (paid !== null && (open !== null || paid !== 0)) {
    lines.push([copy.paid, paid]);
    if (open !== null) lines.push([copy.open, open]);
  }
  if (lines.length === 0) return null;
  return (
    <dl className="flex flex-col gap-1.5 text-small">
      {lines.map(([label, cents]) => (
        <div key={label} className="flex justify-between gap-3">
          <dt className="text-ink-soft">{label}</dt>
          <dd className="font-semibold tabular-nums">{formatCents(cents)}</dd>
        </div>
      ))}
    </dl>
  );
}

function Positions({ invoice }: { invoice: Invoice }) {
  if (invoice.positions.length === 0) return null;
  const title =
    invoice.kind === "topup" ? copy.positions.topup : copy.positions.lessons;
  return (
    <section aria-label={title} className="flex flex-col gap-1.5">
      <PartHeading>{title}</PartHeading>
      <ul className="flex flex-col text-small">
        {invoice.positions.map((position, index) => (
          <li
            key={index}
            className="flex justify-between gap-3 border-t border-line py-2"
          >
            <div
              className={cn(
                "flex min-w-0 flex-col",
                position.voided && "text-ink-soft line-through",
              )}
            >
              <span className="tabular-nums">
                {keepTime(position.description)}
              </span>
              <Text size="caption" tone="muted">
                {joined([
                  position.studentName,
                  position.subject,
                  minutes(position.minutes),
                ])}
              </Text>
            </div>
            <div className="flex shrink-0 flex-col items-end">
              <span
                className={cn(
                  "font-semibold tabular-nums",
                  position.voided && "text-ink-soft line-through",
                )}
              >
                {formatCents(position.amountCents)}
              </span>
              {position.voided ? (
                <Text size="caption" tone="muted">
                  {copy.voided}
                </Text>
              ) : null}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function History({ invoice }: { invoice: Invoice }) {
  if (invoice.history.length === 0) return null;
  return (
    <section aria-label={copy.history} className="flex flex-col gap-1.5">
      <PartHeading>{copy.history}</PartHeading>
      <ol className="flex flex-col text-small">
        {invoice.history.map((entry, index) => (
          <li key={index} className="flex gap-3 border-t border-line py-1.5">
            <span className="w-32 shrink-0 text-ink-soft tabular-nums">
              {entry.when ?? ""}
            </span>
            <span>
              {entry.event === UNKNOWN_CODE
                ? invoices.unknownCode
                : copy.events[entry.event]}
              {entry.paidCents === null
                ? null
                : ` · ${formatCents(entry.paidCents)}`}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}

/**
 * A top-up's use (SFP-1c): the hours left of the hours bought as a `Meter` while it is the account's current
 * top-up, the account's euros instead while they are negative, and the lessons charged against it, each as the API
 * sent them.
 */
export function TopupUsageBox({ usage }: { usage: TopupUsage }) {
  const { hours, creditCents, deficitCents, lessons } = usage;
  return (
    <Card surface="flat" className="flex flex-col gap-2 p-4">
      {hours === null ? (
        <Text size="small" className="font-bold">
          {copy.usage.title}
        </Text>
      ) : (
        <Meter
          label={copy.usage.title}
          value={Number(hours.left)}
          max={Number(hours.total)}
          valueText={copy.usage.hours
            .replace("{left}", hours.leftText)
            .replace("{total}", hours.totalText)}
        />
      )}
      {creditCents === null ? null : (
        <p className="flex justify-between gap-3 text-small">
          <span>{copy.usage.credit}</span>
          <span className="tabular-nums">{formatCents(creditCents)}</span>
        </p>
      )}
      {deficitCents === null ? null : (
        <p className="flex justify-between gap-3 text-small font-semibold text-on-status-critical">
          <span>{copy.usage.deficit}</span>
          <span className="tabular-nums">{formatCents(deficitCents)}</span>
        </p>
      )}
      {lessons.length === 0 ? null : (
        <ul aria-label={copy.usage.lessons} className="flex flex-col">
          {lessons.map((lesson) => (
            <li
              key={lesson.id}
              className="flex justify-between gap-3 border-t border-line py-1.5 text-caption text-ink-soft tabular-nums"
            >
              <span>
                {joined(
                  [
                    lesson.day,
                    lesson.studentName,
                    lesson.subject,
                    lesson.minutes === null ? null : minutes(lesson.minutes),
                  ].filter((part) => part !== null),
                )}
              </span>
              <span>{formatCents(lesson.amountCents)}</span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

/**
 * One invoice in A3's aside (docs/specs/admin-app.md, A3, Detail; I2): its number (none for a draft), date and
 * recipient, the state chip, the amount with its due label, sevDesk's sum and the part payment, a top-up's use
 * (`usage`, a region of its own), the positions, the history, its recordings (`actions`, I3) and the way into
 * sevDesk. Every amount, state and number is the API's (AD-03); none is added up here.
 */
export function InvoiceDetail({
  read,
  usage,
  actions,
}: {
  read: InvoiceDetailRead;
  usage?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  if ("missing" in read) {
    return <Text size="small">{copy.missing[read.missing]}</Text>;
  }
  const { invoice } = read;
  return (
    <>
      {/* The marks go to a line of their own before they would squeeze the number or the name. */}
      <header className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
        <div className="flex max-w-full flex-col gap-0.5">
          <Text size="caption" tone="muted" className="tabular-nums">
            {invoice.number === null
              ? invoice.date
              : joined([invoice.number, invoice.date])}
          </Text>
          <Heading as="h2" size="title" className="break-words">
            {invoice.payerName}
          </Heading>
        </div>
        <div className="flex flex-wrap gap-1">
          <StateTag state={invoice.state} />
          <KindTag kind={invoice.kind} />
        </div>
      </header>
      <InvoiceMarks flags={invoice.flags} />
      {invoice.flags.includes("sevdeskMissing") ? (
        <Text size="small" className="font-semibold">
          {copy.sevdeskMissing[invoice.state === "draft" ? "draft" : "issued"]}
        </Text>
      ) : null}
      <div className="flex items-baseline justify-between gap-3 rounded-xl bg-surface-2 px-4 py-3">
        <Text size="small" tone="muted">
          {dueLabel(invoice)}
        </Text>
        <Heading as="p" size="h4" className="tabular-nums">
          {formatCents(invoice.totalCents)}
        </Heading>
      </div>
      <AmountLines invoice={invoice} />
      {usage}
      <Positions invoice={invoice} />
      <History invoice={invoice} />
      {actions}
      {invoice.sevdeskId === null ? null : (
        <Button asChild variant="outline" size="sm" className="self-start">
          <SmartLink href={sevdeskInvoiceUrl(invoice.sevdeskId)}>
            {copy.sevdesk}
          </SmartLink>
        </Button>
      )}
    </>
  );
}

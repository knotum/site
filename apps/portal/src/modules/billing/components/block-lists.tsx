import { Pager } from "@knotum/ui/data/pager";
import { Card } from "@knotum/ui/primitives/card";
import { Heading } from "@knotum/ui/typography/heading";
import { Text } from "@knotum/ui/typography/text";
import { billing as copy } from "@/content/billing";
import { formatCents } from "@/lib/format";

import {
  BLOCKS_PER_PAGE,
  type BlockPage,
  type PayerBlock,
} from "../model/blocks";
import { BlockMarks, blockTitle, PayerBlockCard } from "./payer-block";

/** The heading of "Bereit": where focus goes when a dialog closes, or a deferral ends, after its row or block left (L5, L6, L7). */
export const READY_HEADING_ID = "ready-blocks-heading";
const DEFERRED_HEADING_ID = "deferred-blocks-heading";

/** The address of a list's page; the page keeps the other lists' pages. */
export type PageHref = (page: number) => string;

/** A list's pager, only while its blocks fill more than one page. */
function BlockPager({
  list,
  href,
  label,
}: {
  list: BlockPage;
  href: PageHref;
  label: string;
}) {
  if (list.total <= BLOCKS_PER_PAGE) return null;
  return (
    <Pager
      page={list.page}
      pageSize={BLOCKS_PER_PAGE}
      total={list.total}
      href={href}
      labels={{ ...copy.pager, navigation: label }}
    />
  );
}

/**
 * "Bereit" (docs/specs/admin-app.md, A2): the `ready` blocks, then the `blocked` ones, each list in the API's order
 * and paged by itself. Always rendered: with no block in either state it says that nothing is ready. A ready block
 * gets `readyActions`' buttons ("Zurückstellen", L7; "Rechnung erstellen", L5), a blocked one `blockedActions`'
 * ("Zurückstellen" when it has a payer; "Mit Vorkasse verrechnen" on a prepaid block, L11).
 */
export function ReadyBlocks({
  ready,
  blocked,
  readyHref,
  blockedHref,
  readyActions,
  blockedActions,
}: {
  ready: BlockPage;
  blocked: BlockPage;
  readyHref: PageHref;
  blockedHref: PageHref;
  readyActions?: (block: PayerBlock) => React.ReactNode;
  blockedActions?: (block: PayerBlock) => React.ReactNode;
}) {
  return (
    <section aria-labelledby={READY_HEADING_ID} className="flex flex-col gap-3">
      <Heading as="h2" size="title" id={READY_HEADING_ID} tabIndex={-1}>
        {copy.ready.title}
      </Heading>
      {ready.total === 0 && blocked.total === 0 ? (
        <Text size="small" tone="muted">
          {copy.ready.empty}
        </Text>
      ) : null}
      {ready.blocks.map((block) => (
        <PayerBlockCard
          key={block.lessonIds[0]}
          block={block}
          actions={readyActions?.(block)}
        />
      ))}
      <BlockPager list={ready} href={readyHref} label={copy.ready.readyPager} />
      {blocked.blocks.map((block) => (
        <PayerBlockCard
          key={block.lessonIds[0]}
          block={block}
          actions={blockedActions?.(block)}
        />
      ))}
      <BlockPager
        list={blocked}
        href={blockedHref}
        label={copy.ready.blockedPager}
      />
    </section>
  );
}

function DeferredBlock({
  block,
  actions,
}: {
  block: PayerBlock;
  actions?: React.ReactNode;
}) {
  const headingId = `block-${block.lessonIds[0]}`;
  return (
    <Card asChild surface="flat">
      <section
        aria-labelledby={headingId}
        className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
      >
        <div className="flex min-w-0 flex-col gap-1">
          <Heading as="h3" size="card-title-sm" id={headingId}>
            {blockTitle(block)}
          </Heading>
          <Text size="caption" tone="muted" className="tabular-nums">
            {copy.block.lessons(block.lessonCount)} ·{" "}
            <span className="sr-only">{copy.block.sum} </span>
            {formatCents(block.totalCents)}
          </Text>
          <BlockMarks block={block} />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {block.deferredUntil === null ? null : (
            <Text size="small" tone="muted" className="tabular-nums">
              {copy.block.deferredUntil.replace("{date}", block.deferredUntil)}
            </Text>
          )}
          {actions}
        </div>
      </section>
    </Card>
  );
}

/**
 * "Zurückgestellt" (A2): the `deferred` blocks with their payer, lesson count, sum, marks and the deferral's day, all
 * the API's, and `actions`' button ("Jetzt abrechnen", L7). Not rendered without one.
 */
export function DeferredBlocks({
  deferred,
  href,
  actions,
}: {
  deferred: BlockPage;
  href: PageHref;
  actions?: (block: PayerBlock) => React.ReactNode;
}) {
  if (deferred.total === 0) return null;
  return (
    <section
      aria-labelledby={DEFERRED_HEADING_ID}
      className="flex flex-col gap-3"
    >
      <Heading as="h2" size="title" id={DEFERRED_HEADING_ID}>
        {copy.deferred.title}
      </Heading>
      {deferred.blocks.map((block) => (
        <DeferredBlock
          key={block.lessonIds[0]}
          block={block}
          actions={actions?.(block)}
        />
      ))}
      <BlockPager list={deferred} href={href} label={copy.deferred.pager} />
    </section>
  );
}

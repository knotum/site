import { ChevronLeft, ChevronRight } from "lucide-react";

import { cn } from "../utils/cn";
import { SmartLink } from "../primitives/link";

/** What a pager says; the caller supplies the words (the package holds none). */
type PagerLabels = {
  /** The landmark's name, for screen readers. */
  navigation: string;
  previous: string;
  next: string;
  /** The name of a page's link, e.g. "Seite 3". */
  page: (page: number) => string;
  /** The range text, e.g. "51–100 von 230". */
  range: (range: { from: number; to: number; total: number }) => string;
};

type PagerProps = {
  /** The current page, counted from 1. */
  page: number;
  pageSize: number;
  /** How many items there are in all (the read's `total`). */
  total: number;
  /** The address of a page: a page is a link, so the list's state stays in the URL. */
  href: (page: number) => string;
  labels: PagerLabels;
  className?: string;
};

type PageItem = number | "gap";

/**
 * The pages to show: the first, the last and the current with its neighbours;
 * near either end three pages, so the bar does not jump. A gap that would
 * hide a single page shows that page instead.
 */
function pageItems(page: number, pageCount: number): PageItem[] {
  const shown = new Set([1, pageCount, page - 1, page, page + 1]);
  if (page <= 2) for (const edge of [1, 2, 3]) shown.add(edge);
  if (page >= pageCount - 1)
    for (const edge of [pageCount - 2, pageCount - 1, pageCount])
      shown.add(edge);
  const pages = [...shown]
    .filter((n) => n >= 1 && n <= pageCount)
    .sort((a, b) => a - b);

  const items: PageItem[] = [];
  pages.forEach((n, index) => {
    const before = pages[index - 1];
    if (before !== undefined && n - before === 2) items.push(n - 1);
    else if (before !== undefined && n - before > 2) items.push("gap");
    items.push(n);
  });
  return items;
}

const stepClass =
  "inline-flex size-9 items-center justify-center rounded-lg border border-line bg-surface text-ink transition-colors";
const pageClass =
  "inline-flex h-9 min-w-9 items-center justify-center rounded-lg px-1.5 text-small font-semibold tabular-nums transition-colors";

/**
 * The page bar under a list: the range on the left ("51–100 von 230"),
 * previous, the page links with gaps and next on the right. Every page is a
 * link (`href`), the current one `aria-current="page"`; a step with no page
 * behind it stays visible but is hidden from assistive technology. One page
 * shows the range only.
 */
export function Pager({
  page,
  pageSize,
  total,
  href,
  labels,
  className,
}: PagerProps) {
  if (total <= 0) return null;
  const pageCount = Math.ceil(total / pageSize);
  // A page that is no whole number (`NaN` from a bad query) counts as page 1.
  const requested = Number.isInteger(page) ? page : 1;
  const current = Math.min(Math.max(requested, 1), pageCount);
  const from = (current - 1) * pageSize + 1;
  const to = Math.min(current * pageSize, total);

  return (
    <nav
      aria-label={labels.navigation}
      className={cn(
        "flex flex-wrap items-center justify-between gap-2.5 px-4 py-3",
        className,
      )}
    >
      <span className="text-small text-ink-soft tabular-nums">
        {labels.range({ from, to, total })}
      </span>
      {pageCount > 1 ? (
        <ul className="flex items-center gap-1">
          <li aria-hidden={current === 1 || undefined}>
            {current === 1 ? (
              <span className={cn(stepClass, "opacity-40")}>
                <ChevronLeft className="size-3.5" aria-hidden />
              </span>
            ) : (
              <SmartLink
                href={href(current - 1)}
                aria-label={labels.previous}
                className={cn(stepClass, "hover:border-strong")}
              >
                <ChevronLeft className="size-3.5" aria-hidden />
              </SmartLink>
            )}
          </li>
          {pageItems(current, pageCount).map((item, index) =>
            item === "gap" ? (
              <li
                key={`gap-${index}`}
                aria-hidden
                className="px-1 text-ink-soft"
              >
                …
              </li>
            ) : (
              <li key={item}>
                <SmartLink
                  href={href(item)}
                  aria-label={labels.page(item)}
                  aria-current={item === current ? "page" : undefined}
                  className={cn(
                    pageClass,
                    item === current
                      ? "bg-strong text-on-strong"
                      : "text-ink hover:bg-surface-2",
                  )}
                >
                  {item}
                </SmartLink>
              </li>
            ),
          )}
          <li aria-hidden={current === pageCount || undefined}>
            {current === pageCount ? (
              <span className={cn(stepClass, "opacity-40")}>
                <ChevronRight className="size-3.5" aria-hidden />
              </span>
            ) : (
              <SmartLink
                href={href(current + 1)}
                aria-label={labels.next}
                className={cn(stepClass, "hover:border-strong")}
              >
                <ChevronRight className="size-3.5" aria-hidden />
              </SmartLink>
            )}
          </li>
        </ul>
      ) : null}
    </nav>
  );
}

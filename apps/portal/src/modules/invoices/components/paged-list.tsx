"use client";

import { useEffect, useRef, type MouseEvent } from "react";

import { Card } from "@knotum/ui/primitives/card";

import { INVOICE_LIST_ID } from "../model/address";

/**
 * A3's list with its pager below. A page link leaves the reader at the bottom of the list, or takes the focus with
 * it (the arrow on the last page): once the new page shows, focus and scroll move to the top of the list. A tab, a
 * search or an invoice moves neither.
 */
export function PagedList({
  label,
  page,
  pager,
  children,
}: {
  label: string;
  page: number;
  pager?: React.ReactNode;
  children: React.ReactNode;
}) {
  const list = useRef<HTMLElement>(null);
  /** Set by a page link until its page shows. */
  const paging = useRef(false);
  useEffect(() => {
    if (!paging.current) return;
    paging.current = false;
    list.current?.focus({ preventScroll: true });
    list.current?.scrollIntoView();
  }, [page]);
  const follow = (event: MouseEvent) => {
    // A link of another page, followed here: not the current one, and not one opened in a new tab.
    paging.current =
      (event.target as Element).closest("a:not([aria-current])") !== null &&
      !(event.ctrlKey || event.metaKey || event.shiftKey);
  };
  return (
    <Card asChild surface="flat" className="overflow-hidden">
      <section
        ref={list}
        id={INVOICE_LIST_ID}
        tabIndex={-1}
        aria-label={label}
        className="outline-none"
      >
        {children}
        <div onClick={follow}>{pager}</div>
      </section>
    </Card>
  );
}

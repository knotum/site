"use client";

import { useEffect, useRef, type MouseEvent } from "react";

import { Card } from "@knotum/ui/primitives/card";

import { INVOICE_LIST_ID } from "../model/address";

/** A press that moved this far (px) before its release is a drag, which marks text in a row and opens nothing. */
const DRAG = 5;

/**
 * A3's list with its pager below. A click anywhere on a row follows the row's link, its number (I2): the row itself
 * is no link and takes no focus, and its text can still be marked. A click with a modifier key counts on the link
 * alone, where the browser opens a new tab. A page link leaves the reader at the bottom of the list, or takes the
 * focus with it (the arrow on the last page): once the new page shows, focus and scroll move to the top of the list.
 * A tab, a search or an invoice moves neither.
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
  /** Where the mouse went down in the list, until its click. */
  const pressed = useRef<{ x: number; y: number } | null>(null);
  const openRow = (event: MouseEvent) => {
    // A click no mouse made (assistive technology) is never a drag, whatever press came before.
    const from = event.detail === 0 ? null : pressed.current;
    pressed.current = null;
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) {
      return;
    }
    if (
      from !== null &&
      Math.hypot(event.clientX - from.x, event.clientY - from.y) > DRAG
    ) {
      return;
    }
    const target = event.target as Element;
    // The link's own click ends here too, the one sent below included.
    if (target.closest("a") !== null) return;
    target
      .closest("tbody tr")
      ?.querySelector<HTMLAnchorElement>("a[href]")
      ?.click();
  };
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
        <div
          onMouseDown={({ clientX: x, clientY: y }) => {
            pressed.current = { x, y };
          }}
          onClick={openRow}
        >
          {children}
        </div>
        <div onClick={follow}>{pager}</div>
      </section>
    </Card>
  );
}

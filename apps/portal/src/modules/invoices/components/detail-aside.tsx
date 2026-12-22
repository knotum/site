"use client";

import { useEffect, useRef } from "react";

import { Card } from "@knotum/ui/primitives/card";
import { TextLink } from "@knotum/ui/primitives/link";

import { INVOICE_LIST_ID, invoiceLinkId } from "../model/address";

/** From 1024 px on the aside stands beside the list; below, it follows it, and focus has to scroll there and back. */
const besideList = () => window.matchMedia("(min-width: 64rem)").matches;

/**
 * A3's aside (docs/specs/admin-app.md, A3, Detail): a labelled `complementary` region that takes the focus when it
 * opens, so a keyboard or screen reader lands on the invoice just picked. The page keys it by the invoice, so each
 * one opens it afresh. "Schließen" leads back to the list as it was: its tab, search, page and scroll position, with
 * the focus on the invoice's link. Beside the list the aside stays in view while the list scrolls.
 */
export function DetailAside({
  invoiceId,
  label,
  closeLabel,
  closeHref,
  children,
}: {
  invoiceId: string;
  label: string;
  closeLabel: string;
  closeHref: string;
  children: React.ReactNode;
}) {
  const aside = useRef<HTMLElement>(null);
  useEffect(() => {
    aside.current?.focus({ preventScroll: besideList() });
    return () => {
      // The focus left with the aside; anywhere else it is, it stays.
      const active = document.activeElement;
      if (active !== null && active !== document.body) return;
      const opener =
        document.getElementById(invoiceLinkId(invoiceId)) ??
        document.getElementById(INVOICE_LIST_ID);
      opener?.focus({ preventScroll: besideList() });
    };
  }, [invoiceId]);
  return (
    <Card asChild surface="flat">
      <aside
        ref={aside}
        tabIndex={-1}
        aria-label={label}
        className="flex flex-col gap-4 p-5 lg:sticky lg:top-0 lg:max-h-dvh lg:w-72 lg:shrink-0 lg:overflow-y-auto xl:w-80"
      >
        <TextLink
          variant="underline"
          href={closeHref}
          scroll={false}
          className="self-end text-small"
        >
          {closeLabel}
        </TextLink>
        {children}
      </aside>
    </Card>
  );
}

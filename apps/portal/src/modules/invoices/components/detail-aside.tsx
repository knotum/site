"use client";

import { useEffect, useRef } from "react";

import { Card } from "@knotum/ui/primitives/card";
import { TextLink } from "@knotum/ui/primitives/link";

/**
 * A3's aside (docs/specs/admin-app.md, A3, Detail): a labelled `complementary` region that takes the focus when it
 * opens, so a keyboard or screen reader lands on the invoice just picked. The page keys it by the invoice, so each
 * one opens it afresh. "Schließen" leads back to the list as it was: its tab, search and page.
 */
export function DetailAside({
  label,
  closeLabel,
  closeHref,
  children,
}: {
  label: string;
  closeLabel: string;
  closeHref: string;
  children: React.ReactNode;
}) {
  const aside = useRef<HTMLElement>(null);
  useEffect(() => {
    aside.current?.focus();
  }, []);
  return (
    <Card asChild surface="flat">
      <aside
        ref={aside}
        tabIndex={-1}
        aria-label={label}
        className="flex flex-col gap-4 p-5 lg:w-80 lg:shrink-0 xl:w-96"
      >
        <TextLink
          variant="underline"
          href={closeHref}
          className="self-end text-small"
        >
          {closeLabel}
        </TextLink>
        {children}
      </aside>
    </Card>
  );
}

"use client";

import { useEffect, useLayoutEffect, useRef } from "react";

import { Card } from "@knotum/ui/primitives/card";
import { TextLink } from "@knotum/ui/primitives/link";

import { INVOICE_LIST_ID, invoiceLinkId } from "../model/address";
import { RecordingAnswer } from "./recording-answer";
import { RecordingProgress, useRecordings } from "./recordings-provider";

/** From 1024 px on the aside stands beside the list; below, it follows it, and focus has to scroll there and back. */
const besideList = () => window.matchMedia("(min-width: 64rem)").matches;

/**
 * A3's aside (docs/specs/admin-app.md, A3, Detail): a labelled `complementary` region that takes the focus when it
 * opens, so a keyboard or screen reader lands on the invoice just picked. The page keys it by the invoice, so each
 * one opens it afresh. "Schließen" leads back to the list as it was: its tab, search, page and scroll position, with
 * the focus on the invoice's link. Beside the list the aside stays in view while the list scrolls. When the invoice
 * cannot be read, the last recording's answer stands here, and the focus stays in the aside.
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
  const answerRef = useRef<HTMLDivElement>(null);
  const { opened, offered, running, outcomes } = useRecordings();
  useLayoutEffect(() => opened(invoiceId), [opened, invoiceId]);
  /** Without its recordings on screen, the aside itself says how the last one goes or went. */
  const alone = offered !== invoiceId;
  const runs = alone && running?.invoiceId === invoiceId;
  const outcome = alone
    ? outcomes.find((last) => last.invoiceId === invoiceId)
    : undefined;
  useEffect(() => {
    // The recordings came or went with the read, and the focus may have been in them; it stays anywhere else.
    const active = document.activeElement;
    const target = answerRef.current ?? aside.current;
    if (active === target) return;
    if (active !== document.body && active !== aside.current) return;
    target?.focus({ preventScroll: besideList() });
  }, [alone, outcome]);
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
        {runs ? (
          <RecordingProgress
            recording={running.recording}
            name={running.name}
          />
        ) : outcome === undefined ? null : (
          <div ref={answerRef} tabIndex={-1} className="outline-none">
            <RecordingAnswer answer={outcome.answer} name={outcome.name} />
          </div>
        )}
      </aside>
    </Card>
  );
}

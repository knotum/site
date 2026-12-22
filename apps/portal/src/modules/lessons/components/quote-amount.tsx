"use client";

import { useRef } from "react";

import { Button } from "@knotum/ui/primitives/button";
import { addLesson as copy } from "@/content/lessons";
import { formatCents } from "@/lib/format";

import type { Quote } from "./use-quote";

/** "Betrag" of a quote: the API's amount for the current inputs, that it loads, why the API refuses it, or that it failed, with a retry. */
export function QuoteAmount({
  id,
  quote: { quoted, pending, failed, refused, retry },
}: {
  id: string;
  quote: Quote;
}) {
  const amount = useRef<HTMLOutputElement>(null);
  return (
    <div className="flex min-h-10 flex-wrap items-center gap-2 text-small">
      <output
        ref={amount}
        id={id}
        aria-live="polite"
        tabIndex={-1}
        className={quoted ? "font-semibold tabular-nums" : "text-ink-soft"}
      >
        {quoted ? formatCents(quoted.amountCents) : null}
        {pending ? copy.amountPending : null}
        {failed ? (refused ?? copy.amountFailed) : null}
      </output>
      {failed && refused === undefined ? (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => {
            // The button leaves while the quote loads, so focus moves to where the answer shows.
            amount.current?.focus();
            retry();
          }}
        >
          {copy.amountRetry}
        </Button>
      ) : null}
    </div>
  );
}

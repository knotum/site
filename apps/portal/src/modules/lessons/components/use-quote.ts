"use client";

import { useEffect, useState } from "react";

import type { QuoteInput, QuoteView } from "../model/add-lesson";
import { quoteLesson } from "../server/actions";

/** How long the inputs rest before a quote is asked for: typing a rate asks once, not per key. */
const QUOTE_DELAY_MS = 300;

/**
 * The API's quote (`POST /billing/lessons/quote`) for the inputs on screen, or `pending` while it is asked for;
 * undefined while `enabled` is false or student, day, time or minutes are missing. An answer for inputs that
 * changed meanwhile is never shown. Used by A4 (L3) and the popover (L2).
 */
export function useQuote(
  input: QuoteInput,
  enabled = true,
): QuoteView | "pending" | undefined {
  const [answer, setAnswer] = useState<{ key: string; view: QuoteView }>();
  const key = JSON.stringify(input);
  const ready =
    enabled &&
    input.studentId !== "" &&
    input.date !== "" &&
    input.time !== "" &&
    input.minutes !== "";

  useEffect(() => {
    if (!ready) return;
    let current = true;
    const timer = setTimeout(() => {
      quoteLesson(JSON.parse(key) as QuoteInput).then(
        (view) => current && setAnswer({ key, view }),
        () => current && setAnswer({ key, view: { status: "failed" } }),
      );
    }, QUOTE_DELAY_MS);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [key, ready]);

  if (!ready) return undefined;
  return answer?.key === key ? answer.view : "pending";
}

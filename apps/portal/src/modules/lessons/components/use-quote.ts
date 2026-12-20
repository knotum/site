"use client";

import { useEffect, useState } from "react";

import type { QuoteInput, QuoteView } from "../model/add-lesson";
import { quoteLesson } from "../server/actions";

/** How long the inputs rest before a read is asked for: typing a rate asks once, not per key. */
const ANSWER_DELAY_MS = 300;

/**
 * The answer of a read (a server action that stores nothing) for the inputs on screen, or `pending` while it is
 * asked for; undefined while `ready` is false. The inputs rest for a moment first, and an answer for inputs that
 * changed meanwhile is never shown; a read that throws shows `failed`. `ask` and `failed` are module constants of
 * the caller, so only the input asks again. Used by the quote (A4, the popover) and B4's cancellation preview (L6).
 */
export function useAnswer<I, V>(
  input: I,
  ask: (input: I) => Promise<V>,
  ready: boolean,
  failed: V,
): V | "pending" | undefined {
  const [answer, setAnswer] = useState<{ key: string; view: V }>();
  const key = JSON.stringify(input);

  useEffect(() => {
    if (!ready) return;
    let current = true;
    const timer = setTimeout(() => {
      ask(JSON.parse(key) as I).then(
        (view) => current && setAnswer({ key, view }),
        () => current && setAnswer({ key, view: failed }),
      );
    }, ANSWER_DELAY_MS);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [key, ready, ask, failed]);

  if (!ready) return undefined;
  return answer?.key === key ? answer.view : "pending";
}

const QUOTE_FAILED: QuoteView = { status: "failed" };

/**
 * The API's quote (`POST /billing/lessons/quote`) for the inputs on screen, or `pending` while it is asked for;
 * undefined while `enabled` is false or student, day, time or minutes are missing. An answer for inputs that
 * changed meanwhile is never shown. Used by A4 (L3) and the popover (L2).
 */
export function useQuote(
  input: QuoteInput,
  enabled = true,
): QuoteView | "pending" | undefined {
  const ready =
    enabled &&
    input.studentId !== "" &&
    input.date !== "" &&
    input.time !== "" &&
    input.minutes !== "";
  return useAnswer(input, quoteLesson, ready, QUOTE_FAILED);
}

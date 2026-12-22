"use client";

import { useCallback, useEffect, useState } from "react";

import { SETTLE_MS } from "@/lib/list-change";

import type { QuoteInput, QuoteView } from "../model/add-lesson";
import { quoteLesson } from "../server/actions";

/** How long the inputs rest before a read is asked for: typing a rate asks once, not per key. */
const ANSWER_DELAY_MS = 300;

/**
 * The answer of a read (a server action that stores nothing) for the inputs on screen, or `pending` while it is
 * asked for; undefined while `ready` is false. The inputs rest for a moment first, and an answer for inputs that
 * changed meanwhile is never given; a read that throws gives `failed`. `retry` asks again for the same inputs.
 * `ask` and `failed` are module constants of the caller, so only the input and `retry` ask again.
 *
 * `settling` is true for a moment from the render that shows a new answer on: a button the answer unlocks, or whose
 * write it changes, sends nothing meanwhile, so the second click of a double click never stores what appeared
 * between the two.
 */
export function useAnswer<I, V>(
  input: I,
  ask: (input: I) => Promise<V>,
  ready: boolean,
  failed: V,
): { answer: V | "pending" | undefined; settling: boolean; retry: () => void } {
  const [last, setLast] = useState<{ key: string; view: V }>();
  const [settled, setSettled] = useState<typeof last>();
  const [attempt, setAttempt] = useState(0);
  const key = JSON.stringify([input, attempt]);

  useEffect(() => {
    if (!ready) return;
    let current = true;
    const timer = setTimeout(() => {
      const [asked] = JSON.parse(key) as [I, number];
      ask(asked).then(
        (view) => current && setLast({ key, view }),
        () => current && setLast({ key, view: failed }),
      );
    }, ANSWER_DELAY_MS);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [key, ready, ask, failed]);

  useEffect(() => {
    const timer = setTimeout(() => setSettled(last), SETTLE_MS);
    return () => clearTimeout(timer);
  }, [last]);

  const retry = useCallback(() => setAttempt((count) => count + 1), []);
  if (!ready) return { answer: undefined, settling: false, retry };
  if (last?.key !== key) return { answer: "pending", settling: false, retry };
  return { answer: last.view, settling: last !== settled, retry };
}

/** The API's quote for the inputs on screen; at most one of `pending`, `quoted`, `failed` and `refusedRate` is set. */
export interface Quote {
  /** The quote of exactly the current inputs, else undefined: whatever is billed as shown waits for it. */
  quoted?: Extract<QuoteView, { status: "quoted" }>;
  /** The quote for the current inputs is on its way. */
  pending: boolean;
  /** It could not be read; `retry` asks again. */
  failed: boolean;
  /** Set with `failed` when the API refuses the edit itself: asking again changes nothing. */
  refused?: string;
  /** Why the API refuses the own rate. */
  refusedRate?: string;
  /** The answer only just came: nothing is sent for a moment (`useAnswer`). */
  settling: boolean;
  retry: () => void;
}

const QUOTE_FAILED: QuoteView = { status: "failed" };

/**
 * The API's quote (`POST /billing/lessons/quote`) for the inputs on screen. Nothing is asked for, and nothing set,
 * while `enabled` is false, or student, day, time or minutes are missing or off the contract.
 */
export function useQuote(input: QuoteInput, enabled = true): Quote {
  const ready =
    enabled &&
    input.studentId !== "" &&
    input.date !== "" &&
    input.time !== "" &&
    input.minutes !== "";
  const { answer, settling, retry } = useAnswer(
    input,
    quoteLesson,
    ready,
    QUOTE_FAILED,
  );
  const view = typeof answer === "object" ? answer : undefined;
  const refusedRate = view?.status === "failed" ? view.rateMessage : undefined;
  return {
    quoted: view?.status === "quoted" ? view : undefined,
    pending: answer === "pending",
    failed: view?.status === "failed" && refusedRate === undefined,
    refused: view?.status === "failed" ? view.message : undefined,
    refusedRate,
    settling,
    retry,
  };
}

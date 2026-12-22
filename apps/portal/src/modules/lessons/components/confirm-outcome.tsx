"use client";

import {
  createContext,
  use,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import { Button } from "@knotum/ui/primitives/button";
import { Card } from "@knotum/ui/primitives/card";
import { Text } from "@knotum/ui/typography/text";
import { notConfirmed as copy } from "@/content/lessons";
import { fallbackFocus, holdWrites } from "@/lib/list-change";

import { WriteAlert } from "./write-alert";

/** How a write ended whose row, and with it the place for its answer, may have left the page. */
export type Outcome = Readonly<{
  lessonId: string;
  /** The lesson as its row named it: name, day and time. */
  lesson: string;
  /**
   * What to say; `uncertain` for what stays until "Schließen": an open answer, a refusal its row no longer shows, or
   * that the lesson was confirmed or changed first.
   */
  message: string;
  uncertain: boolean;
}>;

/** A confirmed write that says so where it was sent; it settles what stayed open about its lesson. */
type Settled = Pick<Outcome, "lessonId">;

const Reporter = createContext<((ended: Outcome | Settled) => void) | null>(
  null,
);

/** Tells the page how a lesson's write ended; null outside of a provider. */
export const useReportOutcome = () => use(Reporter);

/**
 * Shows how the writes of A2's rows ended (docs/specs/admin-app.md, L1 and L2), above the error boundaries of both
 * lists: a not-confirmed row's outcome, and an open answer of the popover "Termin bearbeiten" that left with its
 * row. The message stays until "Schließen" when the row leaves with the page read again, or when that read fails. The
 * last confirmed write shows; an open one stays beside it, whatever another row answers later, until the same lesson's
 * next write ends: confirmed, from its row, its popover or B4; open, from its row or its popover; or unsent from its
 * row, as the lesson was confirmed or changed first. As the message comes or goes the rows move, so writes wait a
 * moment. "Schließen" moves focus to the list's heading (`headingId`), without the list to the element
 * `fallbackFocusId` names, and without both to `<main>`. When the last row left and took the focus with it, the message
 * gets it.
 */
export function ConfirmOutcomeProvider({
  headingId,
  fallbackFocusId,
  children,
}: {
  headingId: string;
  fallbackFocusId: string;
  children: React.ReactNode;
}) {
  const [shown, setShown] = useState<readonly Outcome[]>([]);
  const panel = useRef<HTMLDivElement>(null);
  /** Set from a write's outcome until focus found its place: the list goes with a later render than the answer. */
  const watching = useRef(false);

  const report = useCallback((outcome: Outcome | Settled) => {
    if (!("message" in outcome)) {
      setShown((previous) =>
        previous.filter(
          ({ lessonId, uncertain }) =>
            !uncertain || lessonId !== outcome.lessonId,
        ),
      );
      return;
    }
    watching.current = true;
    holdWrites();
    setShown((previous) => [
      ...previous.filter(
        ({ lessonId, uncertain }) => uncertain && lessonId !== outcome.lessonId,
      ),
      outcome,
    ]);
  }, []);
  // After every render: the page read again renders this provider with its region.
  useEffect(() => {
    const active = document.activeElement;
    // The list that left hands its focus to `<main>` (`useRowList`); the message is the closer place.
    const lost =
      active === null ||
      active === document.body ||
      active === panel.current?.closest("main");
    if (!watching.current || !lost) return;
    if (document.getElementById(headingId) !== null) return;
    watching.current = false;
    panel.current?.focus();
  });

  const close = () => {
    watching.current = false;
    holdWrites();
    setShown([]);
    fallbackFocus(headingId, fallbackFocusId)?.focus();
  };

  const confirmed = shown.find(({ uncertain }) => !uncertain);
  return (
    <Reporter value={report}>
      <Card
        surface="flat"
        ref={panel}
        tabIndex={-1}
        className={
          shown.length > 0
            ? "flex flex-wrap items-center justify-between gap-3 px-5 py-3"
            : "sr-only"
        }
      >
        {/* Mounted before an outcome shows, so it is announced. */}
        <div role="status">
          {confirmed ? <Text size="small">{confirmed.message}</Text> : null}
        </div>
        {shown.map(({ lessonId, lesson, message, uncertain }) =>
          uncertain ? (
            <WriteAlert key={lessonId} className="basis-full">
              {lesson}: {message}
            </WriteAlert>
          ) : null,
        )}
        {shown.length > 0 ? (
          <Button type="button" variant="ghost" size="sm" onClick={close}>
            {copy.close}
          </Button>
        ) : null}
      </Card>
      {children}
    </Reporter>
  );
}

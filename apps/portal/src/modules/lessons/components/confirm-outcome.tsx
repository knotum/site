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
import { holdWrites } from "@/lib/list-change";

import type { LessonOutcome, NotConfirmedLesson } from "../model/not-confirmed";
import { WriteAlert } from "./write-alert";

const OUTCOME_LABELS: Readonly<Record<LessonOutcome, string>> = {
  held: copy.outcomes.held,
  late_cancellation: copy.outcomes.lateCancellation,
  not_held: copy.outcomes.notHeld,
};

/** A row's write that may have taken the row out of the list. */
type Outcome = Readonly<{
  lesson: NotConfirmedLesson;
  outcome: LessonOutcome;
  /** An open answer's message; undefined once the API confirmed. */
  uncertain?: string;
}>;

const Reporter = createContext<((outcome: Outcome) => void) | null>(null);

/** Tells the region how a row's write ended; null outside of a provider. */
export const useReportOutcome = () => use(Reporter);

/**
 * Shows how the writes of the not-confirmed rows ended (docs/specs/admin-app.md, L1), above the region's error
 * boundary: the message stays until "Schließen" when the row leaves with the page read again, or when that read
 * fails. The last confirmed write shows; an open one stays beside it, whatever another row answers later, until the
 * same lesson's next write. As the message comes or goes the rows move, so writes wait a moment. "Schließen" moves
 * focus to the list's heading (`headingId`), or without the list to the element `fallbackFocusId` names. When the last
 * row left and took the focus with it, the message gets it.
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

  const report = useCallback((outcome: Outcome) => {
    watching.current = true;
    holdWrites();
    setShown((previous) => [
      ...previous.filter(
        ({ lesson, uncertain }) =>
          uncertain !== undefined && lesson.id !== outcome.lesson.id,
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
    (
      document.getElementById(headingId) ??
      document.getElementById(fallbackFocusId)
    )?.focus();
  };

  const confirmed = shown.find(({ uncertain }) => uncertain === undefined);
  const nameOf = ({ lesson }: Outcome) =>
    [lesson.studentName, lesson.day, lesson.time].join(", ");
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
          {confirmed ? (
            <Text size="small">
              {copy.saved
                .replace("{lesson}", nameOf(confirmed))
                .replace("{outcome}", OUTCOME_LABELS[confirmed.outcome])}
            </Text>
          ) : null}
        </div>
        {shown.map((outcome) =>
          outcome.uncertain === undefined ? null : (
            <WriteAlert key={outcome.lesson.id} className="basis-full">
              {nameOf(outcome)}: {outcome.uncertain}
            </WriteAlert>
          ),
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

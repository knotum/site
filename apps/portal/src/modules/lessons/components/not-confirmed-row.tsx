"use client";

import { startTransition, useActionState, useId, useState } from "react";

import { ChoiceChips } from "@knotum/ui/forms/choice-chips";
import { Button } from "@knotum/ui/primitives/button";
import { Tag } from "@knotum/ui/primitives/tag";
import { Text } from "@knotum/ui/typography/text";
import { notConfirmed } from "@/content/lessons";
import { useSettling } from "@/lib/list-change";
import { submitKeepingFields, uncertainWhenLost } from "@/lib/submit-form";

import {
  durationChoices,
  type ConfirmState,
  type LessonOutcome,
  type NotConfirmedLesson,
} from "../model/not-confirmed";
import { confirmLesson } from "../server/actions";
import { useReportOutcome } from "./confirm-outcome";
import { EditLessonPopover } from "./edit-lesson-popover";
import { WriteAlert } from "./write-alert";

const OUTCOME_BUTTONS: readonly {
  outcome: LessonOutcome;
  variant: "secondary" | "outline";
}[] = [
  { outcome: "held", variant: "secondary" },
  { outcome: "late_cancellation", variant: "outline" },
  { outcome: "not_held", variant: "outline" },
];

const confirmOrUncertain = uncertainWhenLost(
  confirmLesson,
  (reread): ConfirmState => ({
    message: reread ? notConfirmed.uncertain : notConfirmed.uncertainStale,
    uncertain: true,
  }),
);

/** Whether the row may leave with the page read again, so its message shows above the list. */
const leaves = ({ message, uncertain, outdated }: ConfirmState) =>
  message === undefined || uncertain || outdated;

const OUTCOME_LABELS: Readonly<Record<LessonOutcome, string>> = {
  held: notConfirmed.outcomes.held,
  late_cancellation: notConfirmed.outcomes.lateCancellation,
  not_held: notConfirmed.outcomes.notHeld,
};

/**
 * One not-confirmed lesson: day, time, full name and subject (the trigger of the popover "Termin bearbeiten", L2),
 * its marks, the duration chips and the three outcomes.
 * The row never hides itself: it leaves when the list, read again after the API confirmed, no longer holds it.
 * The list keys a row by its lesson and minutes, so a re-read with other minutes starts the chips afresh: the
 * minutes sent are always the ones a chip shows. While a write of the row or of its popover runs, and for a moment
 * after a list on the page changed, a submit is ignored (one click, one write; the minutes on the chips would
 * overwrite the ones the popover saves) and the buttons are dimmed; they stay focusable, so focus stays in the row.
 * A refusal shows on the row; a confirmed or an open write, or a lesson that was confirmed or changed first,
 * after which the row may leave, shows above the list (`ConfirmOutcomeProvider`).
 */
export function NotConfirmedRow({
  lesson,
  listHeadingId,
}: {
  lesson: NotConfirmedLesson;
  /** The list's heading, where focus goes when B4 closes after the row left (L6). */
  listHeadingId: string;
}) {
  const [minutes, setMinutes] = useState(lesson.minutes);
  /** Compared with the lesson before a write, so a click in an outdated row sends nothing. */
  const { shown } = lesson.edit.cancellation;
  /** The popover's write runs: it may change the minutes this row would send. */
  const [saving, setSaving] = useState(false);
  const report = useReportOutcome();
  const [state, confirm, pending] = useActionState<ConfirmState, FormData>(
    async (previous, form) => {
      const next = await confirmOrUncertain(previous, form);
      if (leaves(next)) {
        const name = [lesson.studentName, lesson.day, lesson.time].join(", ");
        const outcome = form.get("outcome") as LessonOutcome;
        // The row may be gone by now: the page above it says how the write ended, in one commit with the answer.
        startTransition(() =>
          report?.({
            lessonId: lesson.id,
            lesson: name,
            message:
              next.message ??
              notConfirmed.saved
                .replace("{lesson}", name)
                .replace("{outcome}", OUTCOME_LABELS[outcome]),
            uncertain: next.message !== undefined,
          }),
        );
      }
      return next;
    },
    {},
  );
  const busy = pending || saving;
  const settling = useSettling();
  const id = useId();
  const describedBy = ["day", "time", "name"]
    .map((part) => `${id}-${part}`)
    .join(" ");

  return (
    <li tabIndex={-1} aria-labelledby={describedBy} className="py-3">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        {/* Day, time and name open the popover (L2, Q9); the row itself is no button. Its form follows, not
            around it: the popover holds forms of its own. Its width leaves the name 13 rem beside day and time, and
            grows with a longer name: what does not fit beside it goes to the next line, never over the name. */}
        <EditLessonPopover
          lesson={lesson.edit}
          listHeadingId={listHeadingId}
          onWritingChange={setSaving}
          className="max-w-full flex-auto gap-x-4 whitespace-normal max-sm:min-w-full sm:min-w-108"
        >
          <Text
            as="span"
            id={`${id}-day`}
            size="small"
            className="w-24 font-semibold"
          >
            {lesson.day}
          </Text>
          <Text
            as="span"
            id={`${id}-time`}
            size="small"
            tone="muted"
            className="w-24"
          >
            {lesson.time}
          </Text>
          <Text
            as="span"
            id={`${id}-name`}
            size="small"
            className="min-w-0 flex-1"
          >
            <span className="font-semibold">{lesson.studentName}</span>
            <span className="text-ink-soft"> · {lesson.subject}</span>
          </Text>
        </EditLessonPopover>
        {lesson.marks.map((mark) => (
          <Tag key={mark} tone="caution">
            {notConfirmed.marks[mark]}
          </Tag>
        ))}
        {/* One group, so a mark never moves the chips alone to the next line: every row breaks at the same place. */}
        <form
          action={confirm}
          onSubmit={(event) => {
            if (busy || settling) event.preventDefault();
            else submitKeepingFields(event, confirm);
          }}
          className="flex flex-wrap items-center gap-x-4 gap-y-2"
        >
          <input type="hidden" name="lessonId" value={lesson.id} />
          <input type="hidden" name="minutes" value={minutes} />
          <input type="hidden" name="shownMinutes" value={lesson.minutes} />
          <input type="hidden" name="shownStatus" value={shown.status} />
          <input
            type="hidden"
            name="shownCalendarState"
            value={shown.calendarState}
          />
          <input type="hidden" name="shownStart" value={shown.startsAt} />
          <ChoiceChips
            variant="segmented"
            label={notConfirmed.duration}
            hideLabel
            disabled={busy}
            value={String(minutes)}
            onChange={(value) => setMinutes(Number(value))}
            options={durationChoices(lesson.minutes).map((choice) => ({
              value: String(choice),
              label:
                choice === lesson.minutes
                  ? notConfirmed.minutes.replace("{minutes}", String(choice))
                  : String(choice),
            }))}
          />
          <div
            role="group"
            aria-label={notConfirmed.outcome}
            className="flex flex-wrap gap-1"
          >
            {OUTCOME_BUTTONS.map(({ outcome, variant }) => (
              <Button
                key={outcome}
                type="submit"
                name="outcome"
                value={outcome}
                variant={variant}
                size="sm"
                aria-describedby={describedBy}
                aria-disabled={busy || settling || undefined}
                className="aria-disabled:opacity-60"
              >
                {OUTCOME_LABELS[outcome]}
              </Button>
            ))}
          </div>
        </form>
        {state.message && !pending && !(leaves(state) && report) ? (
          <WriteAlert className="basis-full">{state.message}</WriteAlert>
        ) : null}
      </div>
    </li>
  );
}

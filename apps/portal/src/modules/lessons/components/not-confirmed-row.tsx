"use client";

import { useActionState, useState } from "react";

import { ChoiceChips } from "@knotum/ui/forms/choice-chips";
import { Button } from "@knotum/ui/primitives/button";
import { Tag } from "@knotum/ui/primitives/tag";
import { Text } from "@knotum/ui/typography/text";
import { notConfirmed } from "@/content/lessons";

import {
  durationChoices,
  type ConfirmState,
  type LessonOutcome,
  type NotConfirmedLesson,
} from "../model/not-confirmed";
import { confirmLesson } from "../server/actions";

const OUTCOME_BUTTONS: readonly {
  outcome: LessonOutcome;
  label: string;
  variant: "secondary" | "outline";
}[] = [
  { outcome: "held", label: notConfirmed.outcomes.held, variant: "secondary" },
  {
    outcome: "late_cancellation",
    label: notConfirmed.outcomes.lateCancellation,
    variant: "outline",
  },
  {
    outcome: "not_held",
    label: notConfirmed.outcomes.notHeld,
    variant: "outline",
  },
];

/**
 * One not-confirmed lesson: day, time, full name, subject, its marks, the duration chips and the three outcomes.
 * The row never hides itself: it leaves when the list, read again after the API confirmed, no longer holds it.
 * While a write runs, its buttons are disabled, so one click sends one write.
 */
export function NotConfirmedRow({ lesson }: { lesson: NotConfirmedLesson }) {
  const [minutes, setMinutes] = useState(lesson.minutes);
  const [state, confirm, pending] = useActionState<ConfirmState, FormData>(
    confirmLesson,
    {},
  );

  return (
    <li className="py-3">
      <form
        action={confirm}
        className="flex flex-wrap items-center gap-x-4 gap-y-2"
      >
        <input type="hidden" name="lessonId" value={lesson.id} />
        <input type="hidden" name="minutes" value={minutes} />
        <Text as="span" size="small" className="w-24 font-semibold">
          {lesson.day}
        </Text>
        <Text as="span" size="small" tone="muted" className="w-24">
          {lesson.time}
        </Text>
        <Text as="span" size="small" className="min-w-48 flex-1">
          <span className="font-semibold">{lesson.studentName}</span>
          <span className="text-ink-soft"> · {lesson.subject}</span>
        </Text>
        {lesson.marks.map((mark) => (
          <Tag key={mark} tone="caution">
            {notConfirmed.marks[mark]}
          </Tag>
        ))}
        <ChoiceChips
          variant="segmented"
          label={notConfirmed.duration}
          labelHidden
          disabled={pending}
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
          {OUTCOME_BUTTONS.map(({ outcome, label, variant }) => (
            <Button
              key={outcome}
              type="submit"
              name="outcome"
              value={outcome}
              variant={variant}
              size="sm"
              disabled={pending}
            >
              {label}
            </Button>
          ))}
        </div>
        {state.message ? (
          <Text
            role="alert"
            size="small"
            tone="inherit"
            className="basis-full font-semibold text-on-status-critical"
          >
            {state.message}
          </Text>
        ) : null}
      </form>
    </li>
  );
}

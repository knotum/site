"use client";

import { X } from "lucide-react";
import {
  startTransition,
  useActionState,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type SubmitEvent,
} from "react";

import { ChoiceChips } from "@knotum/ui/forms/choice-chips";
import { Field, Input, Textarea } from "@knotum/ui/forms/field";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@knotum/ui/overlays/popover";
import { Button } from "@knotum/ui/primitives/button";
import { IconButton } from "@knotum/ui/primitives/icon-button";
import { Heading } from "@knotum/ui/typography/heading";
import { Text } from "@knotum/ui/typography/text";
import { cn } from "@knotum/ui/utils/cn";
import {
  editLesson as copy,
  recordCancellation as cancelCopy,
} from "@/content/lessons";
import { formatCents } from "@/lib/format";
import {
  fallbackFocus,
  useFreshOutcome,
  useHoldOnClose,
} from "@/lib/list-change";
import { submitKeepingFields, uncertainWhenLost } from "@/lib/submit-form";

import { DURATION_CHIPS } from "../model/add-lesson";
import {
  endTime,
  inputsChanged,
  inputsOf,
  pricedInputsChanged,
  type EditableLesson,
  type EditLessonState,
  type ResolvePayerState,
} from "../model/edit-lesson";
import { editLesson, resolveLessonPayer } from "../server/actions";
import { useReportOutcome, type Outcome } from "./confirm-outcome";
import { QuoteAmount } from "./quote-amount";
import { useOpenCancellation } from "./record-cancellation-dialog";
import { useQuote } from "./use-quote";
import { useShownAnswer } from "./use-shown-answer";
import { WriteAlert } from "./write-alert";

/** What a write answers whose own answer never reached the browser. */
const lost = (reread: boolean) => ({
  status: "uncertain" as const,
  message: reread ? copy.uncertain : copy.uncertainStale,
});
const saveOrUncertain = uncertainWhenLost(editLesson, lost);
const resolveOrUncertain = uncertainWhenLost(
  resolveLessonPayer,
  (reread): ResolvePayerState => lost(reread),
);

/**
 * "Neu ermitteln" (`resolve-payer`): its own form and server action, offered only on a row of a `payer_missing`
 * block. The row moves to its payer's block once the page is read again; a student who still has several payers
 * leaves it where it is, and the popover says so. After an open answer it is not offered again (`locked`): the
 * write is never retried.
 */
function ResolvePayer({
  lessonId,
  locked,
  busy,
  resolve,
  onSubmit,
  message,
}: {
  lessonId: string;
  locked: boolean;
  /** One of the popover's two writes runs. */
  busy: boolean;
  resolve: (form: FormData) => void;
  /** Prevents the submit while it may not go out. */
  onSubmit: (event: SubmitEvent<HTMLFormElement>) => void;
  message: string | undefined;
}) {
  return (
    <form
      action={resolve}
      onSubmit={onSubmit}
      className="flex flex-col items-start gap-2"
    >
      <input type="hidden" name="lessonId" value={lessonId} />
      {locked ? null : (
        <Button
          type="submit"
          variant="outline"
          size="sm"
          aria-disabled={busy || undefined}
          className="aria-disabled:opacity-60"
        >
          {copy.resolvePayer}
        </Button>
      )}
      {message === undefined ? null : <WriteAlert>{message}</WriteAlert>}
    </form>
  );
}

/**
 * The popover's form: every input holds its state from the lesson as the popover opened it, so a refused save
 * keeps what was entered. "Betrag" is the API's: the lesson's amount while day, start, duration and own rate are
 * as they were, the quote's for an unsaved change (asked for with the lesson's id, so it is what the save stores); such
 * a change is saved only while the quote for exactly these inputs is on screen, and not right after it came
 * (`settling`), so nobody bills an amount they did not see. "Speichern" and "Neu ermitteln" send once per
 * click and never beside each other: while one runs, a further submit of either is ignored, both buttons say so and no
 * field changes, so the answer stands beside what was sent.
 * Neither goes out again once one was stored, while the popover closes.
 * "Neu ermitteln" and "Absage eintragen" close the popover, so they ask to save or undo a change first. A lesson
 * charged on an invoice shows read-only, without "Speichern"; one on a closed credit account stays open, as the API
 * refuses only a change of its charge.
 * After an open answer (uncertain) it offers only "Schließen", which a double click on "Speichern" does not reach:
 * the page was read again, so the next opening starts from the lesson as stored, never from what this one opened
 * with. "Absage eintragen" opens B4 (L6) in the popover's place, except on a read-only lesson.
 */
function EditLessonForm({
  lesson,
  titleId,
  resolvePayer,
  onDone,
  onRecordCancellation,
  onPendingChange,
  onAnswered,
}: {
  lesson: EditableLesson;
  titleId: string;
  resolvePayer: boolean;
  /** Closes the popover: after a save, a resolved payer, "Abbrechen" or "Schließen". */
  onDone: () => void;
  /** Closes the popover and opens B4. */
  onRecordCancellation: () => void;
  /** Tells the popover while a write runs and just after an open answer, so it stays open until that is seen. */
  onPendingChange: (pending: boolean) => void;
  /** Tells the popover each write's answer as it comes, also when the row left meanwhile. */
  onAnswered: (answer: EditLessonState | ResolvePayerState) => void;
}) {
  // The lesson as the popover opened it: what a save compares against, and what the action is bound to.
  const [start] = useState(() => inputsOf(lesson));
  const [save] = useState(
    () => async (previous: EditLessonState, form: FormData) => {
      const answer = await saveOrUncertain(
        { lessonId: lesson.id, ...start },
        previous,
        form,
      );
      onAnswered(answer);
      return answer;
    },
  );
  const [state, submit, pending] = useActionState<EditLessonState, FormData>(
    save,
    { status: "idle" },
  );
  const [date, setDate] = useState(start.date);
  const [time, setTime] = useState(start.time);
  const startsOnChip = DURATION_CHIPS.includes(lesson.minutes);
  const [chip, setChip] = useState(startsOnChip ? start.minutes : "");
  const [otherMinutes, setOtherMinutes] = useState(
    startsOnChip ? "" : start.minutes,
  );
  const [rate, setRate] = useState(start.rate);
  const [note, setNote] = useState(start.note);
  const minutes = otherMinutes.trim() === "" ? chip : otherMinutes.trim();

  const [resolved, resolve, resolving] = useActionState<
    ResolvePayerState,
    FormData
  >(
    async (previous, form) => {
      const answer = await resolveOrUncertain(previous, form);
      onAnswered(answer);
      return answer;
    },
    { status: "idle" },
  );
  /** One of the two writes runs: the other waits for its answer. */
  const busy = pending || resolving;
  const uncertain =
    state.status === "uncertain" || resolved.status === "uncertain";
  const readOnly = lesson.charged || uncertain;
  const inputs = { date, time, minutes, rate, note };
  const changed = pricedInputsChanged(start, inputs);
  const unsaved = inputsChanged(start, inputs);
  const answered = useShownAnswer(state, pending, Object.values(inputs));
  /** The button that was pressed over an unsaved change, which it would lose: it does nothing until that is gone. */
  const [heldBack, setHeldBack] = useState<"resolve" | "cancellation">();
  const fresh = useFreshOutcome(uncertain);
  const quote = useQuote(
    {
      studentId: lesson.studentId,
      date,
      time,
      minutes,
      rate,
      lesson: { id: lesson.id, rate: start.rate },
    },
    changed && !readOnly,
  );
  /** Inputs no quote can be asked for change nothing either: "Speichern" then answers what is missing. */
  const unquoted =
    quote.pending || quote.failed || quote.refusedRate !== undefined;

  const id = useId();
  /** Set from a submit until its write answered, as `pending` turns true only on React's next render. */
  const inFlight = useRef(false);
  /** The popover is done: a write was stored, or there was nothing to store. */
  const stored =
    state.status === "saved" ||
    state.status === "unchanged" ||
    resolved.status === "resolved";
  // A layout effect: released with the commit that shows the answer, so a click right after it is not swallowed.
  // Not after a stored write: the popover is still there for a moment while it closes.
  useLayoutEffect(() => {
    if (!busy && !stored) inFlight.current = false;
  }, [busy, stored]);
  useEffect(() => {
    onPendingChange(busy || fresh);
  }, [busy, fresh, onPendingChange]);
  useEffect(() => {
    if (stored) onDone();
  }, [stored, onDone]);
  // An open answer takes the pressed button away: the focus it held stays in the popover.
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (uncertain && document.activeElement === document.body)
      closeRef.current?.focus();
  }, [uncertain]);

  return (
    <>
      {resolvePayer && !lesson.charged ? (
        <ResolvePayer
          lessonId={lesson.id}
          locked={readOnly}
          busy={busy}
          resolve={resolve}
          onSubmit={(event) => {
            if (inFlight.current || busy || unsaved) {
              event.preventDefault();
              if (unsaved) setHeldBack("resolve");
              return;
            }
            inFlight.current = true;
            onPendingChange(true);
          }}
          message={
            heldBack === "resolve" && unsaved
              ? copy.unsaved
              : resolving || !("message" in resolved)
                ? undefined
                : resolved.message
          }
        />
      ) : null}
      <form
        action={submit}
        aria-labelledby={titleId}
        onSubmit={(event) => {
          if (
            readOnly ||
            inFlight.current ||
            busy ||
            unquoted ||
            quote.settling
          ) {
            event.preventDefault();
            return;
          }
          inFlight.current = true;
          // Not left to the effect: the row behind holds its own writes back from the same render on.
          onPendingChange(true);
          submitKeepingFields(event, submit);
        }}
        className="flex flex-col gap-3"
      >
        <input type="hidden" name="minutes" value={minutes} />
        <div className="flex flex-wrap gap-3">
          <Field label={copy.date} htmlFor={`${id}-date`}>
            <Input
              id={`${id}-date`}
              name="date"
              type="date"
              readOnly={readOnly || busy}
              value={date}
              onChange={(event) => setDate(event.currentTarget.value)}
            />
          </Field>
          <Field label={copy.time} htmlFor={`${id}-time`}>
            <Input
              id={`${id}-time`}
              name="time"
              type="time"
              readOnly={readOnly || busy}
              value={time}
              onChange={(event) => setTime(event.currentTarget.value)}
            />
          </Field>
          <Field label={copy.end} htmlFor={`${id}-end`}>
            <output
              id={`${id}-end`}
              className="flex min-h-10 items-center text-small tabular-nums"
            >
              {endTime(time, minutes)}
            </output>
          </Field>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <ChoiceChips
            variant="segmented"
            label={copy.duration}
            disabled={lesson.charged}
            readOnly={busy || uncertain}
            value={otherMinutes.trim() === "" ? chip : ""}
            onChange={(value) => {
              setChip(value);
              setOtherMinutes("");
            }}
            options={DURATION_CHIPS.map((choice) => ({
              value: String(choice),
              label:
                String(choice) === chip && otherMinutes.trim() === ""
                  ? copy.minutes.replace("{minutes}", String(choice))
                  : String(choice),
            }))}
          />
          <Field
            label={copy.otherDuration}
            htmlFor={`${id}-other`}
            hint={copy.otherDurationHint}
          >
            <Input
              id={`${id}-other`}
              type="number"
              inputMode="numeric"
              min={15}
              max={1440}
              step={15}
              readOnly={readOnly || busy}
              value={otherMinutes}
              onChange={(event) => setOtherMinutes(event.currentTarget.value)}
              className="w-24"
            />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field
            label={copy.rate}
            htmlFor={`${id}-rate`}
            hint={copy.rateHint}
            error={quote.refusedRate}
          >
            <Input
              id={`${id}-rate`}
              name="rate"
              inputMode="decimal"
              autoComplete="off"
              readOnly={readOnly || busy}
              value={rate}
              onChange={(event) => setRate(event.currentTarget.value)}
            />
          </Field>
          <Field label={copy.amount} htmlFor={`${id}-amount`}>
            {changed ? (
              <QuoteAmount id={`${id}-amount`} quote={quote} />
            ) : (
              <output
                id={`${id}-amount`}
                className="flex min-h-10 items-center text-small font-semibold tabular-nums"
              >
                {formatCents(lesson.amountCents)}
              </output>
            )}
          </Field>
        </div>
        <Field label={copy.note} htmlFor={`${id}-note`}>
          <Textarea
            id={`${id}-note`}
            name="note"
            rows={2}
            maxLength={2000}
            readOnly={readOnly || busy}
            value={note}
            onChange={(event) => setNote(event.currentTarget.value)}
          />
        </Field>
        {lesson.charged ? (
          <Text size="small" tone="muted">
            {copy.charged}
          </Text>
        ) : null}
        {answered ? <WriteAlert>{answered.message}</WriteAlert> : null}
        {heldBack === "cancellation" && unsaved ? (
          <WriteAlert>{copy.unsaved}</WriteAlert>
        ) : null}
        <div className="flex flex-wrap justify-end gap-2">
          {readOnly ? null : (
            <Button
              type="button"
              variant="outline"
              size="sm"
              aria-haspopup="dialog"
              onClick={() => {
                if (inFlight.current || busy) return;
                if (unsaved) setHeldBack("cancellation");
                else onRecordCancellation();
              }}
              className="me-auto"
            >
              {cancelCopy.open}
            </Button>
          )}
          <Button
            ref={closeRef}
            type="button"
            variant="ghost"
            size="sm"
            aria-disabled={fresh || undefined}
            className="aria-disabled:opacity-60"
            onClick={onDone}
          >
            {readOnly ? copy.close : copy.cancel}
          </Button>
          {readOnly ? null : (
            <Button
              type="submit"
              variant="secondary"
              size="sm"
              aria-describedby={unquoted ? `${id}-amount` : undefined}
              aria-disabled={busy || unquoted || quote.settling || undefined}
              className="aria-disabled:opacity-60"
            >
              {copy.submit}
            </Button>
          )}
        </div>
      </form>
    </>
  );
}

/**
 * "Termin bearbeiten" on a row A2 lists (docs/specs/admin-app.md, A2 and L2, Q9): the trigger holds what the row
 * shows (`children`) and opens the popover beside it; each opening starts from the lesson as the page last read
 * it. Escape, "Abbrechen", "Schließen" and a click outside close it, sending nothing; while a write runs, it does
 * not close. `resolvePayer` offers "Neu ermitteln", for a row of a `payer_missing` block only. "Absage eintragen"
 * closes the popover and opens B4 (L6, AD-16: B4 opens only from here), which returns focus to the trigger, or to
 * `listHeadingId` once the row has left its list. A write's answer that its row took off the page unseen shows above
 * the lists (`ConfirmOutcomeProvider`), and the focus that left with it goes to `listHeadingId`. The popover is not
 * modal: a row with writes of its own hears by `onWritingChange` while one runs here, and holds its own back.
 */
export function EditLessonPopover({
  lesson,
  resolvePayer = false,
  listHeadingId,
  onWritingChange,
  className,
  children,
}: {
  lesson: EditableLesson;
  resolvePayer?: boolean;
  /** The heading of the row's list; without one, B4's provider names where focus goes. */
  listHeadingId?: string;
  /** Tells the row while a write of the popover runs, and for a moment after an open answer. */
  onWritingChange?: (writing: boolean) => void;
  /** The trigger's layout in its row. */
  className?: string;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const report = useReportOutcome();
  /** An open answer the popover shows, until it is closed; and whether the row, with the popover, has left. */
  const openAnswer = useRef<Outcome>(undefined);
  const left = useRef(false);
  /** Set once a write ran: the row may leave with the page read again and take the focus with it. */
  const wrote = useRef(false);
  useHoldOnClose(open);
  const [opening, setOpening] = useState(0);
  const titleId = useId();
  /** While a write runs, closing is ignored: its answer shows in the popover. */
  const writing = useRef(false);
  const close = useCallback(() => {
    if (writing.current) return;
    openAnswer.current = undefined;
    setOpen(false);
  }, []);
  const trackWrite = useCallback(
    (pending: boolean) => {
      writing.current = pending;
      if (pending) wrote.current = true;
      onWritingChange?.(pending);
    },
    [onWritingChange],
  );
  const onAnswered = (answer: EditLessonState | ResolvePayerState) => {
    if (!("message" in answer)) {
      // Nothing was sent for an unchanged lesson: what is open about it stays open.
      if (answer.status !== "unchanged")
        startTransition(() => report?.({ lessonId: lesson.id }));
      return;
    }
    const outcome = {
      lessonId: lesson.id,
      lesson: [
        lesson.studentName,
        lesson.cancellation.day,
        lesson.cancellation.time,
      ].join(", "),
      message: answer.message,
      uncertain: true,
    };
    if (left.current) startTransition(() => report?.(outcome));
    else if (answer.status === "uncertain") openAnswer.current = outcome;
  };
  useEffect(() => {
    left.current = false;
    return () => {
      left.current = true;
      if (openAnswer.current) report?.(openAnswer.current);
      if (!wrote.current) return;
      // After the effects of the same commit: a list that moves the focus to the next row comes first.
      queueMicrotask(() => {
        const active = document.activeElement;
        if (active === null || active === document.body)
          fallbackFocus(listHeadingId)?.focus({ preventScroll: true });
      });
    };
  }, [report, listHeadingId]);

  const trigger = useRef<HTMLButtonElement>(null);
  const openB4 = useOpenCancellation();
  /** Set while the popover closes for B4, which takes the focus. */
  const cancelling = useRef(false);
  const openCancellation = () => {
    if (writing.current) return;
    cancelling.current = true;
    setOpen(false);
    openB4(lesson, trigger.current, listHeadingId);
  };

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        if (!next) return close();
        setOpening((count) => count + 1);
        setOpen(true);
      }}
    >
      <PopoverTrigger>
        <Button
          ref={trigger}
          type="button"
          variant="ghost"
          size="sm"
          className={cn(
            "-mx-2 min-w-0 justify-start rounded-lg px-2 text-start font-normal text-ink",
            className,
          )}
        >
          <span className="sr-only">{copy.open}: </span>
          {children}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        label={copy.title}
        align="start"
        // B4 takes focus when it opens from here, and gives it back to the trigger when it closes.
        onCloseAutoFocus={(event) => {
          if (cancelling.current) event.preventDefault();
          cancelling.current = false;
        }}
        scrollable
        className="flex w-md flex-col gap-3 p-4 whitespace-normal"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 flex-col">
            <Heading as="h2" size="title" id={titleId}>
              {copy.title}
            </Heading>
            <Text size="caption" tone="muted" className="tabular-nums">
              {copy.planned
                .replace("{name}", lesson.studentName)
                .replace("{time}", lesson.planned)}
            </Text>
          </div>
          <IconButton
            size="sm"
            aria-label={copy.close}
            onClick={close}
            className="shrink-0"
          >
            <X aria-hidden className="size-4" />
          </IconButton>
        </div>
        {/* Keyed by the opening: each one starts from the lesson as the page last read it. */}
        <EditLessonForm
          key={opening}
          lesson={lesson}
          titleId={titleId}
          resolvePayer={resolvePayer}
          onDone={close}
          onRecordCancellation={openCancellation}
          onPendingChange={trackWrite}
          onAnswered={onAnswered}
        />
      </PopoverContent>
    </Popover>
  );
}

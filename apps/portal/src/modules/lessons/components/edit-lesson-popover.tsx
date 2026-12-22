"use client";

import { X } from "lucide-react";
import {
  useActionState,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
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
import { holdWrites } from "@/lib/list-change";
import { submitKeepingFields, uncertainWhenLost } from "@/lib/submit-form";

import { DURATION_CHIPS } from "../model/add-lesson";
import {
  endTime,
  inputsOf,
  pricedInputsChanged,
  type EditableLesson,
  type EditLessonState,
  type ResolvePayerState,
} from "../model/edit-lesson";
import { editLesson, resolveLessonPayer } from "../server/actions";
import { QuoteAmount } from "./quote-amount";
import { useOpenCancellation } from "./record-cancellation-dialog";
import { useQuote } from "./use-quote";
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
  onResolved,
  onUncertain,
  onPendingChange,
}: {
  lessonId: string;
  locked: boolean;
  onResolved: () => void;
  onUncertain: () => void;
  onPendingChange: (pending: boolean) => void;
}) {
  const [state, resolve, pending] = useActionState<ResolvePayerState, FormData>(
    resolveOrUncertain,
    { status: "idle" },
  );
  useEffect(() => {
    onPendingChange(pending);
  }, [pending, onPendingChange]);
  useEffect(() => {
    if (state.status === "resolved") onResolved();
    if (state.status === "uncertain") onUncertain();
  }, [state, onResolved, onUncertain]);

  return (
    <form
      action={resolve}
      onSubmit={(event) => {
        if (pending) event.preventDefault();
      }}
      className="flex flex-col items-start gap-2"
    >
      <input type="hidden" name="lessonId" value={lessonId} />
      {locked ? null : (
        <Button
          type="submit"
          variant="outline"
          size="sm"
          aria-disabled={pending || undefined}
          className="aria-disabled:opacity-60"
        >
          {copy.resolvePayer}
        </Button>
      )}
      {pending ||
      state.status === "idle" ||
      state.status === "resolved" ? null : (
        <WriteAlert>{state.message}</WriteAlert>
      )}
    </form>
  );
}

/**
 * The popover's form: every input holds its state from the lesson as the popover opened it, so a refused save
 * keeps what was entered. "Betrag" is the API's: the lesson's amount while day, start, duration and own rate are
 * as they were, the quote's for an unsaved change; such a change is saved only while the quote for exactly these
 * inputs is on screen, so nobody bills an amount they did not see. "Speichern" sends once per click; while it runs,
 * a further submit is ignored and the button says so. A lesson charged on an invoice shows read-only, without "Speichern".
 * After an open answer (uncertain) it offers only "Schließen": the page was read again, so the next opening
 * starts from the lesson as stored, never from what this one opened with. "Absage eintragen" opens B4 (L6) in
 * the popover's place, except on a read-only lesson.
 */
function EditLessonForm({
  lesson,
  titleId,
  resolvePayer,
  onDone,
  onRecordCancellation,
  onPendingChange,
}: {
  lesson: EditableLesson;
  titleId: string;
  resolvePayer: boolean;
  /** Closes the popover: after a save, a resolved payer, "Abbrechen" or "Schließen". */
  onDone: () => void;
  /** Closes the popover and opens B4. */
  onRecordCancellation: () => void;
  /** Tells the popover while a write runs, so it stays open until the answer. */
  onPendingChange: (pending: boolean) => void;
}) {
  // The lesson as the popover opened it: what a save compares against, and what the action is bound to.
  const [start] = useState(() => inputsOf(lesson));
  const [save] = useState(() =>
    saveOrUncertain.bind(null, { lessonId: lesson.id, ...start }),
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

  const [resolveUncertain, setResolveUncertain] = useState(false);
  const onResolveUncertain = useCallback(() => setResolveUncertain(true), []);
  const uncertain = state.status === "uncertain" || resolveUncertain;
  const readOnly = lesson.charged || uncertain;
  const changed = pricedInputsChanged(start, {
    date,
    time,
    minutes,
    rate,
    note,
  });
  const quote = useQuote(
    { studentId: lesson.studentId, date, time, minutes, rate },
    changed && !readOnly,
  );
  /** Inputs no quote can be asked for change nothing either: "Speichern" then answers what is missing. */
  const unquoted =
    quote.pending || quote.failed || quote.refusedRate !== undefined;

  const id = useId();
  /** Set from the submit until the save answered, as `pending` turns true only on React's next render. */
  const inFlight = useRef(false);
  // A layout effect: released with the commit that shows the answer, so a click right after it is not swallowed.
  useLayoutEffect(() => {
    if (!pending) inFlight.current = false;
  }, [pending]);
  useEffect(() => {
    onPendingChange(pending);
  }, [pending, onPendingChange]);
  useEffect(() => {
    if (state.status === "saved") onDone();
  }, [state, onDone]);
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
          onResolved={onDone}
          onUncertain={onResolveUncertain}
          onPendingChange={onPendingChange}
        />
      ) : null}
      <form
        action={submit}
        aria-labelledby={titleId}
        onSubmit={(event) => {
          if (readOnly || inFlight.current || pending || unquoted) {
            event.preventDefault();
            return;
          }
          inFlight.current = true;
          submitKeepingFields(event, submit);
        }}
        className="flex flex-col gap-3"
      >
        <input type="hidden" name="minutes" value={minutes} />
        <div className="grid grid-cols-3 gap-3">
          <Field label={copy.date} htmlFor={`${id}-date`}>
            <Input
              id={`${id}-date`}
              name="date"
              type="date"
              readOnly={readOnly}
              value={date}
              onChange={(event) => setDate(event.currentTarget.value)}
            />
          </Field>
          <Field label={copy.time} htmlFor={`${id}-time`}>
            <Input
              id={`${id}-time`}
              name="time"
              type="time"
              readOnly={readOnly}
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
            disabled={readOnly}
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
              readOnly={readOnly}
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
              readOnly={readOnly}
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
            readOnly={readOnly}
            value={note}
            onChange={(event) => setNote(event.currentTarget.value)}
          />
        </Field>
        {lesson.charged ? (
          <Text size="small" tone="muted">
            {copy.charged}
          </Text>
        ) : null}
        {/* Gone while a save runs, so the same refusal again is a new alert, announced again. */}
        {!pending &&
        (state.status === "refused" || state.status === "uncertain") ? (
          <WriteAlert>{state.message}</WriteAlert>
        ) : null}
        <div className="flex flex-wrap justify-end gap-2">
          {readOnly ? null : (
            <Button
              type="button"
              variant="outline"
              size="sm"
              aria-haspopup="dialog"
              onClick={() => {
                if (!inFlight.current && !pending) onRecordCancellation();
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
              aria-disabled={pending || unquoted || undefined}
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
 * `listHeadingId` once the row has left its list.
 */
export function EditLessonPopover({
  lesson,
  resolvePayer = false,
  listHeadingId,
  className,
  children,
}: {
  lesson: EditableLesson;
  resolvePayer?: boolean;
  /** The heading of the row's list; without one, B4's provider names where focus goes. */
  listHeadingId?: string;
  /** The trigger's layout in its row. */
  className?: string;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [opening, setOpening] = useState(0);
  const titleId = useId();
  /** While a write runs, closing is ignored: its answer shows in the popover. */
  const writing = useRef(false);
  const close = useCallback(() => {
    if (!writing.current) setOpen(false);
  }, []);
  /** Closes by one of the popover's own controls: the row below it comes under the pointer, so writes wait. */
  const leave = useCallback(() => {
    if (writing.current) return;
    holdWrites();
    close();
  }, [close]);
  const trackWrite = useCallback((pending: boolean) => {
    writing.current = pending;
  }, []);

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
          <IconButton size="sm" aria-label={copy.close} onClick={leave}>
            <X aria-hidden className="size-4" />
          </IconButton>
        </div>
        {/* Keyed by the opening: each one starts from the lesson as the page last read it. */}
        <EditLessonForm
          key={opening}
          lesson={lesson}
          titleId={titleId}
          resolvePayer={resolvePayer}
          onDone={leave}
          onRecordCancellation={openCancellation}
          onPendingChange={trackWrite}
        />
      </PopoverContent>
    </Popover>
  );
}

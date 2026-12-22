"use client";

import { X } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  useActionState,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type RefObject,
} from "react";

import { Checkbox } from "@knotum/ui/forms/checkbox";
import { ChoiceChips } from "@knotum/ui/forms/choice-chips";
import { Field, Input, Textarea } from "@knotum/ui/forms/field";
import { Select } from "@knotum/ui/forms/select";
import { Dialog } from "@knotum/ui/overlays/dialog";
import { Button } from "@knotum/ui/primitives/button";
import { IconButton } from "@knotum/ui/primitives/icon-button";
import { Tag } from "@knotum/ui/primitives/tag";
import { Heading } from "@knotum/ui/typography/heading";
import { Text } from "@knotum/ui/typography/text";
import { RegionFailed } from "@/components/layout/region-boundary";
import { addLesson as copy } from "@/content/lessons";
import { useCloseOnceSeen, useHoldOnClose } from "@/lib/list-change";
import { submitKeepingFields, uncertainWhenLost } from "@/lib/submit-form";

import {
  DEFAULT_MINUTES,
  DURATION_CHIPS,
  type AddLessonOptions,
  type AddLessonState,
  type PayerView,
} from "../model/add-lesson";
import { addLesson, readStudentPayer } from "../server/actions";
import { QuoteAmount } from "./quote-amount";
import { useQuote, type Quote } from "./use-quote";

const addOrUncertain = uncertainWhenLost(
  addLesson,
  (reread): AddLessonState => ({
    status: "uncertain",
    message: reread ? copy.uncertain : copy.uncertainStale,
  }),
);

/** The API's payer read for the chosen student, for its `ambiguous` mark; `failed` when it gave no answer. */
function usePayer(studentId: string): PayerView | "failed" | undefined {
  const [answer, setAnswer] = useState<{
    id: string;
    view: PayerView | null;
  }>();
  useEffect(() => {
    if (studentId === "") return;
    let current = true;
    readStudentPayer(studentId).then(
      (view) => current && setAnswer({ id: studentId, view }),
      () => current && setAnswer({ id: studentId, view: null }),
    );
    return () => {
      current = false;
    };
  }, [studentId]);
  return answer?.id === studentId ? (answer.view ?? "failed") : undefined;
}

/**
 * "Als gehalten abhaken" for the lesson's `start`: ticked when the API's quote says a lesson starting then can be
 * held (`holdable`), until the maintainer ticks or unticks it. A tick counts for its start only, so another start
 * takes the API's answer again; a box unticked by hand stays so. `undecided`: that answer is on its way.
 */
function useHeld(start: string, quote: Quote) {
  const [own, setOwn] = useState<{ start: string; held: boolean }>();
  const [said, setSaid] = useState<{ start: string; holdable: boolean }>();
  const holdable = quote.quoted?.holdable;
  if (
    holdable !== undefined &&
    (said?.start !== start || said.holdable !== holdable)
  ) {
    setSaid({ start, holdable });
  }
  const answer = said?.start === start ? said.holdable : undefined;
  const chosen = own && (!own.held || own.start === start) ? own : undefined;
  return {
    held: chosen?.held ?? answer ?? false,
    /** Ticked or unticked by hand; undefined while the box follows the API. */
    chosenHeld: chosen?.held,
    undecided: !chosen && answer === undefined && quote.pending,
    setHeld: (held: boolean) => setOwn({ start, held }),
  };
}

/**
 * The form of A4: every field holds its state, so a refused create keeps what was entered. "Eintragen" sends
 * once per click: while the create runs, a further submit is ignored and the button says so (`aria-disabled`,
 * still focusable). It closes only once the API created the lesson. A lesson created as held is billed as it is, so
 * it is sent only while the API's quote for exactly these inputs is on screen; one left unticked is sent as soon as
 * the API said whether it starts ticked. Nothing is sent right after such an answer (`settling`).
 */
function AddLessonForm({
  titleId,
  options,
  stale,
  onCreated,
  onCancel,
  onPendingChange,
}: {
  titleId: string;
  options: AddLessonOptions;
  /** The page could not be read again, so no answer claims that it was. */
  stale: boolean;
  onCreated: () => void;
  onCancel: () => void;
  /** Tells the dialog while a create runs, so it stays open until the answer. */
  onPendingChange: (pending: boolean) => void;
}) {
  const [state, submit, pending] = useActionState<AddLessonState, FormData>(
    addOrUncertain,
    { status: "idle" },
  );
  const [studentId, setStudentId] = useState("");
  const [subject, setSubject] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [chip, setChip] = useState(String(DEFAULT_MINUTES));
  const [otherMinutes, setOtherMinutes] = useState("");
  const [rate, setRate] = useState("");
  const [note, setNote] = useState("");
  const minutes = otherMinutes.trim() === "" ? chip : otherMinutes.trim();

  const quote = useQuote({ studentId, date, time, minutes, rate });
  const payer = usePayer(studentId);
  const { held, chosenHeld, undecided, setHeld } = useHeld(
    `${date} ${time}`,
    quote,
  );
  const { quoted, refusedRate } = quote;
  /** Inputs no quote can be asked for create nothing either: "Eintragen" then answers what is missing. */
  const unquoted =
    undecided ||
    (held && (quote.pending || quote.failed || refusedRate !== undefined));

  /** A refusal is about what was entered, so it goes once that changes; an open outcome stays. */
  const inputs = JSON.stringify([
    studentId,
    subject,
    date,
    time,
    minutes,
    rate,
    note,
    chosenHeld,
  ]);
  const [shown, setShown] = useState({ state, inputs });
  if (shown.state !== state) setShown({ state, inputs });
  const answered =
    !pending &&
    (state.status === "uncertain" ||
      (state.status === "refused" && shown.inputs === inputs))
      ? state
      : undefined;

  const id = useId();
  const studentRef = useRef<HTMLDivElement>(null);
  /**
   * Set from the submit until the create was refused or its outcome is open. `pending` turns true only on React's
   * next render; the ref also drops a submit that arrives before it (two submits in one task), and one that arrives
   * while the dialog of a created lesson closes. Belt and braces, as a second create would be a second lesson.
   */
  const inFlight = useRef(false);

  // Opening the dialog moves focus to its first field, the student. Focusing it while the form mounts keeps it
  // there: Radix moves focus into the dialog only when it is not inside already.
  useEffect(() => {
    studentRef.current
      ?.querySelector<HTMLElement>('[role="combobox"]')
      ?.focus();
  }, []);

  // Layout effects: a passive one may run after the first click on the answer just shown, and swallow it.
  useLayoutEffect(() => {
    onPendingChange(pending);
    // Created, the form stays locked while its dialog closes; the next opening mounts a new one.
    if (!pending && state.status !== "created") inFlight.current = false;
  }, [pending, state, onPendingChange]);

  useEffect(() => {
    if (state.status === "created") onCreated();
  }, [state, onCreated]);

  return (
    <form
      aria-labelledby={titleId}
      onSubmit={(event) => {
        if (inFlight.current || pending || unquoted || quote.settling) {
          event.preventDefault();
          return;
        }
        inFlight.current = true;
        submitKeepingFields(event, submit);
      }}
      className="flex flex-col gap-4"
    >
      <input type="hidden" name="student_id" value={studentId} />
      <input type="hidden" name="subject" value={subject} />
      <input type="hidden" name="minutes" value={minutes} />
      <div className="grid gap-4 sm:grid-cols-2">
        <div ref={studentRef}>
          <Select
            label={copy.student}
            value={studentId}
            onChange={setStudentId}
            options={[
              { value: "", label: copy.studentPlaceholder },
              ...options.students.map(({ id: value, name }) => ({
                value,
                label: name,
              })),
            ]}
          />
        </div>
        <div>
          <Text
            as="p"
            id={`${id}-payer`}
            size="small"
            className="mb-1.5 font-semibold"
          >
            {copy.payer}
          </Text>
          <div
            aria-labelledby={`${id}-payer`}
            role="group"
            className="flex min-h-10 flex-wrap items-center gap-2 text-small"
          >
            {typeof payer === "object" && payer.ambiguous ? (
              <Tag tone="caution">{copy.payerAmbiguous}</Tag>
            ) : quoted && quoted.payerName !== null ? (
              <span>{quoted.payerName}</span>
            ) : null}
            {payer === "failed" ? (
              <Tag tone="caution">{copy.payerFailed}</Tag>
            ) : null}
          </div>
        </div>
      </div>
      <ChoiceChips
        label={copy.subject}
        value={subject}
        onChange={setSubject}
        options={options.subjects.map((label) => ({ value: label, label }))}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={copy.date} htmlFor={`${id}-date`}>
          <Input
            id={`${id}-date`}
            name="date"
            type="date"
            value={date}
            onChange={(event) => setDate(event.currentTarget.value)}
          />
        </Field>
        <Field label={copy.time} htmlFor={`${id}-time`}>
          <Input
            id={`${id}-time`}
            name="time"
            type="time"
            value={time}
            onChange={(event) => setTime(event.currentTarget.value)}
          />
        </Field>
      </div>
      <div className="flex flex-wrap items-end gap-4">
        <ChoiceChips
          variant="segmented"
          label={copy.duration}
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
            value={otherMinutes}
            onChange={(event) => setOtherMinutes(event.currentTarget.value)}
            className="w-28"
          />
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label={copy.rate}
          htmlFor={`${id}-rate`}
          hint={copy.rateHint}
          error={refusedRate}
        >
          <Input
            id={`${id}-rate`}
            name="rate"
            inputMode="decimal"
            autoComplete="off"
            value={rate}
            onChange={(event) => setRate(event.currentTarget.value)}
          />
        </Field>
        <Field label={copy.amount} htmlFor={`${id}-amount`}>
          <QuoteAmount id={`${id}-amount`} quote={quote} />
        </Field>
      </div>
      <Field label={copy.note} htmlFor={`${id}-note`}>
        <Textarea
          id={`${id}-note`}
          name="note"
          rows={2}
          maxLength={2000}
          value={note}
          onChange={(event) => setNote(event.currentTarget.value)}
        />
      </Field>
      <Checkbox
        name="held"
        checked={held}
        onCheckedChange={setHeld}
        label={copy.held}
      />
      {answered ? (
        <Text
          role="alert"
          size="small"
          tone="inherit"
          className="font-semibold text-on-status-critical"
        >
          {answered.status === "uncertain" && stale
            ? copy.uncertainStale
            : answered.message}
        </Text>
      ) : null}
      <div className="flex flex-wrap justify-end gap-2">
        <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
          {copy.cancel}
        </Button>
        <Button
          type="submit"
          variant="secondary"
          size="sm"
          aria-describedby={unquoted ? `${id}-amount` : undefined}
          aria-disabled={pending || unquoted || quote.settling || undefined}
          className="aria-disabled:opacity-60"
        >
          {copy.submit}
        </Button>
      </div>
    </form>
  );
}

/**
 * "Termin eintragen" on A2 (docs/specs/admin-app.md, AD-16 and L3) and its dialog A4. Focus moves to the first
 * field when it opens and back to this button when it closes, by "Abbrechen", Escape or a created lesson; each
 * opening starts an empty form. While a create runs, the dialog does not close.
 *
 * `options` is undefined when their read failed: the dialog goes on with the last ones it had, so an answer and
 * what was entered stay on screen; without any, the region's error state stands here.
 */
export function AddLessonDialog({
  options: latest,
}: {
  options: AddLessonOptions | undefined;
}) {
  const [options, setOptions] = useState(latest);
  if (latest !== undefined && latest !== options) setOptions(latest);
  return options ? (
    <AddLesson options={options} stale={latest === undefined} />
  ) : (
    <AddLessonFailed />
  );
}

function AddLessonFailed() {
  const router = useRouter();
  return <RegionFailed title={copy.open} retry={() => router.refresh()} />;
}

function AddLesson({
  options,
  stale,
}: {
  options: AddLessonOptions;
  stale: boolean;
}) {
  const [open, setOpen] = useState(false);
  useHoldOnClose(open);
  const [opening, setOpening] = useState(0);
  const trigger = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  /** While a create runs, closing is ignored: its answer, created or not, shows in the dialog. */
  const creating = useRef(false);
  const close = useCallback(() => {
    if (!creating.current) setOpen(false);
  }, []);
  const dismiss = useCloseOnceSeen(open, close);
  const trackCreate = useCallback((pending: boolean) => {
    creating.current = pending;
  }, []);

  return (
    <>
      <Button
        ref={trigger}
        size="sm"
        aria-haspopup="dialog"
        onClick={() => {
          setOpening((count) => count + 1);
          setOpen(true);
        }}
      >
        {copy.open}
      </Button>
      <Dialog
        open={open}
        onClose={dismiss}
        labelledBy={titleId}
        returnFocusRef={trigger as RefObject<HTMLElement | null>}
        className="max-h-dvh max-w-xl overflow-y-auto"
      >
        <div className="mb-4 flex items-center justify-between gap-3">
          <Heading as="h2" size="title" id={titleId}>
            {copy.title}
          </Heading>
          <IconButton size="sm" aria-label={copy.close} onClick={dismiss}>
            <X aria-hidden className="size-4" />
          </IconButton>
        </div>
        <AddLessonForm
          key={opening}
          titleId={titleId}
          options={options}
          stale={stale}
          onCreated={close}
          onCancel={dismiss}
          onPendingChange={trackCreate}
        />
      </Dialog>
    </>
  );
}

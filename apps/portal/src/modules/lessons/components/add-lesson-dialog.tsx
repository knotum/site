"use client";

import { X } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  useActionState,
  useCallback,
  useEffect,
  useId,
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
import { formatCents } from "@/lib/format";
import { submitKeepingFields, uncertainWhenLost } from "@/lib/submit-form";

import {
  DEFAULT_MINUTES,
  DURATION_CHIPS,
  type AddLessonOptions,
  type AddLessonState,
  type PayerView,
  type QuoteInput,
  type QuoteView,
} from "../model/add-lesson";
import { addLesson, quoteLesson, readStudentPayer } from "../server/actions";

/** How long the inputs rest before the dialog asks for a quote: typing a rate asks once, not per key. */
const QUOTE_DELAY_MS = 300;

const addOrUncertain = uncertainWhenLost<AddLessonState>(
  addLesson,
  (reread) => ({
    status: "uncertain",
    message: reread ? copy.uncertain : copy.uncertainStale,
  }),
);

/**
 * The API's quote for the inputs on screen, or `pending` while it is asked for; undefined until student, day,
 * time and minutes are set. An answer for inputs that changed meanwhile is never shown. `retry` asks again.
 */
function useQuote(input: QuoteInput) {
  const [answer, setAnswer] = useState<{ key: string; view: QuoteView }>();
  const [attempt, setAttempt] = useState(0);
  const key = JSON.stringify([input, attempt]);
  const ready =
    input.studentId !== "" &&
    input.date !== "" &&
    input.time !== "" &&
    input.minutes !== "";

  useEffect(() => {
    if (!ready) return;
    let current = true;
    const timer = setTimeout(() => {
      const [asked] = JSON.parse(key) as [QuoteInput, number];
      quoteLesson(asked).then(
        (view) => current && setAnswer({ key, view }),
        () => current && setAnswer({ key, view: { status: "failed" } }),
      );
    }, QUOTE_DELAY_MS);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [key, ready]);

  const quote: QuoteView | "pending" | undefined = !ready
    ? undefined
    : answer?.key === key
      ? answer.view
      : "pending";
  return { quote, retry: () => setAttempt((count) => count + 1) };
}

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
 * The form of A4: every field holds its state, so a refused create keeps what was entered. "Eintragen" sends
 * once per click: while the create runs, a further submit is ignored and the button says so (`aria-disabled`,
 * still focusable). It closes only once the API created the lesson. A lesson created as held is billed as it is, so
 * it is sent only while the API's quote for exactly these inputs is on screen; one left unticked is sent at once.
 */
function AddLessonForm({
  titleId,
  options,
  onCreated,
  onCancel,
  onPendingChange,
}: {
  titleId: string;
  options: AddLessonOptions;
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
  const [held, setHeld] = useState(true);
  const minutes = otherMinutes.trim() === "" ? chip : otherMinutes.trim();

  const { quote, retry } = useQuote({ studentId, date, time, minutes, rate });
  const payer = usePayer(studentId);
  const view = typeof quote === "object" ? quote : undefined;
  const quoted = view?.status === "quoted" ? view : undefined;
  const refusedRate = view?.status === "failed" ? view.rateMessage : undefined;
  const quoteFailed = view?.status === "failed" && refusedRate === undefined;
  /** Inputs no quote can be asked for create nothing either: "Eintragen" then answers what is missing. */
  const unquoted = held && (quote === "pending" || view?.status === "failed");

  const id = useId();
  const studentRef = useRef<HTMLDivElement>(null);
  const amountRef = useRef<HTMLOutputElement>(null);
  /**
   * Set from the submit until the create answered. `pending` turns true only on React's next render; the ref
   * also drops a submit that arrives before it (two submits in one task). Belt and braces, as a second create
   * would be a second lesson.
   */
  const inFlight = useRef(false);

  // Opening the dialog moves focus to its first field, the student. Focusing it while the form mounts keeps it
  // there: Radix moves focus into the dialog only when it is not inside already.
  useEffect(() => {
    studentRef.current
      ?.querySelector<HTMLElement>('[role="combobox"]')
      ?.focus();
  }, []);

  useEffect(() => {
    onPendingChange(pending);
  }, [pending, onPendingChange]);

  useEffect(() => {
    if (!pending) inFlight.current = false;
  }, [pending]);

  useEffect(() => {
    if (state.status === "created") onCreated();
  }, [state, onCreated]);

  return (
    <form
      aria-labelledby={titleId}
      onSubmit={(event) => {
        if (inFlight.current || pending || unquoted) {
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
          <div className="flex min-h-10 flex-wrap items-center gap-2 text-small">
            <output
              ref={amountRef}
              id={`${id}-amount`}
              aria-live="polite"
              tabIndex={-1}
              className={
                quoted ? "font-semibold tabular-nums" : "text-ink-soft"
              }
            >
              {quoted ? formatCents(quoted.amountCents) : null}
              {quote === "pending" ? copy.amountPending : null}
              {quoteFailed ? copy.amountFailed : null}
            </output>
            {quoteFailed ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  // The button leaves while the quote loads, so focus moves to where the answer shows.
                  amountRef.current?.focus();
                  retry();
                }}
              >
                {copy.amountRetry}
              </Button>
            ) : null}
          </div>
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
      {!pending &&
      (state.status === "refused" || state.status === "uncertain") ? (
        <Text
          role="alert"
          size="small"
          tone="inherit"
          className="font-semibold text-on-status-critical"
        >
          {state.message}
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
          aria-disabled={pending || unquoted || undefined}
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
  return options ? <AddLesson options={options} /> : <AddLessonFailed />;
}

function AddLessonFailed() {
  const router = useRouter();
  return <RegionFailed title={copy.open} retry={() => router.refresh()} />;
}

function AddLesson({ options }: { options: AddLessonOptions }) {
  const [open, setOpen] = useState(false);
  const [opening, setOpening] = useState(0);
  const trigger = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  /** While a create runs, closing is ignored: its answer, created or not, shows in the dialog. */
  const creating = useRef(false);
  const close = useCallback(() => {
    if (!creating.current) setOpen(false);
  }, []);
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
        onClose={close}
        labelledBy={titleId}
        returnFocusRef={trigger as RefObject<HTMLElement | null>}
        className="max-h-dvh max-w-xl overflow-y-auto"
      >
        <div className="mb-4 flex items-center justify-between gap-3">
          <Heading as="h2" size="title" id={titleId}>
            {copy.title}
          </Heading>
          <IconButton size="sm" aria-label={copy.close} onClick={close}>
            <X aria-hidden className="size-4" />
          </IconButton>
        </div>
        <AddLessonForm
          key={opening}
          titleId={titleId}
          options={options}
          onCreated={close}
          onCancel={close}
          onPendingChange={trackCreate}
        />
      </Dialog>
    </>
  );
}

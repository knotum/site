"use client";

import { X } from "lucide-react";
import {
  createContext,
  use,
  useActionState,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

import { ChoiceChips } from "@knotum/ui/forms/choice-chips";
import { Field, Input } from "@knotum/ui/forms/field";
import { RadioGroup } from "@knotum/ui/forms/radio-group";
import { Dialog } from "@knotum/ui/overlays/dialog";
import { Button } from "@knotum/ui/primitives/button";
import { IconButton } from "@knotum/ui/primitives/icon-button";
import { Tag } from "@knotum/ui/primitives/tag";
import { Heading } from "@knotum/ui/typography/heading";
import { Text } from "@knotum/ui/typography/text";
import { recordCancellation as copy } from "@/content/lessons";
import { formatCents } from "@/lib/format";
import {
  useCloseOnceSeen,
  useFallbackFocus,
  useFreshOutcome,
  useHoldOnClose,
} from "@/lib/list-change";
import { submitKeepingFields, uncertainWhenLost } from "@/lib/submit-form";

import {
  CANCELLATION_CHANNELS,
  CANCELLATION_KINDS,
  CANCELLATION_REASONS,
  KIND_FIELDS,
  conflictOf,
  noticeSpan,
  suggestionOf,
  type Billing,
  type CancellationConflict,
  type CancellationInputs,
  type CancellationKind,
  type CancellationPreviewInput,
  type CancellationPreviewView,
  type CancellationStatus,
  type OpeningTime,
  type RecordCancellationState,
} from "../model/cancellation";
import type { EditableLesson } from "../model/edit-lesson";
import {
  previewCancellation,
  readCancelledAt,
  recordCancellation,
} from "../server/actions";
import { useReportOutcome } from "./confirm-outcome";
import { useAnswer } from "./use-quote";
import { useShownAnswer } from "./use-shown-answer";
import { WriteAlert } from "./write-alert";

const PREVIEW_FAILED: CancellationPreviewView = { status: "failed" };
const NO_TIME: OpeningTime = { cancelledAt: "" };

const recordOrUncertain = uncertainWhenLost(
  recordCancellation,
  (reread): RecordCancellationState => ({
    status: "uncertain",
    message: reread ? copy.uncertain : copy.uncertainStale,
  }),
);

/** The inputs B4 starts with where no cancellation is stored: a family's, its time still open (`readCancelledAt`). */
const NEW_CANCELLATION: CancellationInputs = {
  kind: "family",
  cancelledAt: "",
  channel: "",
  status: "",
  billing: "",
  reason: "",
};

/**
 * Chips that toggle, at most one pressed: an optional choice ("Über", "Grund") that a second press clears. A
 * single-choice radio group keeps its choice, so it could not be cleared.
 */
function OptionalChips<T extends string>({
  label,
  values,
  labels,
  value,
  onChange,
  disabled,
  readOnly,
}: {
  label: string;
  values: readonly T[];
  labels: Readonly<Record<T, string>>;
  value: T | "";
  onChange: (value: T | "") => void;
  disabled: boolean;
  readOnly: boolean;
}) {
  return (
    <ChoiceChips
      multiple
      label={label}
      disabled={disabled}
      readOnly={readOnly}
      value={value === "" ? [] : [value]}
      onChange={(pressed) =>
        onChange((pressed.find((choice) => choice !== value) ?? "") as T | "")
      }
      options={values.map((choice) => ({
        value: choice,
        label: labels[choice],
      }))}
    />
  );
}

/**
 * The preview's `minutes_before` and, for a family's cancellation, its `notice`, as the banner words them;
 * nothing without a time. Below it, `conflict` flags a choice the notice does not fit. While the preview loads or when
 * it failed, it says so, and `retry` asks again. The live region stays mounted, so a new answer is announced.
 */
function Banner({
  kind,
  answer,
  conflict,
  retry,
  locked,
}: {
  kind: CancellationKind;
  answer: CancellationPreviewView | "pending" | undefined;
  conflict: CancellationConflict | undefined;
  retry: () => void;
  /** While the write runs, as a preview also checks what it suggests. */
  locked: boolean;
}) {
  const region = useRef<HTMLDivElement>(null);
  const preview = typeof answer === "object" ? answer : undefined;
  const shown =
    preview?.status === "previewed" && preview.minutesBefore !== null
      ? preview
      : undefined;
  let text: string | undefined;
  if (shown?.minutesBefore != null) {
    const span = noticeSpan(shown.minutesBefore);
    const { one, many } = copy.span[span.unit];
    text = (span.after ? copy.after : copy.before)
      .replace("{value}", span.value)
      .replace("{unit}", span.value === "1" ? one : many);
  }
  return (
    <div
      ref={region}
      role="status"
      tabIndex={-1}
      className="flex flex-col gap-2 empty:hidden"
    >
      {answer === "pending" ? (
        <Text size="small" tone="muted">
          {copy.previewPending}
        </Text>
      ) : null}
      {preview?.status === "failed" ? (
        <div className="flex flex-wrap items-center gap-2">
          <Text as="span" size="small">
            {copy.previewFailed}
          </Text>
          <Button
            type="button"
            variant="outline"
            size="sm"
            aria-disabled={locked || undefined}
            onClick={() => {
              if (locked) return;
              // The button leaves while the preview loads, so focus moves to where the answer shows.
              region.current?.focus();
              retry();
            }}
          >
            {copy.previewRetry}
          </Button>
        </div>
      ) : null}
      {shown && text ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-surface-2 px-4 py-3">
          <Text as="span" size="small" className="font-semibold tabular-nums">
            {text}
          </Text>
          {kind !== "family" || shown.notice === null ? null : (
            <Tag tone={shown.notice === "late" ? "caution" : "positive"}>
              {copy.notices[shown.notice]}
            </Tag>
          )}
        </div>
      ) : null}
      {conflict === undefined ? null : (
        <Text
          size="small"
          tone="inherit"
          className="font-semibold text-on-status-caution"
        >
          {copy.conflicts[conflict]}
        </Text>
      )}
    </div>
  );
}

/**
 * B4's form. The fields follow the kind (the spec's B4): a family's and the maintainer's cancellation take
 * "Abgesagt am" and "Über", a no-show neither; only a family chooses "verspätet" or "rechtzeitig"; the
 * "Abrechnung" and "Grund" show while the status is `cancelled`. A new cancellation starts at now only while the lesson
 * has not started: the server says so as B4 opens, not the page, however old, nor the browser's clock. The preview runs
 * on every change of kind or time, and what it suggests is checked until the maintainer picks (Q10). A stored decision
 * is no pick: it is checked only while kind and time are the stored ones, so a corrected time asks for the suggestion
 * anew. A pick made here holds over a new time, flagged when the new notice does not fit it, and "Berechnen" or
 * "Kulanz" holds with the "verspätet" it needs; a new kind drops it. What is checked on screen is what the hidden
 * inputs send. "Berechnen" bills the preview's amount, so it is sent only while the preview for exactly this kind and
 * time is on screen, and nothing goes out right after an answer (`settling`), which may have checked another choice.
 * Nor while a preview is on its way does a choice still open, which it may check, or a pick: whether that fits a new
 * time is not on screen yet. While the write runs no field changes, so its answer stands beside what was sent. Once
 * recorded, after an open answer, or when the lesson was confirmed or changed first, it says so and offers only "Schließen",
 * which a double click on "Absage speichern" does not reach.
 */
function CancellationForm({
  lesson,
  titleId,
  onDone,
  onPendingChange,
}: {
  lesson: EditableLesson;
  titleId: string;
  /** Closes the dialog: "Abbrechen" or "Schließen". */
  onDone: () => void;
  /** Tells the dialog while the write runs and just after, so it stays open until the answer is seen. */
  onPendingChange: (pending: boolean) => void;
}) {
  const [start] = useState(
    () => lesson.cancellation.stored ?? NEW_CANCELLATION,
  );
  const [save] = useState(() =>
    recordOrUncertain.bind(null, {
      lessonId: lesson.id,
      confirmed: lesson.cancellation.confirmed,
      status: lesson.cancellation.status,
    }),
  );
  const [state, submit, pending] = useActionState<
    RecordCancellationState,
    FormData
  >(save, { status: "idle" });
  const [kind, setKind] = useState<CancellationKind>(start.kind);
  /**
   * "Abgesagt am" once it is the maintainer's, from the first focus of its field on. Until then a new cancellation
   * shows the server's answer to this opening: now, or nothing once the lesson started.
   */
  const [ownTime, setOwnTime] = useState<string>();
  const opening = useAnswer(
    lesson.id,
    readCancelledAt,
    lesson.cancellation.stored === null,
    NO_TIME,
  );
  const timing = opening.answer === "pending";
  const cancelledAt =
    ownTime ??
    (typeof opening.answer === "object"
      ? opening.answer.cancelledAt
      : start.cancelledAt);
  const [channel, setChannel] = useState(start.channel);
  const [reason, setReason] = useState(start.reason);
  /** The maintainer's picks in this dialog; unpicked, the stored decision or the API's suggestion is checked. */
  const [picked, setPicked] = useState<{
    status?: CancellationStatus;
    billing?: Billing;
  }>({});
  /** Whether the kind is still the one the dialog opened with: a new one drops the stored decision for good. */
  const [kindKept, setKindKept] = useState(true);
  const stored =
    kindKept && cancelledAt === start.cancelledAt
      ? {
          status: start.status || undefined,
          billing: start.billing || undefined,
        }
      : {};

  const readOnly =
    state.status === "recorded" ||
    state.status === "uncertain" ||
    state.status === "outdated";
  /** Stored as a family's without a time (the one click "Absage < 24 h"): it may stay so, none is made up. */
  const timeUnknown =
    kind === "family" &&
    lesson.cancellation.stored?.kind === "family" &&
    lesson.cancellation.stored.cancelledAt === "";
  const { timed, status: kindStatus } = KIND_FIELDS[kind];
  const previewInput: CancellationPreviewInput = {
    lessonId: lesson.id,
    kind,
    cancelledAt: timed ? cancelledAt : "",
  };
  const { answer, settling, retry } = useAnswer(
    previewInput,
    previewCancellation,
    !timed || cancelledAt !== "" || timeUnknown,
    PREVIEW_FAILED,
  );
  const preview = typeof answer === "object" ? answer : undefined;
  const suggestion = suggestionOf(kind, preview);
  const status =
    kindStatus ?? picked.status ?? stored.status ?? suggestion.status ?? "";
  const cancelled = status === "cancelled";
  const billing = cancelled
    ? (picked.billing ?? stored.billing ?? suggestion.billing ?? "")
    : "";
  /**
   * Billed without its amount on screen, or a preview on its way that may check a choice still open or says whether
   * the pick fits the time; without a time nothing can be asked, and the save says what is missing.
   */
  const unquoted =
    (billing === "bill" &&
      answer !== undefined &&
      preview?.status !== "previewed") ||
    (answer === "pending" &&
      (picked.status !== undefined ||
        status === "" ||
        (cancelled && billing === "")));
  /** Nothing goes out while an answer that fills or checks a field is on its way, nor right after it. */
  const held = timing || opening.settling || unquoted || settling;
  const fresh = useFreshOutcome(readOnly);
  const answered = useShownAnswer(state, pending, [
    kind,
    cancelledAt,
    channel,
    reason,
    picked,
  ]);

  const id = useId();
  const kindRef = useRef<HTMLDivElement>(null);
  /** Set from the submit until the write answered, as `pending` turns true only on React's next render. */
  const inFlight = useRef(false);

  // Opening moves focus to the checked kind; Radix moves focus in only when it is not inside already.
  useEffect(() => {
    kindRef.current
      ?.querySelector<HTMLElement>('[role="radio"][aria-checked="true"]')
      ?.focus();
  }, []);
  // A layout effect: released with the commit that shows the answer, so a click right after it is not swallowed.
  useLayoutEffect(() => {
    if (!pending) inFlight.current = false;
  }, [pending]);
  useEffect(() => {
    onPendingChange(pending || fresh);
  }, [pending, fresh, onPendingChange]);
  const report = useReportOutcome();
  useEffect(() => {
    if (state.status === "recorded") report?.({ lessonId: lesson.id });
  }, [state.status, report, lesson.id]);
  // The outcome takes the pressed button away: the focus it held stays in the dialog.
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (readOnly) closeRef.current?.focus();
  }, [readOnly]);

  return (
    <form
      action={submit}
      aria-labelledby={titleId}
      onSubmit={(event) => {
        if (readOnly || inFlight.current || pending || held) {
          event.preventDefault();
          return;
        }
        inFlight.current = true;
        submitKeepingFields(event, submit);
      }}
      className="flex flex-col gap-4"
    >
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="status" value={status} />
      {cancelled ? (
        <input type="hidden" name="billing" value={billing} />
      ) : null}
      {timed ? <input type="hidden" name="channel" value={channel} /> : null}
      {cancelled ? <input type="hidden" name="reason" value={reason} /> : null}
      {timeUnknown ? (
        <input type="hidden" name="timeUnknown" value="stored" />
      ) : null}
      <div ref={kindRef}>
        <ChoiceChips
          variant="segmented"
          label={copy.kind}
          hideLabel
          disabled={readOnly}
          readOnly={pending}
          value={kind}
          onChange={(next) => {
            setKind(next as CancellationKind);
            setPicked({});
            setKindKept(false);
          }}
          options={CANCELLATION_KINDS.map((value) => ({
            value,
            label: copy.kinds[value],
          }))}
        />
      </div>
      {timed ? (
        <>
          <Field label={copy.cancelledAt} htmlFor={`${id}-at`}>
            <Input
              id={`${id}-at`}
              name="cancelledAt"
              type="datetime-local"
              readOnly={readOnly || pending}
              aria-describedby={timeUnknown ? `${id}-unknown` : undefined}
              value={cancelledAt}
              onFocus={() => setOwnTime(cancelledAt)}
              onChange={(event) => setOwnTime(event.currentTarget.value)}
              className="w-fit"
            />
          </Field>
          {timeUnknown ? (
            <Text id={`${id}-unknown`} size="caption" tone="muted">
              {copy.timeUnknown}
            </Text>
          ) : null}
          <OptionalChips
            label={copy.channel}
            values={CANCELLATION_CHANNELS}
            labels={copy.channels}
            value={channel}
            onChange={setChannel}
            disabled={readOnly}
            readOnly={pending}
          />
        </>
      ) : null}
      <Banner
        kind={kind}
        answer={readOnly && preview?.status === "failed" ? undefined : answer}
        retry={retry}
        locked={pending}
        conflict={readOnly ? undefined : conflictOf(kind, preview, status)}
      />
      {kind === "family" ? (
        <ChoiceChips
          variant="segmented"
          label={copy.notice}
          hideLabel
          disabled={readOnly}
          readOnly={pending}
          value={status}
          onChange={(next) =>
            setPicked((current) => ({
              ...current,
              status: next as CancellationStatus,
            }))
          }
          options={(["cancelled", "not_held"] as const).map((value) => ({
            value,
            label: copy.statuses[value],
          }))}
        />
      ) : null}
      {cancelled ? (
        <>
          <RadioGroup
            label={copy.billing}
            disabled={readOnly}
            readOnly={pending}
            value={billing}
            onChange={(next) =>
              // Only a late cancellation is billed or waived: the pick stands for "verspätet" too.
              setPicked({ status: "cancelled", billing: next as Billing })
            }
            options={[
              {
                value: "bill",
                label: copy.billings.bill,
                hint:
                  preview?.status === "previewed"
                    ? formatCents(preview.amountCents)
                    : undefined,
              },
              { value: "waive", label: copy.billings.waive },
            ]}
          />
          <OptionalChips
            label={copy.reason}
            values={CANCELLATION_REASONS}
            labels={copy.reasons}
            value={reason}
            onChange={setReason}
            disabled={readOnly}
            readOnly={pending}
          />
        </>
      ) : null}
      {answered ? <WriteAlert>{answered.message}</WriteAlert> : null}
      <Text as="div" role="status" size="small" className="font-semibold">
        {state.status === "recorded" ? copy.recorded : null}
      </Text>
      <div className="flex flex-wrap justify-end gap-2">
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
            aria-disabled={pending || held || undefined}
            className="aria-disabled:opacity-60"
          >
            {copy.submit}
          </Button>
        )}
      </div>
    </form>
  );
}

type OpenCancellation = (
  lesson: EditableLesson,
  trigger: HTMLElement | null,
  /** The heading of the list the lesson's row is in, for the focus once the row has left. */
  listHeadingId?: string,
) => void;

const CancellationOpener = createContext<OpenCancellation | null>(null);

/** Opens B4 of a lesson; the popover "Termin bearbeiten" is its only caller (AD-16). */
export function useOpenCancellation(): OpenCancellation {
  const openCancellation = use(CancellationOpener);
  return (...args) => {
    if (openCancellation === null) {
      throw new Error("B4 needs a RecordCancellationProvider.");
    }
    openCancellation(...args);
  };
}

/**
 * Holds "Absage eintragen" (B4, docs/specs/admin-app.md, "A4 and B4", AD-16 and L6) for the lists below it, above
 * their regions' error boundaries: the outcome stays until "Schließen" when the page is read again and the lesson's
 * row leaves, or when that read fails. Each opening starts from the lesson as the page last read it. Focus goes back
 * to the row's trigger when the dialog closes, by "Abbrechen", "Schließen" or Escape; once the row has left, to its
 * list's heading, without that list to the element `fallbackFocusId` names, and else to `<main>`. While the write
 * runs, and for a moment after it opened, it does not close.
 */
export function RecordCancellationProvider({
  fallbackFocusId,
  children,
}: {
  fallbackFocusId: string;
  children: React.ReactNode;
}) {
  const [state, setState] = useState<{
    open: boolean;
    opening: number;
    lesson?: EditableLesson;
    listHeadingId?: string;
  }>({ open: false, opening: 0 });
  useHoldOnClose(state.open);
  const trigger = useRef<HTMLElement | null>(null);
  /** Closes nothing while the write runs: its answer shows in the dialog. */
  const recording = useRef(false);
  const titleId = useId();

  const openCancellation = useCallback<OpenCancellation>(
    (lesson, element, listHeadingId) => {
      trigger.current = element;
      setState((previous) => ({
        open: true,
        opening: previous.opening + 1,
        lesson,
        listHeadingId,
      }));
    },
    [],
  );
  const close = useCallback(() => {
    if (!recording.current)
      setState((previous) => ({ ...previous, open: false }));
  }, []);
  const dismiss = useCloseOnceSeen(state.open, close);
  const trackRecording = useCallback((pending: boolean) => {
    recording.current = pending;
  }, []);
  const { lesson, listHeadingId } = state;
  const fallback = useFallbackFocus(listHeadingId, fallbackFocusId);

  return (
    <CancellationOpener value={openCancellation}>
      {children}
      <Dialog
        open={state.open}
        onClose={dismiss}
        labelledBy={titleId}
        returnFocusRef={trigger}
        fallbackFocusRef={fallback}
        className="max-h-dvh max-w-xl overflow-y-auto"
      >
        {lesson === undefined ? null : (
          <>
            <div className="mb-4 flex items-start justify-between gap-3">
              <div className="flex min-w-0 flex-col">
                <Heading as="h2" size="title" id={titleId}>
                  {copy.title}
                </Heading>
                <Text size="caption" tone="muted" className="tabular-nums">
                  {copy.lesson
                    .replace("{name}", lesson.studentName)
                    .replace("{subject}", lesson.cancellation.subject)
                    .replace("{day}", lesson.cancellation.day)
                    .replace("{time}", lesson.cancellation.time)}
                </Text>
              </div>
              <IconButton
                size="sm"
                aria-label={copy.close}
                onClick={dismiss}
                className="shrink-0"
              >
                <X aria-hidden className="size-4" />
              </IconButton>
            </div>
            <CancellationForm
              key={state.opening}
              lesson={lesson}
              titleId={titleId}
              onDone={dismiss}
              onPendingChange={trackRecording}
            />
          </>
        )}
      </Dialog>
    </CancellationOpener>
  );
}

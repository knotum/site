"use client";

import { X } from "lucide-react";
import {
  useActionState,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type RefObject,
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
import { formatBerlinDate, formatBerlinTime, formatCents } from "@/lib/format";
import { submitKeepingFields } from "@/lib/submit-form";

import {
  CANCELLATION_CHANNELS,
  CANCELLATION_KINDS,
  CANCELLATION_REASONS,
  KIND_FIELDS,
  noticeSpan,
  suggestionOf,
  type Billing,
  type CancellationInputs,
  type CancellationKind,
  type CancellationPreviewInput,
  type CancellationPreviewView,
  type CancellationStatus,
  type RecordCancellationState,
} from "../model/cancellation";
import type { EditableLesson } from "../model/edit-lesson";
import { previewCancellation, recordCancellation } from "../server/actions";
import { useAnswer } from "./use-quote";
import { WriteAlert } from "./write-alert";

const PREVIEW_FAILED: CancellationPreviewView = { status: "failed" };

/** Now in Berlin, cut to the whole minute, as a `datetime-local` input holds it: "Abgesagt am"'s default. */
function berlinNow(): string {
  const now = new Date().toISOString();
  return `${formatBerlinDate(now)}T${formatBerlinTime(now)}`;
}

/** The inputs B4 starts with: the stored cancellation, else a family's, timed now only before the start. */
function startOf(lesson: EditableLesson): CancellationInputs {
  const { stored, started } = lesson.cancellation;
  return (
    stored ?? {
      kind: "family",
      cancelledAt: started ? "" : berlinNow(),
      channel: "",
      status: "",
      billing: "",
      reason: "",
    }
  );
}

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
}: {
  label: string;
  values: readonly T[];
  labels: Readonly<Record<T, string>>;
  value: T | "";
  onChange: (value: T | "") => void;
  disabled: boolean;
}) {
  return (
    <ChoiceChips
      multiple
      label={label}
      disabled={disabled}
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
 * nothing without a time. The live region stays mounted, so a new answer is announced.
 */
function Banner({
  kind,
  preview,
}: {
  kind: CancellationKind;
  preview: CancellationPreviewView | undefined;
}) {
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
    <div role="status">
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
    </div>
  );
}

/**
 * B4's form. The fields follow the kind (the spec's B4): a family's and the maintainer's cancellation take
 * "Abgesagt am" and "Über", a no-show neither; only a family chooses "verspätet" or "rechtzeitig"; the
 * "Abrechnung" and "Grund" show while the status is `cancelled`. The preview runs on every change of kind or
 * time, and what it suggests is checked until the maintainer picks (Q10); a new kind drops the picks. What is
 * checked on screen is what the hidden inputs send. After an open answer it offers only "Schließen".
 */
function CancellationForm({
  lesson,
  titleId,
  onDone,
  onPendingChange,
}: {
  lesson: EditableLesson;
  titleId: string;
  /** Closes the dialog: after a recorded cancellation, "Abbrechen" or "Schließen". */
  onDone: () => void;
  /** Tells the dialog while the write runs, so it stays open until the answer. */
  onPendingChange: (pending: boolean) => void;
}) {
  const [start] = useState(() => startOf(lesson));
  const [save] = useState(() => recordCancellation.bind(null, lesson.id));
  const [state, submit, pending] = useActionState<
    RecordCancellationState,
    FormData
  >(save, { status: "idle" });
  const [kind, setKind] = useState<CancellationKind>(start.kind);
  const [cancelledAt, setCancelledAt] = useState(start.cancelledAt);
  const [channel, setChannel] = useState(start.channel);
  const [reason, setReason] = useState(start.reason);
  /** The maintainer's picks, the stored ones to begin with; unpicked, the API's suggestion is checked. */
  const [picked, setPicked] = useState<{
    status?: CancellationStatus;
    billing?: Billing;
  }>(() => ({
    status: start.status || undefined,
    billing: start.billing || undefined,
  }));

  const readOnly = state.status === "uncertain";
  const { timed, status: kindStatus } = KIND_FIELDS[kind];
  const previewInput: CancellationPreviewInput = {
    lessonId: lesson.id,
    kind,
    cancelledAt: timed ? cancelledAt : "",
  };
  const answer = useAnswer(
    previewInput,
    previewCancellation,
    !timed || cancelledAt !== "",
    PREVIEW_FAILED,
  );
  const preview = typeof answer === "object" ? answer : undefined;
  const suggestion = suggestionOf(kind, preview);
  const status = kindStatus ?? picked.status ?? suggestion.status ?? "";
  const cancelled = status === "cancelled";
  const billing = cancelled ? (picked.billing ?? suggestion.billing ?? "") : "";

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
    onPendingChange(pending);
  }, [pending, onPendingChange]);
  useEffect(() => {
    if (state.status === "recorded") onDone();
  }, [state, onDone]);

  return (
    <form
      action={submit}
      aria-labelledby={titleId}
      onSubmit={(event) => {
        if (readOnly || inFlight.current || pending) {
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
      <div ref={kindRef}>
        <ChoiceChips
          variant="segmented"
          label={copy.kind}
          hideLabel
          disabled={readOnly}
          value={kind}
          onChange={(next) => {
            setKind(next as CancellationKind);
            setPicked({});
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
              readOnly={readOnly}
              value={cancelledAt}
              onChange={(event) => setCancelledAt(event.currentTarget.value)}
              className="w-fit"
            />
          </Field>
          <OptionalChips
            label={copy.channel}
            values={CANCELLATION_CHANNELS}
            labels={copy.channels}
            value={channel}
            onChange={setChannel}
            disabled={readOnly}
          />
        </>
      ) : null}
      <Banner kind={kind} preview={preview} />
      {kind === "family" ? (
        <ChoiceChips
          variant="segmented"
          label={copy.notice}
          hideLabel
          disabled={readOnly}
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
            value={billing}
            onChange={(next) =>
              setPicked((current) => ({ ...current, billing: next as Billing }))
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
          />
        </>
      ) : null}
      {/* Gone while the write runs, so the same refusal again is a new alert, announced again. */}
      {!pending &&
      (state.status === "refused" || state.status === "uncertain") ? (
        <WriteAlert>{state.message}</WriteAlert>
      ) : null}
      <div className="flex flex-wrap justify-end gap-2">
        <Button type="button" variant="ghost" size="sm" onClick={onDone}>
          {readOnly ? copy.close : copy.cancel}
        </Button>
        {readOnly ? null : (
          <Button
            type="submit"
            variant="secondary"
            size="sm"
            aria-disabled={pending || undefined}
            className="aria-disabled:opacity-60"
          >
            {copy.submit}
          </Button>
        )}
      </div>
    </form>
  );
}

/**
 * "Absage eintragen" (B4, docs/specs/admin-app.md, "A4 and B4", AD-16 and L6), opened only from the popover of a
 * lesson A2 lists. Each opening starts from the lesson as the page last read it; focus goes back to the row's
 * trigger when it closes, by "Abbrechen", Escape or a recorded cancellation. While the write runs, it does not
 * close.
 */
export function RecordCancellationDialog({
  lesson,
  open,
  opening,
  onClose,
  onPendingChange,
  returnFocusRef,
}: {
  lesson: EditableLesson;
  open: boolean;
  /** Counts the openings: each one starts a fresh form. */
  opening: number;
  onClose: () => void;
  onPendingChange: (pending: boolean) => void;
  returnFocusRef: RefObject<HTMLElement | null>;
}) {
  const titleId = useId();
  const { subject, day, time } = lesson.cancellation;
  return (
    <Dialog
      open={open}
      onClose={onClose}
      labelledBy={titleId}
      returnFocusRef={returnFocusRef}
      className="max-h-dvh max-w-xl overflow-y-auto"
    >
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col">
          <Heading as="h2" size="title" id={titleId}>
            {copy.title}
          </Heading>
          <Text size="caption" tone="muted" className="tabular-nums">
            {copy.lesson
              .replace("{name}", lesson.studentName)
              .replace("{subject}", subject)
              .replace("{day}", day)
              .replace("{time}", time)}
          </Text>
        </div>
        <IconButton size="sm" aria-label={copy.close} onClick={onClose}>
          <X aria-hidden className="size-4" />
        </IconButton>
      </div>
      <CancellationForm
        key={opening}
        lesson={lesson}
        titleId={titleId}
        onDone={onClose}
        onPendingChange={onPendingChange}
      />
    </Dialog>
  );
}

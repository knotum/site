"use client";

import {
  startTransition,
  useActionState,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

import { Button } from "@knotum/ui/primitives/button";
import { TextLink } from "@knotum/ui/primitives/link";
import { Text } from "@knotum/ui/typography/text";
import { invoices } from "@/content/invoices";
import { formatCents } from "@/lib/format";
import { holdWrites, useSettling } from "@/lib/list-change";
import { uncertainWhenLost } from "@/lib/submit-form";

import {
  sevdeskInvoiceUrl,
  type DisplayState,
  type Mark,
} from "../model/invoices";
import { IDLE, type Recording, type RecordingState } from "../model/recordings";
import { recordInvoice } from "../server/actions";

const copy = invoices.recordings;

const recordOrUnclear = uncertainWhenLost(
  recordInvoice,
  (reread): RecordingState => ({
    status: "uncertain",
    message: reread ? copy.uncertain : copy.uncertainStale,
  }),
);

/** The API's answer to the last recording: what it did, the drafts a reconcile lists, or why nothing changed. */
function Answer({
  answer,
  state,
}: {
  answer: RecordingState;
  state: Mark<DisplayState>;
}) {
  switch (answer.status) {
    case "idle":
      return null;
    case "done":
      return (
        <Text as="p" size="small" role="status">
          {copy.done[answer.recording]}
          {answer.differences.length === 0
            ? null
            : ` ${copy.differences.replace(
                "{list}",
                answer.differences
                  .map((difference) => copy.difference[difference])
                  .join(", "),
              )}`}
        </Text>
      );
    case "missing":
      return (
        <Text as="p" size="small" role="alert" className="font-semibold">
          {copy.missing}
        </Text>
      );
    case "reconciled":
      return (
        <div role="status" className="flex flex-col gap-1.5">
          <Text as="p" size="small">
            {copy.reconciled[answer.outcome]}
          </Text>
          {answer.candidates.length === 0 ? null : (
            <ul aria-label={copy.candidates} className="flex flex-col">
              {answer.candidates.map((candidate) => (
                <li
                  key={candidate.sevdeskId}
                  className="flex flex-wrap items-baseline justify-between gap-x-3 border-t border-line py-1.5 text-small tabular-nums"
                >
                  <span>
                    {[
                      candidate.number ?? copy.candidateNoNumber,
                      candidate.createdAt,
                      candidate.totalCents === null
                        ? null
                        : formatCents(candidate.totalCents),
                    ]
                      .filter((part) => part !== null)
                      .join(" · ")}
                  </span>
                  <TextLink
                    variant="underline"
                    href={sevdeskInvoiceUrl(candidate.sevdeskId)}
                  >
                    {copy.candidateOpen}
                  </TextLink>
                </li>
              ))}
            </ul>
          )}
        </div>
      );
    case "refused":
      return (
        <Text as="p" size="small" role="alert" className="font-semibold">
          {answer.message}
          {/* The API refuses a young pending invoice with the same code; the site compares no clocks. */}
          {answer.code === "invoice_state" && state === "pending"
            ? ` ${copy.stillPending}`
            : null}
        </Text>
      );
    case "uncertain":
      return (
        <Text as="p" size="small" role="alert" className="font-semibold">
          {answer.message}
        </Text>
      );
  }
}

/**
 * The recordings an invoice offers in A3's aside (docs/specs/admin-app.md, A3, Actions per state; I3), as the
 * server listed them for its state. Each asks once more before it sends, and the question takes the place of the
 * button just pressed, so it is answered only after a moment: a double click sends nothing unread. Then one server action calls one API
 * operation, and the aside shows the API's answer. A refusal changes nothing on screen but its message; the page
 * is read again only when the API took the recording or the outcome is open.
 */
export function InvoiceRecordings({
  invoiceId,
  state,
  recordings,
}: {
  invoiceId: string;
  /** The display state shown, for the wording of a refusal on a pending invoice. */
  state: Mark<DisplayState>;
  recordings: readonly Recording[];
}) {
  const [confirming, setConfirming] = useState<Recording | null>(null);
  /** The recording sent last, whose button takes the focus back once the API answered. */
  const sent = useRef<Recording | null>(null);
  const [answer, action, pending] = useActionState(
    async (_previous: RecordingState, form: FormData) => {
      sent.current = form.get("recording") as Recording;
      // The server needs no earlier answer: it is not sent back.
      const next = await recordOrUnclear(invoiceId, IDLE, form);
      // After the await, a state update belongs to the transition only when wrapped: one commit with the answer.
      startTransition(() => setConfirming(null));
      return next;
    },
    IDLE,
  );
  const settling = useSettling();
  const triggers = useRef(new Map<Recording, HTMLButtonElement>());
  const confirmRef = useRef<HTMLButtonElement>(null);
  const answerRef = useRef<HTMLDivElement>(null);
  /** Set from the confirming click until its answer, as `pending` turns true only on React's next render. */
  const inFlight = useRef(false);
  useLayoutEffect(() => {
    if (!pending) inFlight.current = false;
  }, [pending]);
  /** Where focus goes after the next switch: the confirmation, or back to the recording's button. */
  const focusNext = useRef<Recording | "confirm" | null>(null);

  useEffect(() => {
    const target = focusNext.current;
    focusNext.current = null;
    if (target === "confirm") confirmRef.current?.focus();
    else if (target !== null) triggers.current.get(target)?.focus();
  }, [confirming]);

  // Once the API answered, the focus leaves the confirmation, which is gone: to the recording's button while the
  // invoice still offers it, else to the answer.
  useEffect(() => {
    if (pending || sent.current === null) return;
    const recording = sent.current;
    sent.current = null;
    const trigger = triggers.current.get(recording);
    if (trigger) trigger.focus();
    else answerRef.current?.focus();
  }, [answer, pending]);

  if (recordings.length === 0 && answer.status === "idle") return null;

  const ask = (recording: Recording) => {
    if (inFlight.current) return;
    focusNext.current = "confirm";
    holdWrites();
    setConfirming(recording);
  };
  const cancel = (recording: Recording) => {
    if (inFlight.current) return;
    focusNext.current = recording;
    setConfirming(null);
  };

  return (
    <section aria-label={copy.label} className="flex flex-col gap-2">
      {confirming === null ? (
        recordings.length === 0 ? null : (
          <div className="grid grid-cols-2 gap-2">
            {recordings.map((recording) => (
              <Button
                key={recording}
                ref={(button) => {
                  if (button) triggers.current.set(recording, button);
                  else triggers.current.delete(recording);
                }}
                type="button"
                variant="outline"
                size="sm"
                aria-disabled={pending || undefined}
                className="aria-disabled:opacity-60"
                onClick={() => ask(recording)}
              >
                {copy.actions[recording]}
              </Button>
            ))}
          </div>
        )
      ) : (
        <form
          action={action}
          onSubmit={(event) => {
            if (inFlight.current || settling) event.preventDefault();
            else inFlight.current = true;
          }}
          className="flex flex-col gap-2 rounded-xl bg-surface-2 p-3"
        >
          <input type="hidden" name="recording" value={confirming} />
          <Text as="p" size="small">
            {copy.questions[confirming]}
          </Text>
          <div className="flex flex-wrap gap-2">
            <Button
              ref={confirmRef}
              type="submit"
              variant="secondary"
              size="sm"
              aria-disabled={pending || settling || undefined}
              className="aria-disabled:opacity-60"
            >
              {copy.actions[confirming]}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              aria-disabled={pending || undefined}
              className="aria-disabled:opacity-60"
              onClick={() => cancel(confirming)}
            >
              {copy.cancel}
            </Button>
          </div>
        </form>
      )}
      <div ref={answerRef} tabIndex={-1} className="outline-none">
        {/* Gone while a recording runs, so the same answer again is a new message, announced again. */}
        {pending ? null : <Answer answer={answer} state={state} />}
      </div>
    </section>
  );
}

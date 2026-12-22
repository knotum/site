"use client";

import { useEffect, useId, useLayoutEffect, useRef } from "react";

import { Button } from "@knotum/ui/primitives/button";
import { Text } from "@knotum/ui/typography/text";
import { invoices } from "@/content/invoices";
import { formatCents } from "@/lib/format";
import { useSettling } from "@/lib/list-change";

import { invoiceName, type InvoiceDetail as Invoice } from "../model/invoices";
import type { Recording, RecordingState } from "../model/recordings";
import { RecordingAnswer } from "./recording-answer";
import { RecordingProgress, useRecordings } from "./recordings-provider";

const copy = invoices.recordings;

/** The invoice as the recordings read it. */
type RecordedInvoice = Pick<
  Invoice,
  | "id"
  | "number"
  | "date"
  | "payerName"
  | "state"
  | "recordings"
  | "totalCents"
  | "sevdeskTotalCents"
>;

/**
 * "Betrag übernehmen" names the sums the API sent, the invoice's and the one sevDesk last reported. The API then
 * books the gross sum it reads from sevDesk, so the question promises no figure.
 */
function questionOf(recording: Recording, invoice: RecordedInvoice): string {
  const question = copy.questions[recording];
  if (recording !== "acceptSevdeskAmount") return question;
  const { totalCents, sevdeskTotalCents } = invoice;
  return [
    copy.amounts.invoice.replace("{amount}", formatCents(totalCents)),
    sevdeskTotalCents === null
      ? null
      : copy.amounts.sevdesk.replace(
          "{amount}",
          formatCents(sevdeskTotalCents),
        ),
    question,
  ]
    .filter((part) => part !== null)
    .join(" ");
}

/** What a refused state adds: the invoice on screen may have been out of date, so it was read again. */
const moreOf = (answer: RecordingState): string | undefined =>
  answer.status === "refused" && answer.code === "invoice_state"
    ? copy.reread
    : undefined;

/**
 * The recordings an invoice offers in A3's aside (docs/specs/admin-app.md, A3, Actions per state; I3), as the
 * server listed them for its state. Each asks once more before it sends. The question takes the place of the button
 * just pressed, so it starts on "Abbrechen", which comes first, and takes its answer only after a moment: neither a
 * double click nor a second or a held Enter confirms it unread. `RecordingsProvider` sends it, one at a time, and
 * keeps the answer, which shows here.
 */
export function InvoiceRecordings({ invoice }: { invoice: RecordedInvoice }) {
  const { id: invoiceId, recordings } = invoice;
  const { asked, running, outcomes, ask, cancel, send, offers } =
    useRecordings();
  useLayoutEffect(() => offers(invoiceId), [offers, invoiceId]);
  const confirming = asked?.invoiceId === invoiceId ? asked.recording : null;
  const runs = running?.invoiceId === invoiceId;
  const outcome = outcomes.find((last) => last.invoiceId === invoiceId);
  const settling = useSettling();
  const questionId = useId();
  const triggers = useRef(new Map<Recording, HTMLButtonElement>());
  const cancelRef = useRef<HTMLButtonElement>(null);
  const answerRef = useRef<HTMLDivElement>(null);

  /** The question that was open: its button takes the focus back, or the answer once the invoice offers it no more. */
  const last = useRef<Recording | null>(null);
  useEffect(() => {
    const asked = last.current;
    last.current = confirming;
    if (confirming !== null) cancelRef.current?.focus();
    else if (asked !== null && document.activeElement === document.body) {
      (triggers.current.get(asked) ?? answerRef.current)?.focus();
    }
  }, [confirming]);
  // The page read again may take that button away after the answer shows, as a discarded draft offers nothing: the
  // focus it held goes to the answer.
  useEffect(() => {
    if (outcome && document.activeElement === document.body) {
      answerRef.current?.focus();
    }
  }, [outcome, recordings]);
  // The aside scrolls on its own: the answer below the buttons comes into view.
  useEffect(() => {
    if (outcome) answerRef.current?.scrollIntoView?.({ block: "nearest" });
  }, [outcome]);

  if (recordings.length === 0 && !runs && outcome === undefined) return null;

  return (
    <section aria-label={copy.label} className="flex flex-col gap-2">
      {confirming === null ? (
        recordings.length === 0 ? null : (
          <div className="flex flex-wrap gap-2">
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
                aria-disabled={running !== null || undefined}
                className="aria-disabled:opacity-60"
                onClick={() => ask(invoiceId, recording)}
              >
                {copy.actions[recording]}
              </Button>
            ))}
          </div>
        )
      ) : (
        <div
          role="group"
          aria-labelledby={questionId}
          aria-busy={runs || undefined}
          className="flex flex-col gap-2 rounded-xl bg-surface-2 p-3"
        >
          <Text as="p" size="small" id={questionId}>
            {questionOf(confirming, invoice)}
          </Text>
          {/* One row where both fit, else each over the full width. */}
          <div className="flex flex-wrap gap-2">
            <Button
              ref={cancelRef}
              type="button"
              variant="ghost"
              size="sm"
              aria-disabled={runs || undefined}
              className="flex-auto aria-disabled:opacity-60"
              onClick={cancel}
            >
              {copy.cancel}
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              aria-disabled={runs || settling || undefined}
              className="flex-auto aria-disabled:opacity-60"
              onClick={() => {
                if (settling) return;
                const name = invoiceName(invoice);
                void send({ invoiceId, name, recording: confirming });
              }}
            >
              {copy.actions[confirming]}
            </Button>
          </div>
        </div>
      )}
      {runs ? <RecordingProgress recording={running.recording} /> : null}
      <div ref={answerRef} tabIndex={-1} className="outline-none">
        {outcome === undefined ? null : (
          <RecordingAnswer
            answer={outcome.answer}
            more={moreOf(outcome.answer)}
          />
        )}
      </div>
    </section>
  );
}

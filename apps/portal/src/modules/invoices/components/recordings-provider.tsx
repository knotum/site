"use client";

import {
  createContext,
  use,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { Button } from "@knotum/ui/primitives/button";
import { Card } from "@knotum/ui/primitives/card";
import { Text } from "@knotum/ui/typography/text";
import { invoices } from "@/content/invoices";
import { fallbackFocus, holdWrites } from "@/lib/list-change";
import { uncertainWhenLost } from "@/lib/submit-form";

import { INVOICE_LIST_ID } from "../model/address";
import type { Recording, RecordingState } from "../model/recordings";
import { recordInvoice } from "../server/actions";
import { RecordingAnswer } from "./recording-answer";

const copy = invoices.recordings;

const recordOrUnclear = uncertainWhenLost(
  recordInvoice,
  (reread): RecordingState => ({
    status: "uncertain",
    message: reread ? copy.uncertain : copy.uncertainStale,
  }),
);

/** A recording of one invoice, which `name` names where its answer stands apart from it. */
type Sent = Readonly<{ invoiceId: string; name: string; recording: Recording }>;
type Outcome = Sent & Readonly<{ answer: RecordingState }>;

type Recordings = Readonly<{
  /** The recording that waits for its confirmation, or runs. */
  asked: Pick<Sent, "invoiceId" | "recording"> | null;
  running: Sent | null;
  /** The last answer of each invoice, until it was seen. */
  outcomes: readonly Outcome[];
  /** The invoice the aside names. */
  open: string | null;
  /** The invoice whose recordings are on screen: its own read worked. */
  offered: string | null;
  ask: (invoiceId: string, recording: Recording) => void;
  cancel: () => void;
  send: (recording: Sent) => Promise<void>;
  /** Takes the answers away that stand above the list. */
  dismiss: () => void;
  /** Each says what is on screen now and returns what says that it left. */
  opened: (invoiceId: string) => () => void;
  offers: (invoiceId: string) => () => void;
}>;

const Context = createContext<Recordings | null>(null);

export function useRecordings(): Recordings {
  const recordings = use(Context);
  if (recordings === null) {
    throw new Error("A3's aside needs a RecordingsProvider.");
  }
  return recordings;
}

/**
 * Holds A3's recordings (docs/specs/admin-app.md, I3) above the list and the aside: the question, the one that runs
 * and the answers. So an answer stays when the page is read again and that read fails, and when another invoice is
 * opened, or the aside closed, while it runs. An answer shows with its invoice's recordings; without them in its
 * invoice's aside; and while that is not open, above the list, by the invoice's name. One recording runs at a time.
 */
export function RecordingsProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [asked, setAsked] = useState<Recordings["asked"]>(null);
  const [running, setRunning] = useState<Sent | null>(null);
  const [outcomes, setOutcomes] = useState<readonly Outcome[]>([]);
  const [open, setOpen] = useState<string | null>(null);
  const [offered, setOffered] = useState<string | null>(null);
  /** Set from the confirming click until its answer is on screen: `running` follows only with React's next render. */
  const inFlight = useRef<string | null>(null);
  useLayoutEffect(() => {
    if (running === null) inFlight.current = null;
  }, [running]);
  /** The answers the open aside shows: they go with it, one that comes just as it leaves does not. */
  const seen = useRef<readonly Outcome[]>([]);
  useEffect(() => {
    seen.current = outcomes.filter(({ invoiceId }) => invoiceId === open);
  }, [outcomes, open]);

  const ask = useCallback((invoiceId: string, recording: Recording) => {
    if (inFlight.current !== null) return;
    holdWrites();
    setAsked({ invoiceId, recording });
  }, []);
  const cancel = useCallback(() => {
    if (inFlight.current === null) setAsked(null);
  }, []);
  const send = useCallback(async (sent: Sent) => {
    if (inFlight.current !== null) return;
    inFlight.current = sent.invoiceId;
    const others = (previous: readonly Outcome[]) =>
      previous.filter(({ invoiceId }) => invoiceId !== sent.invoiceId);
    setRunning(sent);
    // The last answer goes meanwhile, so the same one again is a new message, announced again.
    setOutcomes(others);
    // No transition: it would hold back every link until the API answered, two minutes at most.
    const answer = await recordOrUnclear(sent.invoiceId, sent.recording);
    setRunning(null);
    setAsked(null);
    setOutcomes((previous) => [...others(previous), { ...sent, answer }]);
  }, []);
  const opened = useCallback((invoiceId: string) => {
    setOpen(invoiceId);
    return () => {
      setOpen(null);
      if (inFlight.current === invoiceId) return;
      setAsked((previous) =>
        previous?.invoiceId === invoiceId ? null : previous,
      );
      const read = seen.current;
      setOutcomes((previous) =>
        previous.filter((outcome) => !read.includes(outcome)),
      );
    };
  }, []);
  const offers = useCallback((invoiceId: string) => {
    setOffered(invoiceId);
    return () => setOffered(null);
  }, []);

  const dismiss = useCallback(() => setOutcomes([]), []);

  const value = useMemo(
    () => ({
      asked,
      running,
      outcomes,
      open,
      offered,
      ask,
      cancel,
      send,
      dismiss,
      opened,
      offers,
    }),
    [
      asked,
      running,
      outcomes,
      open,
      offered,
      ask,
      cancel,
      send,
      dismiss,
      opened,
      offers,
    ],
  );
  return <Context value={value}>{children}</Context>;
}

/** That a recording runs, by its name where it stands apart from its invoice. */
export function RecordingProgress({
  recording,
  name,
}: {
  recording: Recording;
  name?: string;
}) {
  return (
    <Text as="p" size="small" tone="muted" role="status">
      {name === undefined ? null : `${name}: `}
      {copy.running[recording]}
    </Text>
  );
}

/**
 * Above A3's list: the recording that runs, and the answers, of an invoice whose aside is not open. It stays in view
 * while the list scrolls, until "Schließen", which hands the focus to the list.
 */
export function RecordingsElsewhere() {
  const { running, outcomes, open, dismiss } = useRecordings();
  const runs = running !== null && running.invoiceId !== open;
  const answers = outcomes.filter(({ invoiceId }) => invoiceId !== open);
  if (!runs && answers.length === 0) return null;
  return (
    <Card
      surface="flat"
      className="sticky top-0 z-10 mb-4 flex flex-wrap items-center justify-between gap-3 px-5 py-3"
    >
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        {runs ? (
          <RecordingProgress
            recording={running.recording}
            name={running.name}
          />
        ) : null}
        {answers.map(({ invoiceId, name, answer }) => (
          <RecordingAnswer key={invoiceId} answer={answer} name={name} />
        ))}
      </div>
      {answers.length === 0 ? null : (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => {
            dismiss();
            fallbackFocus(INVOICE_LIST_ID)?.focus({ preventScroll: true });
          }}
        >
          {copy.close}
        </Button>
      )}
    </Card>
  );
}

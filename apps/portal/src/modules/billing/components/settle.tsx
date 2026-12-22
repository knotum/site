"use client";

import {
  createContext,
  use,
  useCallback,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type RefObject,
} from "react";

import { Dialog } from "@knotum/ui/overlays/dialog";
import { Button } from "@knotum/ui/primitives/button";
import { Heading } from "@knotum/ui/typography/heading";
import { Text } from "@knotum/ui/typography/text";
import { billing } from "@/content/billing";
import { holdWrites, useFreshOutcome } from "@/lib/list-change";

import type { SettleOffer } from "../model/settle";
import { settlePrepaid } from "../server/actions";
import { LiveMessages, useWrite } from "./write";

const copy = billing.settle;

/**
 * The confirmation and its outcome (docs/specs/admin-app.md, Q12 and L11): the payer and what the API does (every
 * open lesson in the account's window), a warning that the balance may go negative (the contract offers no preview of
 * it), then one settle of the account the server offered, and nothing else. While it runs a second click sends
 * nothing. A refusal stays with its message and may be confirmed again; a settle the API confirmed, one that charged nothing
 * and an open answer end the dialog's work: it says so and offers only "Schließen", which takes the place of the
 * button just pressed and so waits a moment.
 */
function SettleConfirm({
  offer,
  titleId,
  textId,
  fallbackFocusId,
  onClose,
  onBusyChange,
}: {
  offer: SettleOffer;
  titleId: string;
  fallbackFocusId: string;
  textId: string;
  onClose: () => void;
  onBusyChange: (busy: boolean) => void;
}) {
  const { busy, message, run } = useWrite(copy.open, fallbackFocusId);
  const [ended, setEnded] = useState<"done" | "other" | null>(null);

  const fresh = useFreshOutcome(ended !== null);
  const holdsOpen = busy || fresh;
  useLayoutEffect(() => onBusyChange(holdsOpen), [holdsOpen, onBusyChange]);

  async function settle() {
    const view = await run(() => settlePrepaid(offer.accountId));
    if (view === undefined || view.status === "refused") return;
    setEnded(view.status === "done" ? "done" : "other");
  }

  return (
    <div className="flex flex-col gap-4">
      <Heading as="h2" size="title" id={titleId}>
        {copy.title}
      </Heading>
      <div id={textId} className="flex flex-col gap-3">
        <Text>{copy.confirm(offer.payerName)}</Text>
        {ended === null ? (
          <Text
            tone="inherit"
            className="rounded-xl bg-status-caution px-3 py-2 font-semibold text-on-status-caution"
          >
            {copy.warning}
          </Text>
        ) : null}
      </div>
      <LiveMessages
        progress={
          busy ? copy.settling : ended === "done" ? copy.done : undefined
        }
        message={message}
      />
      <div className="flex flex-wrap justify-end gap-2">
        {ended === null ? (
          <>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              aria-disabled={busy || undefined}
              className="aria-disabled:opacity-60"
              onClick={onClose}
            >
              {copy.cancel}
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              aria-disabled={busy || undefined}
              className="aria-disabled:opacity-60"
              onClick={() => void settle()}
            >
              {copy.submit}
            </Button>
          </>
        ) : (
          <Button
            type="button"
            variant="outline"
            size="sm"
            aria-disabled={fresh || undefined}
            className="aria-disabled:opacity-60"
            onClick={onClose}
          >
            {copy.close}
          </Button>
        )}
      </div>
    </div>
  );
}

type OpenSettle = (offer: SettleOffer, trigger: HTMLElement) => void;

const SettleOpener = createContext<OpenSettle | null>(null);

/**
 * Holds the settle's dialog for the blocks below it, above the region's error boundary, so the outcome stays when
 * the page is read again and the block leaves "Bereit", or turns into an invoice block once its account closed.
 * Focus starts on "Abbrechen" and goes back to the block's button when the dialog closes, by a button or Escape;
 * when the block has left, to the element `fallbackFocusId` names. While a settle runs the dialog does not close.
 */
export function SettleProvider({
  fallbackFocusId,
  children,
}: {
  fallbackFocusId: string;
  children: React.ReactNode;
}) {
  const [state, setState] = useState<{
    open: boolean;
    opening: number;
    offer?: SettleOffer;
  }>({ open: false, opening: 0 });
  const trigger = useRef<HTMLElement | null>(null);
  /** Closes nothing while a settle runs, at once. */
  const busy = useRef(false);
  const titleId = useId();
  const textId = useId();

  const openSettle = useCallback<OpenSettle>((offer, element) => {
    trigger.current = element;
    setState((previous) => ({
      open: true,
      opening: previous.opening + 1,
      offer,
    }));
  }, []);
  const close = useCallback(() => {
    if (busy.current) return;
    // The page below comes under the pointer: the second click of a double click writes to none of its rows.
    holdWrites();
    setState((previous) => ({ ...previous, open: false }));
  }, []);
  const trackBusy = useCallback((now: boolean) => {
    busy.current = now;
  }, []);
  const fallback = useMemo(
    () => ({
      get current() {
        return document.getElementById(fallbackFocusId);
      },
    }),
    [fallbackFocusId],
  );

  return (
    <SettleOpener value={openSettle}>
      {children}
      <Dialog
        open={state.open}
        onClose={close}
        labelledBy={titleId}
        describedBy={textId}
        returnFocusRef={trigger}
        fallbackFocusRef={fallback as RefObject<HTMLElement | null>}
      >
        {state.offer === undefined ? null : (
          <SettleConfirm
            key={state.opening}
            offer={state.offer}
            titleId={titleId}
            textId={textId}
            fallbackFocusId={fallbackFocusId}
            onClose={close}
            onBusyChange={trackBusy}
          />
        )}
      </Dialog>
    </SettleOpener>
  );
}

/** "Mit Vorkasse verrechnen" on a prepaid block (A2, L11): opens the confirmation of its account. */
export function SettleButton({ offer }: { offer: SettleOffer }) {
  const openSettle = use(SettleOpener);
  if (openSettle === null) {
    throw new Error("SettleButton needs a SettleProvider.");
  }
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      aria-haspopup="dialog"
      onClick={(event) => openSettle(offer, event.currentTarget)}
    >
      {copy.button}
    </Button>
  );
}

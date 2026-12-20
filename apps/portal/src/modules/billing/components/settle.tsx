"use client";

import { useId, useMemo, useState, type RefObject } from "react";

import { Dialog } from "@knotum/ui/overlays/dialog";
import { Button } from "@knotum/ui/primitives/button";
import { Heading } from "@knotum/ui/typography/heading";
import { Text } from "@knotum/ui/typography/text";
import { billing } from "@/content/billing";

import type { SettleOffer } from "../model/settle";
import { settlePrepaid } from "../server/actions";
import { LiveMessages, useWrite } from "./write";

const copy = billing.settle;

/**
 * "Mit Vorkasse verrechnen" on a prepaid block (docs/specs/admin-app.md, Q12 and L11): a confirmation that names
 * the payer and what the API does (every open lesson in the account's window, the balance may go negative; the
 * contract offers no preview), then one settle of the account the server offered, and nothing else. Focus starts
 * on "Abbrechen". While the settle runs the dialog stays open and a second click sends nothing; a refusal or an
 * open answer stays in it with its message, and closing it clears that. Once the block has left "Bereit", focus
 * goes to the element `fallbackFocusId` names.
 */
export function SettleButton({
  offer,
  fallbackFocusId,
}: {
  offer: SettleOffer;
  fallbackFocusId: string;
}) {
  const [open, setOpen] = useState(false);
  const { busy, message, run, clear } = useWrite(copy.open, fallbackFocusId);
  const titleId = useId();
  const textId = useId();
  const fallback = useMemo(
    () => ({
      get current() {
        return document.getElementById(fallbackFocusId);
      },
    }),
    [fallbackFocusId],
  );

  const close = () => {
    if (busy) return;
    setOpen(false);
    // A reopened dialog starts without the last refusal, so it is not announced again.
    clear();
  };

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="sm"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        {copy.button}
      </Button>
      <Dialog
        open={open}
        onClose={close}
        labelledBy={titleId}
        describedBy={textId}
        fallbackFocusRef={fallback as RefObject<HTMLElement | null>}
      >
        <div className="flex flex-col gap-4">
          <Heading as="h2" size="title" id={titleId}>
            {copy.title}
          </Heading>
          <Text id={textId}>{copy.confirm(offer.payerName)}</Text>
          <LiveMessages
            progress={busy ? copy.settling : undefined}
            message={message}
          />
          <div className="flex flex-wrap justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              aria-disabled={busy || undefined}
              className="aria-disabled:opacity-60"
              onClick={close}
            >
              {copy.cancel}
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              aria-disabled={busy || undefined}
              className="aria-disabled:opacity-60"
              onClick={() =>
                run(
                  () => settlePrepaid(offer.accountId),
                  () => setOpen(false),
                )
              }
            >
              {copy.submit}
            </Button>
          </div>
        </div>
      </Dialog>
    </>
  );
}

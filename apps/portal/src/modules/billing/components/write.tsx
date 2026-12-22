"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";

import { Text } from "@knotum/ui/typography/text";
import { billing } from "@/content/billing";
import { fallbackFocus, useHoldOnClose } from "@/lib/list-change";
import { uncertainWhenLost } from "@/lib/submit-form";

import type { NothingView, WriteView } from "../model/write";

/** Where focus goes once the block has left its list: the trigger is gone with it. */
function focusAfterLeaving(fallbackFocusId: string) {
  const active = document.activeElement;
  if (active === null || active === document.body || !active.isConnected) {
    fallbackFocus(fallbackFocusId)?.focus();
  }
}

/**
 * Runs one write of A2 per click (a deferral, L7; a settle, L11): while one runs, a further click is dropped
 * (`inFlight` also catches a click before React's next render, at its start and at its answer) and the buttons say so (`aria-disabled`, still
 * focusable). An answer lost on the way (a dropped connection) may hide a write that happened: the page is read
 * again and nothing is retried. Once the block left, another may lie under the pointer, so writes wait a moment
 * (`lib/list-change.ts`).
 *
 * A confirmed or open write may move the block out of its list once the page is read again, before or after its
 * answer arrives: focus then goes to the element `fallbackFocusId` names, at once if the block is gone, else when
 * it unmounts. Only the last write counts; a refusal moves nothing. `run` returns how the write ended, or
 * undefined for a click it dropped.
 */
export function useWrite(lost: string, fallbackFocusId: string) {
  const inFlight = useRef(false);
  const mayLeave = useRef(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | undefined>(undefined);

  // Released only with the answer on screen; a popover that closes is inert from the same render on.
  useLayoutEffect(() => {
    if (!busy) inFlight.current = false;
  }, [busy]);
  useHoldOnClose(true); // until the block leaves
  useEffect(
    () => () => {
      if (mayLeave.current) focusAfterLeaving(fallbackFocusId);
    },
    [fallbackFocusId],
  );

  async function run(
    write: () => Promise<WriteView | NothingView>,
    onDone?: () => void,
  ): Promise<WriteView | NothingView | undefined> {
    if (inFlight.current) return undefined;
    inFlight.current = true;
    mayLeave.current = false;
    setBusy(true);
    setMessage(undefined);
    const view = await uncertainWhenLost(
      write,
      (reread): WriteView | NothingView => ({
        status: "open",
        message: reread ? lost : billing.unclearStale,
      }),
    )();
    setBusy(false);
    if (view.status !== "refused") {
      mayLeave.current = true;
      focusAfterLeaving(fallbackFocusId);
    }
    if (view.status === "done") onDone?.();
    else setMessage(view.message);
    return view;
  }

  return { busy, message, run, clear: () => setMessage(undefined) };
}

/**
 * What a write's popover, dialog or button announces: progress politely, a refusal or an open answer at once.
 * `reserved` keeps the line of the progress free, for a popover that opens upwards: its choices stay under the pointer.
 */
export function LiveMessages({
  progress,
  message,
  reserved = false,
}: {
  progress: string | undefined;
  message: string | undefined;
  reserved?: boolean;
}) {
  return (
    <>
      <Text
        as="div"
        role="status"
        size="caption"
        tone="muted"
        className={reserved ? "min-h-lh" : undefined}
      >
        {progress}
      </Text>
      <Text
        as="div"
        role="alert"
        size="small"
        tone="inherit"
        className="font-semibold text-on-status-critical"
      >
        {message}
      </Text>
    </>
  );
}

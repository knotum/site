"use client";

import { ChevronDown } from "lucide-react";
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";

import { Field, Input } from "@knotum/ui/forms/field";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@knotum/ui/overlays/popover";
import { Button } from "@knotum/ui/primitives/button";
import { Text } from "@knotum/ui/typography/text";
import { billing } from "@/content/billing";
import { holdWrites, useSettling } from "@/lib/list-change";
import { uncertainWhenLost } from "@/lib/submit-form";

import type { DeferralOffer, DeferralView } from "../model/deferral";
import { deferBlock, releaseBlock } from "../server/actions";

const copy = billing.deferral;

/** Where focus goes once the block has left its list: the trigger is gone with it. */
function focusAfterLeaving(fallbackFocusId: string) {
  const active = document.activeElement;
  if (active === null || active === document.body || !active.isConnected) {
    document.getElementById(fallbackFocusId)?.focus();
  }
}

/**
 * Runs one write per click: while one runs, a further click is dropped (`inFlight` also catches a click before
 * React's next render) and the buttons say so (`aria-disabled`, still focusable). An answer lost on the way (a
 * dropped connection) may hide a write that happened: the page is read again and nothing is retried. Once the block
 * left, another may lie under the pointer, so writes wait a moment (`lib/list-change.ts`).
 *
 * A confirmed or open write may move the block out of its list once the page is read again, before or after its
 * answer arrives: focus then goes to the element `fallbackFocusId` names, at once if the block is gone, else when
 * it unmounts. Only the last write counts; a refusal moves nothing.
 */
function useWrite(lost: string, fallbackFocusId: string) {
  const inFlight = useRef(false);
  const mayLeave = useRef(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | undefined>(undefined);

  // The cleanup runs as the block leaves.
  useLayoutEffect(() => holdWrites, []);
  useEffect(
    () => () => {
      if (mayLeave.current) focusAfterLeaving(fallbackFocusId);
    },
    [fallbackFocusId],
  );

  async function run(write: () => Promise<DeferralView>, onDone?: () => void) {
    if (inFlight.current) return;
    inFlight.current = true;
    mayLeave.current = false;
    setBusy(true);
    setMessage(undefined);
    const view = await uncertainWhenLost(write, (reread): DeferralView => ({
      status: "open",
      message: reread ? lost : billing.unclearStale,
    }))();
    inFlight.current = false;
    setBusy(false);
    if (view.status !== "refused") {
      mayLeave.current = true;
      focusAfterLeaving(fallbackFocusId);
    }
    if (view.status === "done") onDone?.();
    else setMessage(view.message);
  }

  return { busy, message, run, clear: () => setMessage(undefined) };
}

/** What the popover and the button announce: progress politely, a refusal or an open answer at once. */
function LiveMessages({
  progress,
  message,
}: {
  progress: string | undefined;
  message: string | undefined;
}) {
  return (
    <>
      <Text as="div" role="status" size="caption" tone="muted">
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

/**
 * "Zurückstellen" on a block with a payer (docs/specs/admin-app.md, A2 and L7): a popover with the choices the
 * server offered, each with its day, and a date field from tomorrow on; a choice sends its day as it came. Focus
 * moves to the first choice when it opens; Escape closes it and returns focus to the button. While a deferral
 * runs the popover stays open; a refusal or an open answer stays in it with its message, and closing it clears
 * that. Once the block moves to "Zurückgestellt", focus goes to the element `fallbackFocusId` names.
 */
export function DeferButton({
  offer,
  fallbackFocusId,
}: {
  offer: DeferralOffer;
  fallbackFocusId: string;
}) {
  const [open, setOpen] = useState(false);
  const [day, setDay] = useState("");
  const { busy, message, run, clear } = useWrite(copy.open, fallbackFocusId);
  const firstChoice = useRef<HTMLButtonElement>(null);
  const dateField = useRef<HTMLInputElement>(null);
  const id = useId();

  /** Closes the popover: the page below it comes under the pointer, so writes wait a moment. */
  const close = () => {
    holdWrites();
    setOpen(false);
  };
  const defer = (until: string) =>
    run(() => deferBlock(offer.partyId, until), close);

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        if (busy) return;
        setOpen(next);
        // A reopened popover starts without the last refusal, so it is not announced again.
        if (!next) clear();
      }}
    >
      <PopoverTrigger>
        <Button type="button" variant="ghost" size="sm">
          {copy.button}
          <ChevronDown aria-hidden className="size-4" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        label={copy.label}
        align="end"
        className="w-72"
        initialFocusRef={offer.options.length > 0 ? firstChoice : dateField}
      >
        <ul className="flex flex-col">
          {offer.options.map((option, index) => (
            <li key={option.choice}>
              <Button
                ref={index === 0 ? firstChoice : undefined}
                type="button"
                variant="ghost"
                size="sm"
                aria-disabled={busy || undefined}
                className="w-full justify-between aria-disabled:opacity-60"
                onClick={() => defer(option.until)}
              >
                <span>{copy.choices[option.choice]}</span>
                <span className="sr-only">, </span>
                <span className="tabular-nums text-ink-soft">{option.day}</span>
              </Button>
            </li>
          ))}
        </ul>
        <form
          className="mt-2 flex items-end gap-2 border-t border-line px-2 pt-3"
          onSubmit={(event) => {
            event.preventDefault();
            if (day !== "") void defer(day);
          }}
        >
          <div className="flex-1">
            <Field label={copy.date} htmlFor={`${id}-date`}>
              <Input
                ref={dateField}
                id={`${id}-date`}
                type="date"
                required
                min={offer.earliest}
                value={day}
                onChange={(event) => setDay(event.target.value)}
              />
            </Field>
          </div>
          <Button
            type="submit"
            variant="outline"
            size="sm"
            aria-disabled={busy || undefined}
            className="aria-disabled:opacity-60"
          >
            {copy.dateSubmit}
          </Button>
        </form>
        <div className="px-2 pt-2">
          <LiveMessages
            progress={busy ? copy.deferring : undefined}
            message={message}
          />
        </div>
      </PopoverContent>
    </Popover>
  );
}

/**
 * "Jetzt abrechnen" on a deferred block (A2, L7): ends the payer's deferral; once the block is back in "Bereit",
 * focus goes to the element `fallbackFocusId` names. A refusal or an open answer shows beside the button.
 */
export function ReleaseButton({
  partyId,
  fallbackFocusId,
}: {
  partyId: string;
  fallbackFocusId: string;
}) {
  const { busy, message, run } = useWrite(copy.releaseOpen, fallbackFocusId);
  const held = useSettling() || busy;
  return (
    <div className="flex flex-col items-end gap-1">
      <Button
        type="button"
        variant="ghost"
        size="sm"
        aria-disabled={held || undefined}
        className="aria-disabled:opacity-60"
        onClick={() => {
          if (!held) void run(() => releaseBlock(partyId));
        }}
      >
        {copy.release}
      </Button>
      <LiveMessages
        progress={busy ? copy.releasing : undefined}
        message={message}
      />
    </div>
  );
}

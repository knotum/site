"use client";

import { useEffect, useId, useRef, useState } from "react";

import { Select } from "@knotum/ui/forms/select";
import { Button } from "@knotum/ui/primitives/button";
import { Tag } from "@knotum/ui/primitives/tag";
import { subjects as copy } from "@/content/subjects";
import { holdWrites, useHoldOnClose } from "@/lib/list-change";

import type { PartOption, SubjectRow as Row } from "../model/subject";
import { linkSubject, unlinkSubject } from "../server/actions";
import { Problem } from "./problem";
import { useWrite, type Write } from "./use-write";

const withId = (label: string, id: string) => label.replace("{id}", () => id);

/** The part a subject is billed as, or a mark when nothing or no part of sevDesk's list is behind it. */
function LinkedPart({
  row: { partId, partName },
  partsRead,
}: {
  row: Row;
  partsRead: boolean;
}) {
  if (partId === null) return <Tag tone="caution">{copy.marks.unlinked}</Tag>;
  if (partName !== null) return partName;
  return partsRead ? (
    <Tag tone="critical">{withId(copy.marks.gone, partId)}</Tag>
  ) : (
    withId(copy.unnamed, partId)
  );
}

/** The choice of a part. No part is chosen beforehand, so none is linked that nobody picked. */
function LinkForm({
  id,
  row,
  parts,
  write,
  describedBy,
  onCancel,
}: {
  id: string;
  row: Row;
  parts: readonly PartOption[];
  write: Write;
  describedBy: string;
  onCancel: () => void;
}) {
  const [partId, setPartId] = useState(
    row.partName === null ? "" : (row.partId ?? ""),
  );
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    formRef.current?.querySelector<HTMLElement>("button")?.focus();
  }, []);
  return (
    <form
      ref={formRef}
      id={id}
      onSubmit={write.submit}
      aria-label={row.title}
      className="flex w-full flex-col gap-3 rounded-xl bg-surface-2 p-4"
    >
      <Select
        label={copy.part}
        value={partId}
        onChange={setPartId}
        readOnly={write.pending}
        options={[
          { value: "", label: copy.link.placeholder },
          // Two parts may share a name: the number tells them apart.
          ...parts.map((part) => ({
            value: part.id,
            label: part.name,
            hint: part.id,
          })),
        ]}
      />
      <input type="hidden" name="part_id" value={partId} />
      <div className="flex flex-wrap justify-end gap-2">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          aria-describedby={describedBy}
          aria-disabled={write.pending || undefined}
          className="aria-disabled:opacity-60"
          onClick={onCancel}
        >
          {copy.actions.cancel}
        </Button>
        <Button
          type="submit"
          variant="secondary"
          size="sm"
          disabled={partId === "" || partId === row.partId}
          aria-describedby={describedBy}
          aria-disabled={write.held || undefined}
          className="aria-disabled:opacity-60"
        >
          {copy.actions.save}
        </Button>
      </div>
    </form>
  );
}

/** "Trennen": asks once more, with the focus on "Abbrechen". */
function UnlinkForm({
  write,
  describedBy,
}: {
  write: Write;
  describedBy: string;
}) {
  const [confirming, setConfirming] = useState(false);
  useHoldOnClose(confirming);
  const askRef = useRef<HTMLButtonElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const moved = useRef(false);
  useEffect(() => {
    if (!moved.current) return;
    (confirming ? cancelRef : askRef).current?.focus();
  }, [confirming]);

  const show = (next: boolean) => {
    if (write.pending) return;
    moved.current = true;
    // The second click of a double click lands on what took the button's place.
    if (next) holdWrites();
    setConfirming(next);
  };

  if (!confirming) {
    return (
      <Button
        ref={askRef}
        type="button"
        variant="ghost"
        size="sm"
        aria-describedby={describedBy}
        onClick={() => show(true)}
      >
        {copy.actions.unlink}
      </Button>
    );
  }
  return (
    <form onSubmit={write.submit} className="flex flex-wrap gap-2">
      <Button
        ref={cancelRef}
        type="button"
        variant="ghost"
        size="sm"
        aria-describedby={describedBy}
        aria-disabled={write.pending || undefined}
        className="aria-disabled:opacity-60"
        onClick={() => show(false)}
      >
        {copy.actions.cancel}
      </Button>
      <Button
        type="submit"
        variant="outline"
        size="sm"
        aria-describedby={describedBy}
        aria-disabled={write.held || undefined}
        className="aria-disabled:opacity-60"
      >
        {copy.actions.confirmUnlink}
      </Button>
    </form>
  );
}

/**
 * One subject: its title, its part and what can be done with it. A linked subject is changed or unlinked, one without
 * a part linked. The form belongs to the link it was opened on: once the page shows another one, it closes.
 */
export function SubjectRow({
  row,
  parts,
  message,
  onAnswer,
}: {
  row: Row;
  parts: readonly PartOption[] | null;
  /** The answer to this row's last write, if it was refused or is open. */
  message: string | undefined;
  onAnswer: (row: Row, message: string | undefined) => void;
}) {
  const id = useId();
  const answered = ({ message }: { message?: string }) =>
    onAnswer(row, message);
  /** The part the open form was opened on; undefined while it is closed. */
  const [openedOn, setOpenedOn] = useState<string | null | undefined>();
  const open = openedOn !== undefined && openedOn === row.partId;
  // Forgotten with the link it was opened on: the form does not come back when that link does.
  if (openedOn !== undefined && !open) setOpenedOn(undefined);
  useHoldOnClose(open);
  const link = useWrite(
    (previous, form) => linkSubject(row.id, row.partId, previous, form),
    answered,
  );
  const unlink = useWrite(() => unlinkSubject(row.id), answered);
  const pending = link.pending || unlink.pending;
  /** The row sends one write at a time: each of its forms waits for the other's as well. */
  const alone = (write: Write): Write => ({
    ...write,
    pending,
    held: pending || write.held,
    submit: (event) => {
      if (pending) event.preventDefault();
      else write.submit(event);
    },
  });
  const openRef = useRef<HTMLButtonElement>(null);
  const describedBy = `${id}-title`;
  const linked = row.partId !== null;

  const toggle = (next: boolean) => {
    if (pending) return;
    setOpenedOn(next ? row.partId : undefined);
    if (!next) openRef.current?.focus();
  };

  return (
    <li
      tabIndex={-1}
      aria-labelledby={describedBy}
      className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line py-3 text-small first:border-t-0"
    >
      <span id={describedBy} className="w-40 font-semibold break-words">
        {row.title}
      </span>
      <span className="min-w-0 flex-1 basis-52 break-words text-ink-soft">
        <LinkedPart row={row} partsRead={parts !== null} />
      </span>
      <span className="ml-auto flex flex-wrap items-center justify-end gap-2">
        {parts === null ? null : (
          <Button
            ref={openRef}
            type="button"
            variant="outline"
            size="sm"
            aria-expanded={open}
            aria-controls={open ? `${id}-form` : undefined}
            aria-describedby={describedBy}
            aria-disabled={pending || undefined}
            onClick={() => toggle(!open)}
          >
            {linked ? copy.actions.change : copy.actions.link}
          </Button>
        )}
        {linked ? (
          <UnlinkForm write={alone(unlink)} describedBy={describedBy} />
        ) : null}
      </span>
      {open && parts !== null ? (
        <LinkForm
          id={`${id}-form`}
          row={row}
          parts={parts}
          write={alone(link)}
          describedBy={describedBy}
          onCancel={() => toggle(false)}
        />
      ) : null}
      <Problem message={pending ? undefined : message} />
    </li>
  );
}

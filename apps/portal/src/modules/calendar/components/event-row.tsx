"use client";

import {
  useActionState,
  useEffect,
  useId,
  useRef,
  useState,
  type SubmitEvent,
} from "react";

import { Checkbox } from "@knotum/ui/forms/checkbox";
import { Field, Input } from "@knotum/ui/forms/field";
import { Select } from "@knotum/ui/forms/select";
import { Button } from "@knotum/ui/primitives/button";
import { Tag } from "@knotum/ui/primitives/tag";
import { Text } from "@knotum/ui/typography/text";
import { calendarEvents as copy } from "@/content/calendar-events";
import { holdWrites, useHoldOnClose, useSettling } from "@/lib/list-change";
import { submitKeepingFields, uncertainWhenLost } from "@/lib/submit-form";

import type { AssignOptions, EventRow as Row } from "../model/event";
import {
  assignCalendarEvent,
  dismissCalendarEvent,
  type CalendarActionState,
} from "../server/actions";

/** One write of a row, as its form shows it. */
interface Write {
  /** The last answer; a message is shown only once the write is over, so the same refusal is announced again. */
  state: CalendarActionState;
  pending: boolean;
  /** No submit is taken now: a write of this row runs, or the lists just changed. */
  held: boolean;
  onSubmit: (event: SubmitEvent<HTMLFormElement>) => void;
}

const uncertain = (reread: boolean): CalendarActionState => ({
  message: reread ? copy.errors.unknown : copy.errors.unknownStale,
});

/** Sends one of the row's writes and tells the region the answer's message, which outlives the row. */
function useWrite(
  write: (
    previous: CalendarActionState,
    form: FormData,
  ) => Promise<CalendarActionState>,
  onAnswer: (message?: string) => void,
) {
  const [state, action, pending] = useActionState<
    CalendarActionState,
    FormData
  >(async (previous, form) => {
    const answer = await uncertainWhenLost(write, uncertain)(previous, form);
    // A success says nothing here: another row's message stays.
    if (answer.message) onAnswer(answer.message);
    return answer;
  }, {});
  return { state, action, pending };
}

/** The API's message for a refused or open write, on the row it belongs to. */
function Problem({ write: { state, pending } }: { write: Write }) {
  return state.message && !pending ? (
    <Text
      as="p"
      size="small"
      tone="inherit"
      role="alert"
      className="font-semibold text-on-status-critical"
    >
      {state.message}
    </Text>
  ) : null;
}

/**
 * The assign form: student, subject and minutes, and the calendar's name as the student's alias when ticked.
 * The row stays until the page is read again after the API created the lesson; nothing is hidden before. While the
 * write runs, the form stays open, no field changes (`readOnly`) and its buttons keep focus (`aria-disabled`), so its
 * answer is seen beside what was sent.
 */
function AssignForm({
  id: formId,
  row,
  options,
  write,
  describedBy,
  onCancel,
}: {
  id: string;
  row: Row;
  options: AssignOptions;
  write: Write;
  describedBy: string;
  onCancel: () => void;
}) {
  /** What an earlier opening of the form was answered; this one starts without it. */
  const [earlier] = useState(write.state);
  const [studentId, setStudentId] = useState("");
  const [subject, setSubject] = useState(row.subject ?? "");
  // The appointment's minutes as the API measured them, else empty: the site computes no length.
  const [minutes, setMinutes] = useState(row.minutes?.toString() ?? "");
  const [alias, setAlias] = useState(false);
  const id = useId();
  const formRef = useRef<HTMLFormElement>(null);

  // Opening the form moves focus to its first field, the student.
  useEffect(() => {
    formRef.current
      ?.querySelector<HTMLElement>("button, input:not([type=hidden])")
      ?.focus();
  }, []);

  return (
    <form
      ref={formRef}
      id={formId}
      onSubmit={write.onSubmit}
      aria-label={copy.actions.assign}
      className="flex w-full flex-col gap-3 rounded-xl bg-surface-2 p-4"
    >
      <div className="grid gap-3 sm:grid-cols-3">
        <Select
          label={copy.assign.student}
          value={studentId}
          onChange={setStudentId}
          readOnly={write.pending}
          options={[
            { value: "", label: copy.assign.studentPlaceholder },
            ...options.students.map(({ id: value, name }) => ({
              value,
              label: name,
            })),
          ]}
        />
        <input type="hidden" name="student_id" value={studentId} />
        <Field label={copy.assign.subject} htmlFor={`${id}-subject`} required>
          <Input
            id={`${id}-subject`}
            name="subject"
            readOnly={write.pending}
            value={subject}
            onChange={(event) => setSubject(event.currentTarget.value)}
            list={`${id}-subjects`}
            maxLength={100}
            autoComplete="off"
          />
        </Field>
        <datalist id={`${id}-subjects`}>
          {options.subjects.map((title) => (
            <option key={title} value={title} />
          ))}
        </datalist>
        <Field
          label={copy.assign.minutes}
          htmlFor={`${id}-minutes`}
          hint={row.time}
          required
        >
          <Input
            id={`${id}-minutes`}
            name="minutes"
            type="number"
            inputMode="numeric"
            min={15}
            max={1440}
            step={15}
            readOnly={write.pending}
            value={minutes}
            onChange={(event) => setMinutes(event.currentTarget.value)}
          />
        </Field>
      </div>
      {row.aliasName ? (
        <Checkbox
          name="alias"
          value={row.aliasName}
          checked={alias}
          onCheckedChange={setAlias}
          readOnly={write.pending}
          label={copy.assign.alias.replace("{name}", () => row.aliasName ?? "")}
        />
      ) : null}
      {write.state === earlier ? null : <Problem write={write} />}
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
          disabled={studentId === ""}
          aria-describedby={describedBy}
          aria-disabled={write.held || undefined}
          className="aria-disabled:opacity-60"
        >
          {copy.assign.submit}
        </Button>
      </div>
    </form>
  );
}

/**
 * Dismiss: "Gesehen" acknowledges the change of an occurrence with a lesson in one click; "Ausblenden" takes
 * one without a lesson off the list for good, so it asks once more: focus moves to "Abbrechen", and the second
 * click of a double click does not confirm.
 */
function DismissForm({
  row,
  write,
  describedBy,
}: {
  row: Row;
  write: Write;
  describedBy: string;
}) {
  const [confirming, setConfirming] = useState(false);
  useHoldOnClose(confirming);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  /** Where focus goes after the next switch: to "Abbrechen", or back to "Ausblenden". */
  const focusNext = useRef<"cancel" | "trigger" | null>(null);

  useEffect(() => {
    const target = focusNext.current;
    focusNext.current = null;
    if (target === "cancel") cancelRef.current?.focus();
    if (target === "trigger") triggerRef.current?.focus();
  }, [confirming]);

  const confirm = (next: boolean) => {
    if (write.pending) return;
    focusNext.current = next ? "cancel" : "trigger";
    if (next) holdWrites();
    setConfirming(next);
  };

  if (!row.hasLesson && !confirming) {
    return (
      <Button
        ref={triggerRef}
        type="button"
        variant="ghost"
        size="sm"
        aria-describedby={describedBy}
        onClick={() => confirm(true)}
      >
        {copy.actions.dismiss}
      </Button>
    );
  }
  return (
    <form
      onSubmit={write.onSubmit}
      className="flex flex-wrap items-center gap-2"
    >
      {confirming ? (
        <Button
          ref={cancelRef}
          type="button"
          variant="ghost"
          size="sm"
          aria-describedby={describedBy}
          aria-disabled={write.pending || undefined}
          className="aria-disabled:opacity-60"
          onClick={() => confirm(false)}
        >
          {copy.actions.cancel}
        </Button>
      ) : null}
      <Button
        type="submit"
        variant="outline"
        size="sm"
        aria-describedby={describedBy}
        aria-disabled={write.held || undefined}
        className="aria-disabled:opacity-60"
      >
        {row.hasLesson ? copy.actions.acknowledge : copy.actions.confirmDismiss}
      </Button>
      <Problem write={write} />
    </form>
  );
}

/**
 * One occurrence: day, time, name and subject as the calendar has them, its marks and its actions. The row sends one
 * write at a time, and `onAnswer` hears each write's start (nothing) and its message, if it has one.
 */
export function EventRow({
  row,
  options,
  onAnswer,
}: {
  row: Row;
  options: AssignOptions;
  onAnswer: (message?: string) => void;
}) {
  const assign = useWrite(
    (previous, form) => assignCalendarEvent(row.id, previous, form),
    onAnswer,
  );
  const dismiss = useWrite(() => dismissCalendarEvent(row.id), onAnswer);
  const pending = assign.pending || dismiss.pending;
  const held = useSettling() || pending;
  const formOf = ({ state, action }: typeof assign): Write => ({
    state,
    pending,
    held,
    onSubmit: (event) => {
      if (held) {
        event.preventDefault();
        return;
      }
      onAnswer();
      submitKeepingFields(event, action);
    },
  });
  const [assigning, setAssigning] = useState(false);
  useHoldOnClose(assigning);
  const assignRef = useRef<HTMLButtonElement>(null);
  const formId = useId();

  const id = useId();
  const describedBy = `${id}-day ${id}-time ${id}-name`;

  const closeForm = () => {
    if (pending) return;
    setAssigning(false);
    // "Zuordnen" stays in place, so focus returns to it.
    assignRef.current?.focus();
  };

  return (
    <li
      tabIndex={-1}
      aria-labelledby={describedBy}
      className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line py-3 text-small"
    >
      <span id={`${id}-day`} className="w-26 font-semibold tabular-nums">
        {row.day}
      </span>
      <span id={`${id}-time`} className="w-26 text-ink-soft tabular-nums">
        {row.time}
      </span>
      {/* The marks stand under the name in every row: beside it their widths would break each row elsewhere. */}
      <span className="flex min-w-0 flex-1 basis-40 flex-col items-start gap-1.5">
        <span id={`${id}-name`} className="max-w-full">
          {row.name ? <span className="font-semibold">{row.name}</span> : null}
          {row.name && row.subject ? " · " : null}
          {row.subject ? (
            <span className="text-ink-soft">{row.subject}</span>
          ) : null}
        </span>
        <span className="flex flex-wrap gap-1.5">
          {row.marks.map(({ label, tone }) => (
            <Tag key={label} tone={tone}>
              {label}
            </Tag>
          ))}
        </span>
      </span>
      <span className="ml-auto flex flex-wrap items-center justify-end gap-2">
        {row.hasLesson ? null : (
          <Button
            ref={assignRef}
            type="button"
            variant="outline"
            size="sm"
            aria-expanded={assigning}
            aria-controls={assigning ? formId : undefined}
            aria-describedby={describedBy}
            aria-disabled={pending || undefined}
            onClick={() => {
              if (!pending) setAssigning((open) => !open);
            }}
          >
            {copy.actions.assign}
          </Button>
        )}
        <DismissForm
          row={row}
          write={formOf(dismiss)}
          describedBy={describedBy}
        />
      </span>
      {assigning ? (
        <AssignForm
          id={formId}
          row={row}
          options={options}
          write={formOf(assign)}
          describedBy={describedBy}
          onCancel={closeForm}
        />
      ) : null}
    </li>
  );
}

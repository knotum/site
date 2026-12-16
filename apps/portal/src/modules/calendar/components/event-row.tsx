"use client";

import { useActionState, useId, useState } from "react";

import { Checkbox } from "@knotum/ui/forms/checkbox";
import { Field, Input } from "@knotum/ui/forms/field";
import { Select } from "@knotum/ui/forms/select";
import { Button } from "@knotum/ui/primitives/button";
import { Tag } from "@knotum/ui/primitives/tag";
import { Text } from "@knotum/ui/typography/text";
import { calendarEvents as copy } from "@/content/calendar-events";

import type { AssignOptions, EventRow as Row } from "../model/event";
import {
  assignCalendarEvent,
  dismissCalendarEvent,
  type CalendarActionState,
} from "../server/actions";

/** The API's message for a refused or open write, on the row it belongs to. */
function Problem({ state }: { state: CalendarActionState }) {
  return state.message ? (
    <Text as="p" size="small" role="alert" className="font-semibold">
      {state.message}
    </Text>
  ) : null;
}

/**
 * The assign form: student, subject and minutes, and the calendar's name as the student's alias when ticked.
 * The row stays until the page is read again after the API created the lesson; nothing is hidden before.
 */
function AssignForm({
  row,
  options,
  onCancel,
}: {
  row: Row;
  options: AssignOptions;
  onCancel: () => void;
}) {
  const [state, action, pending] = useActionState(
    assignCalendarEvent.bind(null, row.id),
    {},
  );
  const [studentId, setStudentId] = useState("");
  const [subject, setSubject] = useState(row.subject ?? "");
  const [minutes, setMinutes] = useState(row.minutes?.toString() ?? "");
  const [alias, setAlias] = useState(false);
  const id = useId();

  return (
    <form
      action={action}
      aria-label={copy.actions.assign}
      className="flex w-full flex-col gap-3 rounded-xl bg-surface-2 p-4"
    >
      <div className="grid gap-3 sm:grid-cols-3">
        <Select
          label={copy.assign.student}
          value={studentId}
          onChange={setStudentId}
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
        <Field label={copy.assign.minutes} htmlFor={`${id}-minutes`} required>
          <Input
            id={`${id}-minutes`}
            name="minutes"
            type="number"
            inputMode="numeric"
            min={15}
            max={1440}
            step={15}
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
          label={copy.assign.alias.replace("{name}", row.aliasName)}
        />
      ) : null}
      <Problem state={state} />
      <div className="flex flex-wrap justify-end gap-2">
        <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
          {copy.actions.cancel}
        </Button>
        <Button
          type="submit"
          variant="secondary"
          size="sm"
          disabled={pending || studentId === ""}
        >
          {copy.assign.submit}
        </Button>
      </div>
    </form>
  );
}

/**
 * Dismiss: "Gesehen" acknowledges the change of an occurrence with a lesson in one click; "Ausblenden" takes
 * one without a lesson off the list for good, so it asks once more.
 */
function DismissForm({ row }: { row: Row }) {
  const [state, action, pending] = useActionState(
    dismissCalendarEvent.bind(null, row.id),
    {},
  );
  const [confirming, setConfirming] = useState(false);

  if (!row.hasLesson && !confirming) {
    return (
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={() => setConfirming(true)}
      >
        {copy.actions.dismiss}
      </Button>
    );
  }
  return (
    <form action={action} className="flex flex-wrap items-center gap-2">
      {confirming ? (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => setConfirming(false)}
        >
          {copy.actions.cancel}
        </Button>
      ) : null}
      <Button type="submit" variant="outline" size="sm" disabled={pending}>
        {row.hasLesson ? copy.actions.acknowledge : copy.actions.confirmDismiss}
      </Button>
      <Problem state={state} />
    </form>
  );
}

/** One occurrence: day, time, name and subject as the calendar has them, its marks and its actions. */
export function EventRow({
  row,
  options,
}: {
  row: Row;
  options: AssignOptions;
}) {
  const [assigning, setAssigning] = useState(false);

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line py-3 text-small">
      <span className="w-26 font-semibold tabular-nums">{row.day}</span>
      <span className="w-26 text-ink-soft tabular-nums">{row.time}</span>
      <span className="min-w-0 flex-1 basis-44">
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
      <span className="flex flex-wrap items-center gap-2">
        {!row.hasLesson && !assigning ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setAssigning(true)}
          >
            {copy.actions.assign}
          </Button>
        ) : null}
        <DismissForm row={row} />
      </span>
      {assigning ? (
        <AssignForm
          row={row}
          options={options}
          onCancel={() => setAssigning(false)}
        />
      ) : null}
    </div>
  );
}

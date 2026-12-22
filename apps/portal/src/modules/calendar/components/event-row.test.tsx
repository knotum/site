import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeAll, expect, test, vi } from "vitest";

import { calendarEvents } from "@knotum/api-client/stub/fixtures";
import { calendarEvents as copy } from "@/content/calendar-events";

import { eventRow, type EventRow as Row } from "../model/event";

const { sent, dismissed, answer, dismissal } = vi.hoisted(() => ({
  /** The forms the assign action received. */
  sent: [] as Record<string, FormDataEntryValue>[],
  /** The occurrences the dismiss action received. */
  dismissed: [] as string[],
  /** What the assign action answers, held open by a promise as a slow API would. */
  answer: {
    current: {} as { message?: string } | Promise<{ message?: string }>,
  },
  /** Holds the dismiss action's answer open. */
  dismissal: { current: undefined as Promise<void> | undefined },
}));

vi.mock("../server/actions", () => ({
  assignCalendarEvent: async (
    _eventId: string,
    _previous: unknown,
    form: FormData,
  ) => {
    sent.push(Object.fromEntries(form));
    return answer.current;
  },
  dismissCalendarEvent: async (eventId: string) => {
    dismissed.push(eventId);
    await dismissal.current;
    return {};
  },
}));

import { CalendarEvents } from "./calendar-events";

beforeAll(() => {
  // Radix sizes the hidden inputs it adds inside a form; jsdom has no observer.
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});

afterEach(() => {
  // A list that leaves holds writes back for a moment; the next test starts after it.
  vi.useFakeTimers();
  cleanup();
  vi.runAllTimers();
  vi.useRealTimers();
  sent.length = 0;
  dismissed.length = 0;
  answer.current = {};
  dismissal.current = undefined;
});

const row: Row = {
  id: "00000000-0000-4000-8000-000000000504",
  day: "Fr., 04.12.",
  time: "15:00–16:30",
  name: "Becker",
  subject: "Physik",
  minutes: 90,
  marks: [],
  hasLesson: false,
  aliasName: null,
};

const students = [
  { id: "00000000-0000-4000-8000-000000000201", name: "Lea Becker" },
  { id: "00000000-0000-4000-8000-000000000208", name: "Mia Schneider" },
];
const list = (...rows: Row[]) => (
  <CalendarEvents
    total={rows.length}
    rows={rows}
    options={{ students, subjects: [] }}
  />
);
const button = (name: string) => screen.getByRole("button", { name });
const usable = (name: string) =>
  waitFor(() => expect(button(name).getAttribute("aria-disabled")).toBeNull());
const submitAssign = async () => {
  fireEvent.click(button(copy.actions.assign));
  fireEvent.submit(screen.getByRole("form", { name: copy.actions.assign }));
  await waitFor(() => expect(sent).toHaveLength(1));
};

// The minutes are what the lesson bills: the form sends the API's measure as it came, and invents none.
test.each([
  { minutes: 90, shown: "90" },
  { minutes: null, shown: "" },
  { minutes: 90, shown: "90", aliasName: "Mia S." },
])(
  "the assign form presets and sends the minutes the API sent ($minutes) and the ticked alias ($aliasName)",
  async ({ minutes, shown, aliasName = null }) => {
    render(list({ ...row, minutes, aliasName }));
    fireEvent.click(button(copy.actions.assign));
    expect(screen.getByRole("spinbutton")).toHaveProperty("value", shown);
    if (aliasName) fireEvent.click(screen.getByRole("checkbox"));

    fireEvent.submit(screen.getByRole("form", { name: copy.actions.assign }));
    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0]!.minutes).toBe(shown);
    expect(sent[0]!.alias).toBe(aliasName ?? undefined);
  },
);

test("a second click right after a row left, or on the confirmation it just opened, dismisses nothing", async () => {
  const seen = { ...row, id: "seen", hasLesson: true };
  const { rerender } = render(list(seen, row));
  button(copy.actions.acknowledge).focus();
  fireEvent.click(button(copy.actions.acknowledge));
  await waitFor(() => expect(dismissed).toEqual(["seen"]));

  const next = { ...row, id: "next", hasLesson: true };
  rerender(list(next, row));
  expect(document.activeElement).toBe(screen.getAllByRole("listitem")[0]);
  fireEvent.click(button(copy.actions.acknowledge));

  await usable(copy.actions.acknowledge);
  fireEvent.click(button(copy.actions.dismiss));
  fireEvent.click(button(copy.actions.confirmDismiss));
  expect(document.activeElement).toBe(button(copy.actions.cancel));
  await usable(copy.actions.confirmDismiss);
  expect(dismissed).toEqual(["seen"]);
});

test("“Abbrechen” in the assign form holds the writes back: its second click reaches the row that moves up", async () => {
  render(list(row, { ...row, id: "seen", hasLesson: true }));
  fireEvent.click(button(copy.actions.assign));
  fireEvent.click(button(copy.actions.cancel));
  fireEvent.click(button(copy.actions.acknowledge));
  await usable(copy.actions.acknowledge);
  expect(dismissed).toEqual([]);
});

test("a refusal outlives its stale row, the region's last one too, and another row's later success", async () => {
  answer.current = {
    message: copy.errors.byCode.calendar_event_already_assigned,
  };
  let finish = () => {};
  dismissal.current = new Promise((resolve) => (finish = resolve));
  const seen = { ...row, id: "seen", hasLesson: true };
  const { rerender } = render(list(row, seen));
  // Both writes run and the refusal comes first; React shows neither answer before both are there.
  fireEvent.click(button(copy.actions.assign));
  fireEvent.click(button(copy.actions.acknowledge));
  fireEvent.submit(screen.getByRole("form", { name: copy.actions.assign }));
  await waitFor(() => expect(sent).toHaveLength(1));
  await act(async () => finish());
  await screen.findByRole("alert");
  rerender(list());
  expect(screen.queryAllByRole("listitem")).toHaveLength(0);
  expect(screen.getAllByRole("status").at(-1)!.textContent).toBe(
    `Fr., 04.12. · 15:00–16:30 · Becker: ${copy.errors.byCode.calendar_event_already_assigned}`,
  );
});

test("while an assign runs, “Abbrechen” and “Zuordnen” leave its form open", async () => {
  let finish = () => {};
  answer.current = new Promise((resolve) => (finish = () => resolve({})));
  render(list(row));
  await submitAssign();
  fireEvent.click(button(copy.actions.cancel));
  fireEvent.click(button(copy.actions.assign));
  expect(
    screen.queryByRole("form", { name: copy.actions.assign }),
  ).not.toBeNull();
  // Left open, it would hold back the answers of the next test: React shows them together.
  await act(async () => finish());
});

test("from “Termin anlegen” until the answer no field changes and the focus stays; a refusal frees them as sent", async () => {
  let reply!: (refusal: { message: string }) => void;
  answer.current = new Promise((resolve) => (reply = resolve));
  render(list({ ...row, aliasName: "Mia S." }));
  fireEvent.click(button(copy.actions.assign));
  // Typing on the closed list chooses a student.
  const student = screen.getByRole("combobox", { name: copy.assign.student });
  fireEvent.keyDown(student, { key: "M" });
  const form = screen.getByRole("form", { name: copy.actions.assign });
  fireEvent.submit(form);
  await waitFor(() => expect(sent).toHaveLength(1));
  expect(sent[0]).toMatchObject({ student_id: students[1]!.id });

  fireEvent.keyDown(student, { key: "ArrowDown" });
  expect(screen.queryByRole("listbox")).toBeNull();
  fireEvent.click(screen.getByRole("checkbox"));
  for (const label of [copy.assign.subject, copy.assign.minutes]) {
    expect(screen.getByLabelText(new RegExp(`^${label}`))).toHaveProperty(
      "readOnly",
      true,
    );
  }
  // A browser takes the focus from a disabled control, which jsdom does not show.
  expect(student).toHaveProperty("disabled", false);
  await act(async () => reply({ message: copy.errors.unknown }));
  await usable(copy.assign.submit);
  fireEvent.submit(form);
  await waitFor(() => expect(sent).toHaveLength(2));
  expect(sent[1]).toEqual(sent[0]);
});

test("an occurrence without a readable time is an error, not a blank row", () => {
  expect(() =>
    eventRow({ ...calendarEvents.unmatched, starts_at: "soon" }),
  ).toThrow("no readable time");
});

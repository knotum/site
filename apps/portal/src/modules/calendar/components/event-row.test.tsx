import {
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

const { sent, dismissed, answer } = vi.hoisted(() => ({
  /** The forms the assign action received. */
  sent: [] as Record<string, FormDataEntryValue>[],
  /** The occurrences the dismiss action received. */
  dismissed: [] as string[],
  /** What the assign action answers, held open by a promise as a slow API would. */
  answer: { current: {} as { message?: string } | Promise<never> },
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

const list = (...rows: Row[]) => (
  <CalendarEvents
    total={rows.length}
    rows={rows}
    options={{ students: [], subjects: [] }}
  />
);
const button = (name: string) => screen.getByRole("button", { name });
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

  const usable = (name: string) =>
    waitFor(() =>
      expect(button(name).getAttribute("aria-disabled")).toBeNull(),
    );
  await usable(copy.actions.acknowledge);
  fireEvent.click(button(copy.actions.dismiss));
  fireEvent.click(button(copy.actions.confirmDismiss));
  expect(document.activeElement).toBe(button(copy.actions.cancel));
  await usable(copy.actions.confirmDismiss);
  expect(dismissed).toEqual(["seen"]);
});

test("a refusal outlives its stale row, the region's last one too", async () => {
  answer.current = {
    message: copy.errors.byCode.calendar_event_already_assigned,
  };
  const { rerender } = render(list(row));
  await submitAssign();
  await screen.findByRole("alert");
  rerender(list());
  expect(screen.queryAllByRole("listitem")).toHaveLength(0);
  expect(screen.getAllByRole("status").at(-1)!.textContent).toBe(
    `Fr., 04.12. · 15:00–16:30 · Becker: ${copy.errors.byCode.calendar_event_already_assigned}`,
  );
});

test("while an assign runs, “Abbrechen” and “Zuordnen” leave its form open", async () => {
  answer.current = new Promise<never>(() => {});
  render(list(row));
  await submitAssign();
  fireEvent.click(button(copy.actions.cancel));
  fireEvent.click(button(copy.actions.assign));
  expect(
    screen.queryByRole("form", { name: copy.actions.assign }),
  ).not.toBeNull();
});

test("an occurrence without a readable time is an error, not a blank row", () => {
  expect(() =>
    eventRow({ ...calendarEvents.unmatched, starts_at: "soon" }),
  ).toThrow("no readable time");
});

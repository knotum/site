import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, expect, test, vi } from "vitest";

import { calendarEvents as copy } from "@/content/calendar-events";

import type { EventRow as Row } from "../model/event";

const { sent } = vi.hoisted(() => ({
  /** The forms the assign action received. */
  sent: [] as Record<string, FormDataEntryValue>[],
}));

vi.mock("../server/actions", () => ({
  assignCalendarEvent: async (
    _eventId: string,
    _previous: unknown,
    form: FormData,
  ) => {
    sent.push(Object.fromEntries(form));
    return {};
  },
  dismissCalendarEvent: async () => ({}),
}));

import { EventRow } from "./event-row";

beforeAll(() => {
  // Radix sizes the hidden inputs it adds inside a form; jsdom has no observer.
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});

afterEach(() => {
  cleanup();
  sent.length = 0;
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

// The minutes are what the lesson bills: the form sends the API's measure as it came, and invents none.
test.each([
  { minutes: 90, shown: "90" },
  { minutes: null, shown: "" },
])(
  "the assign form presets and sends the minutes the API sent ($minutes)",
  async ({ minutes, shown }) => {
    render(
      <EventRow
        row={{ ...row, minutes }}
        options={{ students: [], subjects: [] }}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: copy.actions.assign }));
    expect(screen.getByRole("spinbutton")).toHaveProperty("value", shown);

    fireEvent.submit(screen.getByRole("form", { name: copy.actions.assign }));
    await vi.waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0]!.minutes).toBe(shown);
  },
);

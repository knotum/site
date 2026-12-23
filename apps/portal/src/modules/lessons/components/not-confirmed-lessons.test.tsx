import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { redirect } from "next/navigation";
import { afterEach, beforeAll, expect, test, vi } from "vitest";

import { notConfirmed as copy } from "@/content/lessons";
import { uncertainWhenLost } from "@/lib/submit-form";

import type { ShownLesson } from "../model/cancellation";
import type { ConfirmState, NotConfirmedLesson } from "../model/not-confirmed";

const { sent, pending, answer } = vi.hoisted(() => ({
  /** The forms the row's action received. */
  sent: [] as Record<string, FormDataEntryValue>[],
  /** Set to hold the action's answer open, as a slow API would. */
  pending: { current: undefined as Promise<void> | undefined },
  /** What the action answers. */
  answer: { current: {} as ConfirmState | "lost" },
}));

vi.mock("../server/actions", () => ({
  confirmLesson: async (_previous: unknown, form: FormData) => {
    sent.push(Object.fromEntries(form));
    await pending.current;
    if (answer.current === "lost") throw new TypeError("Failed to fetch");
    return answer.current;
  },
  // The row's popover (L2); these tests never open it.
  editLesson: async () => ({ status: "idle" }),
  recordCancellation: async () => ({ status: "idle" }),
  resolveLessonPayer: async () => ({ status: "idle" }),
  quoteLesson: async () => ({ status: "failed" }),
}));

const rereadPage = vi.hoisted(() => vi.fn(async () => {}));
vi.mock("@/lib/reread-page", () => ({ rereadPage }));

import { ConfirmOutcomeProvider } from "./confirm-outcome";
import { NotConfirmedLessons } from "./not-confirmed-lessons";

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
  pending.current = undefined;
  answer.current = {};
});

const lesson: NotConfirmedLesson = {
  id: "00000000-0000-4000-8000-000000000301",
  day: "Mo., 07.12.",
  time: "16:00–17:30",
  studentName: "Lea Becker",
  subject: "Physik",
  minutes: 90,
  marks: ["cancelled", "changed"],
  edit: {
    id: "00000000-0000-4000-8000-000000000301",
    studentId: "00000000-0000-4000-8000-000000000201",
    studentName: "Lea Becker",
    planned: "Mo., 07.12. 16:00–17:30",
    date: "2026-12-07",
    time: "16:00",
    minutes: 90,
    rate: "",
    note: "",
    amountCents: 6000,
    charged: false,
    cancellation: {
      subject: "Physik",
      day: "Mo., 07.12.",
      time: "16:00–17:30",
      shown: {
        status: "cancelled",
        calendarState: "changed",
        startsAt: "2026-12-07T15:00:00+00:00",
        minutes: 90,
      },
      confirmed: false,
      stored: null,
    },
  },
};
const list = (minutes = lesson.minutes) => (
  <NotConfirmedLessons total={1} lessons={[{ ...lesson, minutes }]} />
);
const press = (name: string) =>
  fireEvent.click(screen.getByRole("button", { name }));
const usable = (name: string) =>
  waitFor(() =>
    expect(
      screen.getByRole("button", { name }).getAttribute("aria-disabled"),
    ).toBeNull(),
  );
const checkedChip = () => screen.getByRole("radio", { checked: true });

// One row per button: the outcome it sends, with the minutes the checked chip shows.
test.each([
  ['"Gehalten"', undefined, "Gehalten", "held", "90"],
  ['"Gehalten" after the chip 45', "45", "Gehalten", "held", "45"],
  ['"Absage < 24 h"', undefined, "Absage < 24 h", "late_cancellation", "90"],
  ['"Ausgefallen"', undefined, "Ausgefallen", "not_held", "90"],
])(
  "a row's %s sends its own outcome and the minutes on screen",
  async (_name, chip, button, outcome, minutes) => {
    render(list());
    if (chip) fireEvent.click(screen.getByRole("radio", { name: chip }));
    expect(checkedChip().textContent).toContain(minutes);
    press(button);
    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0]).toEqual({
      lessonId: lesson.id,
      outcome,
      minutes,
      shownMinutes: "90",
      shownStatus: "cancelled",
      shownCalendarState: "changed",
      shownStart: "2026-12-07T15:00:00+00:00",
    });
  },
);

test("after a re-read with other minutes, the chips and “Gehalten” follow the API's minutes", async () => {
  const { rerender } = render(list(90));
  fireEvent.click(screen.getByRole("radio", { name: "45" }));
  rerender(list(60));
  expect(checkedChip().textContent).toBe("60 Min.");
  await usable("Gehalten");
  press("Gehalten");
  await waitFor(() => expect(sent).toHaveLength(1));
  expect(sent[0]).toMatchObject({ outcome: "held", minutes: "60" });
});

test("a lesson changed meanwhile: the page read again shows it, and the same click goes out with what it shows now", async () => {
  answer.current = { message: copy.changed, outdated: true };
  const row = (now: Partial<ShownLesson>) => {
    const { cancellation } = lesson.edit;
    const shown = { ...cancellation.shown, ...now };
    const edit = { ...lesson.edit, cancellation: { ...cancellation, shown } };
    return <NotConfirmedLessons total={1} lessons={[{ ...lesson, edit }]} />;
  };
  const { rerender } = render(
    row({ status: "planned", calendarState: "in_calendar" }),
  );
  press("Gehalten");
  await screen.findByText(copy.changed);
  rerender(row({}));
  await usable("Gehalten");
  press("Gehalten");
  await waitFor(() => expect(sent).toHaveLength(2));
  expect(sent[1]).toEqual({
    ...sent[0],
    shownStatus: "cancelled",
    shownCalendarState: "changed",
  });
});

test("a second click right after a row left sends nothing for the row now in its place", async () => {
  const next = { ...lesson, id: `${lesson.id.slice(0, -1)}2` };
  const lists = (...lessons: NotConfirmedLesson[]) => (
    <NotConfirmedLessons total={lessons.length} lessons={lessons} />
  );
  const { rerender } = render(lists(lesson, next));
  const [first] = screen.getAllByRole("button", { name: "Gehalten" });
  first!.focus();
  fireEvent.click(first!);
  await waitFor(() => expect(sent).toHaveLength(1));
  rerender(lists(next));

  press("Gehalten");
  // Focus is on the row, never on a button that writes.
  expect(document.activeElement).toBe(screen.getByRole("listitem"));
  await usable("Gehalten");
  expect(sent).toHaveLength(1);
  press("Gehalten");
  await waitFor(() => expect(sent).toHaveLength(2));
});

test("an answer the browser lost says the outcome is open and reads the page again", async () => {
  answer.current = "lost";
  render(list());
  press("Gehalten");
  expect((await screen.findByRole("alert")).textContent).toBe(copy.uncertain);
  expect(rereadPage).toHaveBeenCalledOnce();
});

test("an action that ends in the login's redirect is no lost answer", async () => {
  const action = uncertainWhenLost(
    async (): Promise<string> => redirect("/login"),
    () => "uncertain",
  );
  await expect(action()).rejects.toThrow("NEXT_REDIRECT");
});

test("a refused “Gehalten” keeps the chosen minutes for the next click", async () => {
  answer.current = { message: "nope" };
  render(list());
  fireEvent.click(screen.getByRole("radio", { name: "45" }));
  press("Gehalten");
  await screen.findByRole("alert");
  expect(checkedChip().textContent).toContain("45");
});

test("while a write runs, a second click sends nothing", async () => {
  let answer = () => {};
  pending.current = new Promise((resolve) => (answer = resolve));
  render(list());
  press("Gehalten");
  await waitFor(() => expect(sent).toHaveLength(1));
  press("Ausgefallen");
  await act(async () => answer());
  expect(sent).toHaveLength(1);
});

// The row leaves with the page read again (#433): how its write ended stays above the list until "Schließen", which
// moves focus to the list's heading. When the last row leaves, the message takes the focus the row held.
test.each<[string, ConfirmState, string]>([
  ["a confirmed “Gehalten”", {}, "Gehalten"],
  [
    "an open answer",
    { message: copy.uncertain, uncertain: true },
    copy.uncertain,
  ],
  [
    "a lesson confirmed meanwhile",
    { message: copy.outdated, outdated: true },
    copy.outdated,
  ],
])(
  "%s stays shown after its row left, until “Schließen”",
  async (_name, state, text) => {
    answer.current = state;
    const region = (rows: NotConfirmedLesson[]) => (
      <main>
        <ConfirmOutcomeProvider
          headingId="not-confirmed-heading"
          fallbackFocusId="ready"
        >
          {rows.length === 0 ? null : (
            <NotConfirmedLessons total={rows.length} lessons={rows} />
          )}
        </ConfirmOutcomeProvider>
      </main>
    );
    const { rerender } = render(region([lesson]));
    screen.getByRole("button", { name: "Gehalten" }).focus();
    press("Gehalten");
    const close = await screen.findByRole("button", { name: copy.close });
    rerender(region([]));
    const shown = close.parentElement!;
    expect(shown.textContent).toContain(lesson.studentName);
    expect(shown.textContent).toContain(text);
    expect(document.activeElement).toBe(shown);

    // Another row's success later takes no open answer away.
    answer.current = {};
    const other = {
      ...lesson,
      id: "00000000-0000-4000-8000-000000000302",
      studentName: "Mia Wagner",
    };
    rerender(region([other]));
    await usable("Gehalten");
    press("Gehalten");
    await waitFor(() => expect(shown.textContent).toContain("Mia Wagner"));
    expect(shown.textContent).toContain(text);
    fireEvent.click(close);
    expect(shown.textContent).toBe("");
    expect(document.activeElement).toBe(
      screen.getByRole("heading", { name: copy.title }),
    );
  },
);

import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeAll, expect, onTestFinished, test, vi } from "vitest";

import { addLesson as copy } from "@/content/lessons";

import type { AddLessonState, QuoteView } from "../model/add-lesson";

const { sent, quotes, quote, payer, answer, pending } = vi.hoisted(() => ({
  /** The forms "Eintragen" sent. */
  sent: [] as Record<string, FormDataEntryValue>[],
  /** The inputs each quote was asked for. */
  quotes: [] as unknown[],
  /** What the next quotes answer instead of `QUOTE`. */
  quote: { current: undefined as QuoteView | undefined },
  /** What the payer read answers; null when it failed. */
  payer: { current: { ambiguous: false } as { ambiguous: boolean } | null },
  /** What the create answers. */
  answer: {
    current: { status: "created" } as AddLessonState,
  },
  /** Set to hold the create's answer open, as a slow API would. */
  pending: { current: undefined as Promise<void> | undefined },
}));

/**
 * The quote the API sends: 31,25 € for 60 minutes is no product of minutes and any rate on screen, so an amount
 * the dialog worked out itself would show otherwise.
 */
const QUOTE = {
  status: "quoted",
  amountCents: 3125,
  payerName: "Sandra Schneider",
  holdable: true,
  started: true,
} as const satisfies QuoteView;

vi.mock("../server/actions", () => ({
  addLesson: async (_previous: unknown, form: FormData) => {
    sent.push(Object.fromEntries(form));
    await pending.current;
    return answer.current;
  },
  quoteLesson: async (input: unknown) => {
    quotes.push(input);
    return quote.current ?? QUOTE;
  },
  readStudentPayer: async () => payer.current,
  confirmLesson: async (_previous: unknown, form: FormData) => {
    sent.push(Object.fromEntries(form));
    return {};
  },
  // The row's popover imports them; no test here opens it.
  editLesson: async () => ({}),
  resolveLessonPayer: async () => ({}),
  recordCancellation: async () => ({}),
  previewCancellation: async () => ({}),
}));

vi.mock("@/lib/reread-page", () => ({ rereadPage: async () => {} }));

import { AddLessonDialog } from "./add-lesson-dialog";
import { NotConfirmedLessons } from "./not-confirmed-lessons";

beforeAll(() => {
  // jsdom lacks the layout and pointer-capture APIs Radix calls.
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  Element.prototype.scrollIntoView ??= () => {};
  Element.prototype.hasPointerCapture ??= () => false;
  Element.prototype.releasePointerCapture ??= () => {};
});

afterEach(() => {
  // A dialog that closes holds writes back for a moment; the next test starts after it.
  vi.useFakeTimers();
  cleanup();
  vi.runAllTimers();
  vi.useRealTimers();
  sent.length = 0;
  quotes.length = 0;
  quote.current = undefined;
  payer.current = { ambiguous: false };
  answer.current = { status: "created" };
  pending.current = undefined;
});

const STUDENT = "00000000-0000-4000-8000-000000000208";

const OPTIONS = {
  students: [{ id: STUDENT, name: "Mia Schneider" }],
  subjects: ["Mathe", "Physik"],
};

/** Opens A4 and fills in student, subject, day and time; the duration stays at its chip. */
async function openAndFill(renders = true) {
  if (renders) render(<AddLessonDialog options={OPTIONS} />);
  fireEvent.click(screen.getByRole("button", { name: copy.open }));
  const dialog = await screen.findByRole("dialog", { name: copy.title });

  const student = within(dialog).getByRole("combobox", { name: copy.student });
  student.focus();
  fireEvent.keyDown(student, { key: "ArrowDown" });
  await screen.findByRole("listbox", { name: copy.student });
  await waitFor(() =>
    expect(document.activeElement?.getAttribute("role")).toBe("option"),
  );
  const option = screen.getByRole("option", { name: "Mia Schneider" });
  option.focus();
  fireEvent.keyDown(option, { key: "Enter" });
  await waitFor(() => expect(student.textContent).toContain("Mia Schneider"));

  fireEvent.click(within(dialog).getByRole("radio", { name: "Physik" }));
  fireEvent.change(within(dialog).getByLabelText(copy.date), {
    target: { value: "2026-12-08" },
  });
  fireEvent.change(within(dialog).getByLabelText(copy.time), {
    target: { value: "15:30" },
  });
  return dialog;
}

const submit = (dialog: HTMLElement) =>
  fireEvent.click(within(dialog).getByText(copy.submit));
const amountOf = (dialog: HTMLElement) =>
  within(dialog).getByLabelText(copy.amount);
const shows = (dialog: HTMLElement, amount: string) =>
  waitFor(() => expect(amountOf(dialog).textContent).toBe(amount));
/** "Eintragen" sends again: a moment after the last answer of the quote. */
const unlocked = (dialog: HTMLElement) =>
  waitFor(() =>
    expect(
      within(dialog)
        .getByRole("button", { name: copy.submit })
        .getAttribute("aria-disabled"),
    ).toBeNull(),
  );
const quoted = async (dialog: HTMLElement) => {
  await shows(dialog, "31,25\u00a0€");
  await unlocked(dialog);
};

// A quote can permit a manual tick before the start. Only a started, holdable lesson gets one by default.
test.each([
  { holdable: true, started: true, tick: undefined, held: "on" },
  { holdable: true, started: true, tick: false, held: undefined },
  { holdable: true, started: false, tick: undefined, held: undefined },
  { holdable: true, started: false, tick: true, held: "on" },
  { holdable: false, started: true, tick: undefined, held: undefined },
  { holdable: undefined, started: false, tick: undefined, held: undefined },
])(
  "“Eintragen” with holdable $holdable, started $started and manual tick $tick sends held $held",
  async ({ holdable, started, tick, held }) => {
    quote.current =
      holdable === undefined
        ? { status: "failed" }
        : { ...QUOTE, holdable, started };
    const dialog = await openAndFill();
    fireEvent.change(
      within(dialog).getByLabelText(copy.rate, { exact: false }),
      {
        target: { value: "40,5" },
      },
    );
    fireEvent.change(
      within(dialog).getByLabelText(copy.otherDuration, { exact: false }),
      { target: { value: "75" } },
    );
    const box = within(dialog).getByRole("checkbox", { name: copy.held });
    await waitFor(() =>
      expect(quotes.at(-1)).toEqual({
        studentId: STUDENT,
        date: "2026-12-08",
        time: "15:30",
        minutes: "75",
        rate: "40,5",
      }),
    );
    await shows(
      dialog,
      holdable === undefined ? copy.amountFailed : "31,25\u00a0€",
    );
    await unlocked(dialog);
    expect(box).toHaveProperty("checked", Boolean(holdable && started));
    if (tick !== undefined) fireEvent.click(box);
    submit(dialog);
    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0]).toEqual({
      student_id: STUDENT,
      subject: "Physik",
      minutes: "75",
      date: "2026-12-08",
      time: "15:30",
      rate: "40,5",
      note: "",
      ...(held ? { held } : {}),
    });
  },
);

test("“Betrag” and “Rechnung an” are the quote's, asked for the inputs on screen", async () => {
  const dialog = await openAndFill();
  const amount = amountOf(dialog);
  expect(amount.textContent).toBe(copy.amountPending);
  await quoted(dialog);
  expect(dialog.textContent).toContain("Sandra Schneider");
  expect(quotes.at(-1)).toEqual({
    studentId: STUDENT,
    date: "2026-12-08",
    time: "15:30",
    minutes: "60",
    rate: "",
  });

  // A changed input shows no amount until its own quote came.
  fireEvent.click(within(dialog).getByRole("radio", { name: "90" }));
  expect(amount.textContent).toBe(copy.amountPending);
  await waitFor(() => expect(quotes.at(-1)).toMatchObject({ minutes: "90" }));
  await quoted(dialog);
});

test("“Als gehalten abhaken” follows the API for each start: a tick made for another one does not count", async () => {
  const dialog = await openAndFill();
  const box = within(dialog).getByRole("checkbox", { name: copy.held });
  await quoted(dialog);
  // Unticked by hand it stays so, also for another start that can be held.
  fireEvent.click(box);
  fireEvent.change(within(dialog).getByLabelText(copy.time), {
    target: { value: "16:30" },
  });
  await waitFor(() => expect(quotes.at(-1)).toMatchObject({ time: "16:30" }));
  await quoted(dialog);
  expect(box).toHaveProperty("checked", false);
  fireEvent.click(box);
  expect(box).toHaveProperty("checked", true);
  quote.current = { ...QUOTE, holdable: false };
  fireEvent.change(within(dialog).getByLabelText(copy.date), {
    target: { value: "2026-12-09" },
  });
  expect(box).toHaveProperty("checked", false);
  await quoted(dialog);
  submit(dialog);
  await waitFor(() => expect(sent).toHaveLength(1));
  expect(sent[0]).not.toHaveProperty("held");
});

test("an answer that ticks the box or shows another amount: the second click of a double click stores nothing", async () => {
  const dialog = await openAndFill();
  const form = within(dialog).getByRole("form");
  submit(dialog);
  await shows(dialog, "31,25\u00a0€");
  submit(dialog);
  fireEvent.submit(form);
  await unlocked(dialog);

  // An own rate, and Enter pressed until its amount is there.
  quote.current = { ...QUOTE, amountCents: 4050 };
  fireEvent.change(within(dialog).getByLabelText(copy.rate, { exact: false }), {
    target: { value: "40,5" },
  });
  fireEvent.submit(form);
  await shows(dialog, "40,50\u00a0€");
  fireEvent.submit(form);
  await unlocked(dialog);
  expect(sent).toHaveLength(0);
  submit(dialog);
  await waitFor(() => expect(sent).toHaveLength(1));
});

test("a lesson ticked as held is sent only with its own quote on screen; a failed quote says so and loads again", async () => {
  quote.current = { status: "failed" };
  payer.current = null;
  const dialog = await openAndFill();
  const form = within(dialog).getByRole("form");
  fireEvent.submit(form);
  await waitFor(() =>
    expect(amountOf(dialog).textContent).toBe(copy.amountFailed),
  );
  expect(dialog.textContent).toContain(copy.payerFailed);
  // Without the API's answer the box is unticked; ticked by hand, the lesson waits for its amount.
  fireEvent.click(within(dialog).getByRole("checkbox", { name: copy.held }));
  fireEvent.submit(form);

  quote.current = undefined;
  fireEvent.click(within(dialog).getByText(copy.amountRetry));
  fireEvent.submit(form);
  expect(document.activeElement).toBe(amountOf(dialog));
  await quoted(dialog);
  // Typed over, the amount on screen is none for the new minutes: Enter right after sends nothing.
  fireEvent.change(
    within(dialog).getByLabelText(copy.otherDuration, { exact: false }),
    { target: { value: "405" } },
  );
  fireEvent.submit(form);
  await quoted(dialog);
  expect(sent).toHaveLength(0);
  fireEvent.submit(form);
  await waitFor(() => expect(sent).toHaveLength(1));
  expect(sent[0]).toMatchObject({ minutes: "405", held: "on" });
});

test("a rate the API refuses says why at its field, and a held lesson is not sent with it", async () => {
  const refusal = copy.errors.rate_not_quarter_hour!;
  quote.current = { status: "failed", rateMessage: refusal };
  const dialog = await openAndFill();
  await within(dialog).findByText(refusal);
  fireEvent.click(within(dialog).getByRole("checkbox", { name: copy.held }));
  submit(dialog);
  // One left unticked bills nothing yet, so it is the first to go out.
  fireEvent.click(within(dialog).getByRole("checkbox", { name: copy.held }));
  await unlocked(dialog);
  submit(dialog);
  await waitFor(() => expect(sent).not.toHaveLength(0));
  expect(sent.map(({ held }) => held)).toEqual([undefined]);
});

test("a double click sends one create; until the answer the button says it is busy, no field changes and the dialog stays open", async () => {
  let release = () => {};
  pending.current = new Promise((resolve) => (release = resolve));
  answer.current = { status: "refused", message: "nope" };
  const dialog = await openAndFill();
  const button = within(dialog).getByRole("button", { name: copy.submit });
  await quoted(dialog);
  submit(dialog);
  await waitFor(() =>
    expect(button.getAttribute("aria-disabled")).toBe("true"),
  );
  submit(dialog);
  submit(dialog);
  for (const name of ["Mathe", "90"]) {
    fireEvent.click(within(dialog).getByRole("radio", { name }));
  }
  fireEvent.click(within(dialog).getByRole("checkbox", { name: copy.held }));
  // Opened, or typed on while closed, the list would choose another student.
  for (const key of ["ArrowDown", copy.studentPlaceholder[0]]) {
    fireEvent.keyDown(
      within(dialog).getByRole("combobox", { name: copy.student }),
      { key },
    );
  }
  expect(screen.queryByRole("listbox")).toBeNull();
  for (const label of [
    copy.date,
    copy.time,
    copy.otherDuration,
    copy.rate,
    copy.note,
  ]) {
    expect(
      within(dialog).getByLabelText(new RegExp(`^${label}`)),
    ).toHaveProperty("readOnly", true);
  }
  fireEvent.click(within(dialog).getByText(copy.cancel));
  fireEvent.keyDown(dialog, { key: "Escape" });
  release();
  await within(dialog).findByRole("alert");
  expect(sent).toHaveLength(1);
  // The refusal is about what is on screen: a second click sends the same lesson.
  submit(dialog);
  await waitFor(() => expect(sent).toHaveLength(2));
  expect(sent[1]).toEqual(sent[0]);
});

test("while a create runs its quote does not load again, so “Als gehalten abhaken” stays as sent", async () => {
  let release = () => {};
  pending.current = new Promise((resolve) => (release = resolve));
  answer.current = { status: "refused", message: "nope" };
  quote.current = { status: "failed" };
  const dialog = await openAndFill();
  const box = within(dialog).getByRole("checkbox", { name: copy.held });
  await shows(dialog, copy.amountFailed);
  await unlocked(dialog);
  submit(dialog);
  await waitFor(() => expect(sent).toHaveLength(1));
  quote.current = undefined;
  fireEvent.click(within(dialog).getByText(copy.amountRetry));
  release();
  await within(dialog).findByRole("alert");
  expect(box).toHaveProperty("checked", false);
  fireEvent.click(within(dialog).getByText(copy.amountRetry));
  await quoted(dialog);
  expect(box).toHaveProperty("checked", true);
});

test.each([
  { status: "refused" as const, message: copy.errors.lesson_already_exists! },
  { status: "uncertain" as const, message: copy.uncertain },
])(
  "a create answered $status keeps the dialog open with its message, and nothing claims success",
  async (state) => {
    answer.current = state;
    const dialog = await openAndFill();
    fireEvent.click(within(dialog).getByRole("radio", { name: "90" }));
    await quoted(dialog);
    fireEvent.click(within(dialog).getByRole("checkbox", { name: copy.held }));
    submit(dialog);
    expect((await within(dialog).findByRole("alert")).textContent).toBe(
      state.message,
    );
    expect(screen.getByRole("dialog", { name: copy.title })).toBe(dialog);
    // What was entered stays for a correction: a second click sends the same lesson again.
    submit(dialog);
    await waitFor(() => expect(sent).toHaveLength(2));
    expect(sent[1]).toEqual(sent[0]);
    expect(sent[1]).toMatchObject({
      student_id: STUDENT,
      subject: "Physik",
      minutes: "90",
      time: "15:30",
    });
    expect(sent[1]).not.toHaveProperty("held");
    // A refusal goes once what it is about changes; an open outcome stays.
    await within(dialog).findByRole("alert");
    fireEvent.change(within(dialog).getByLabelText(copy.note), {
      target: { value: "Klausur" },
    });
    expect(within(dialog).queryAllByRole("alert")).toHaveLength(
      state.status === "uncertain" ? 1 : 0,
    );
  },
);

test("a double click: the one that opens the dialog does not close it, the one on “Abbrechen” writes nothing to the row behind it", async () => {
  const lesson = {
    id: "row",
    day: "Mo., 07.12.",
    time: "16:00–17:30",
    studentName: "Lea Becker",
    subject: "Physik",
    minutes: 90,
    marks: [],
    edit: {
      id: "row",
      studentId: "s1",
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
          status: "planned" as const,
          calendarState: "in_calendar" as const,
          startsAt: "2026-12-07T15:00:00+00:00",
          minutes: 90,
        },
        confirmed: false,
        stored: null,
      },
    },
  };
  render(
    <>
      <AddLessonDialog options={OPTIONS} />
      <NotConfirmedLessons total={1} lessons={[lesson]} />
    </>,
  );
  fireEvent.click(screen.getByRole("button", { name: copy.open }));
  const dialog = await screen.findByRole("dialog", { name: copy.title });
  // The second click falls on whatever of the dialog, or its backdrop, lies over the button.
  fireEvent.click(screen.getByText(copy.cancel));
  expect(screen.queryByRole("dialog", { name: copy.title })).toBe(dialog);
  await waitFor(() => {
    fireEvent.click(screen.getByText(copy.cancel));
    expect(screen.queryByRole("dialog", { name: copy.title })).toBeNull();
  });
  const behind = screen.getByText("Gehalten");
  fireEvent.click(behind);
  await waitFor(() => expect(behind.getAttribute("aria-disabled")).toBeNull());
  expect(sent).toHaveLength(0);
});

test("a lost answer keeps the dialog with what was entered; when its options cannot be read again, it claims no reload", async () => {
  const { rerender } = render(<AddLessonDialog options={OPTIONS} />);
  let lose = () => {};
  pending.current = new Promise((_, reject) => {
    lose = () => reject(new TypeError("Failed to fetch"));
  });
  const dialog = await openAndFill(false);
  await quoted(dialog);
  fireEvent.click(within(dialog).getByRole("checkbox", { name: copy.held }));
  submit(dialog);
  await waitFor(() => expect(sent).toHaveLength(1));
  rerender(<AddLessonDialog options={undefined} />);
  lose();
  expect((await within(dialog).findByRole("alert")).textContent).toBe(
    copy.uncertainStale,
  );
  expect(within(dialog).getByLabelText(copy.date)).toHaveProperty(
    "value",
    "2026-12-08",
  );
});

test("a created lesson closes the dialog; Enter while it closes sends nothing, and the next one sends again", async () => {
  // Radix keeps a closing dialog in the page while a CSS animation runs; jsdom has none of the real styles.
  const style = document.createElement("style");
  style.textContent = `[role="dialog"] { animation-name: rise } [role="dialog"][data-state="closed"] { animation-name: fall }`;
  document.head.append(style);
  vi.stubGlobal("CSS", { escape: String });
  onTestFinished(() => {
    style.remove();
    vi.unstubAllGlobals();
  });

  let dialog = await openAndFill();
  const form = within(dialog).getByRole("form");
  await quoted(dialog);
  submit(dialog);
  await waitFor(() => expect(dialog.dataset.state).toBe("closed"));
  answer.current = { status: "refused", message: "nope" };
  expect(form.isConnected).toBe(true);
  fireEvent.submit(form);
  fireEvent(
    dialog,
    Object.assign(new Event("animationend"), { animationName: "fall" }),
  );
  await waitFor(() =>
    expect(screen.queryByRole("dialog", { name: copy.title })).toBeNull(),
  );
  expect(sent).toHaveLength(1);

  dialog = await openAndFill(false);
  await quoted(dialog);
  submit(dialog);
  await waitFor(() => expect(sent).toHaveLength(2));
});

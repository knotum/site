import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeAll, expect, test, vi } from "vitest";

import {
  addLesson as addCopy,
  editLesson as copy,
  recordCancellation as cancelCopy,
} from "@/content/lessons";

import type { EditableLesson, EditLessonState } from "../model/edit-lesson";
import type { NotConfirmedLesson } from "../model/not-confirmed";

const { saves, quotes, quote, resolves, confirms, answer, held } = vi.hoisted(
  () => ({
    /** Each "Speichern": the lesson the popover opened with, and its form. */
    saves: [] as { start: unknown; form: Record<string, FormDataEntryValue> }[],
    /** The inputs each quote was asked for. */
    quotes: [] as unknown[],
    /** What the quote answers. */
    quote: { current: "quoted" as "quoted" | "failed" },
    /** The lessons "Neu ermitteln" was sent for. */
    resolves: [] as FormDataEntryValue[],
    /** The outcomes a not-confirmed row sent. */
    confirms: [] as number[],
    /** What a save answers; `lost` when its answer never arrives. */
    answer: { current: { status: "saved" } as EditLessonState | "lost" },
    /** Set to hold a write's answer open, as a slow API would. */
    held: { current: undefined as Promise<void> | undefined },
  }),
);

vi.mock("../server/actions", () => ({
  editLesson: async (start: unknown, _previous: unknown, form: FormData) => {
    saves.push({ start, form: Object.fromEntries(form) });
    await held.current;
    if (answer.current === "lost") throw new TypeError("Failed to fetch");
    return answer.current;
  },
  // 31,25 € is no product of the minutes and any rate on screen: an amount the popover worked out would differ.
  quoteLesson: async (input: unknown) => {
    quotes.push(input);
    return { status: quote.current, amountCents: 3125, payerName: null };
  },
  recordCancellation: async () => ({ status: "idle" }),
  confirmLesson: async () => {
    confirms.push(1);
    return {};
  },
  resolveLessonPayer: async (_previous: unknown, form: FormData) => {
    resolves.push(form.get("lessonId")!);
    await held.current;
    return answer.current === "lost"
      ? Promise.reject(new TypeError("Failed to fetch"))
      : { status: "resolved" };
  },
}));

vi.mock("@/lib/reread-page", () => ({ rereadPage: async () => {} }));

import { ConfirmOutcomeProvider } from "./confirm-outcome";
import { EditLessonPopover } from "./edit-lesson-popover";
import { NotConfirmedLessons } from "./not-confirmed-lessons";

beforeAll(() => {
  // jsdom lacks the layout API Radix's positioning calls.
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});

afterEach(() => {
  vi.restoreAllMocks();
  // A popover that closes holds writes back for a moment; the next test starts after it.
  vi.useFakeTimers();
  cleanup();
  vi.runAllTimers();
  vi.useRealTimers();
  confirms.length = 0;
  saves.length = 0;
  quotes.length = 0;
  quote.current = "quoted";
  resolves.length = 0;
  held.current = undefined;
  answer.current = { status: "saved" };
});

const lesson: EditableLesson = {
  id: "00000000-0000-4000-8000-000000000761",
  studentId: "00000000-0000-4000-8000-000000000207",
  studentName: "Nora Klein",
  planned: "Mo., 07.12. 18:00–19:00",
  date: "2026-12-07",
  time: "18:00",
  minutes: 90,
  rate: "",
  note: "",
  amountCents: 6000,
  charged: false,
  cancellation: {
    subject: "Mathe",
    day: "Mo., 07.12.",
    time: "18:00–19:30",
    shown: {
      status: "held",
      calendarState: "in_calendar",
      startsAt: "2026-12-07T15:00:00+00:00",
      minutes: 90,
    },
    confirmed: true,
    stored: null,
  },
};

/** Renders a row's trigger and opens its popover. */
async function open(
  props: { lesson?: EditableLesson; resolvePayer?: boolean } = {},
) {
  render(
    <EditLessonPopover lesson={props.lesson ?? lesson} {...props}>
      Nora Klein
    </EditLessonPopover>,
  );
  fireEvent.click(screen.getByRole("button", { name: /Nora Klein/ }));
  return screen.findByRole("dialog", { name: copy.title });
}

const amountOf = (popover: HTMLElement) =>
  within(popover).getByLabelText(copy.amount).textContent;
const quoted = (popover: HTMLElement) =>
  waitFor(() => expect(amountOf(popover)).toBe("31,25\u00a0€"));
/** "Speichern" sends again: a moment after the quote's answer. */
const unlocked = (popover: HTMLElement) =>
  waitFor(() =>
    expect(
      within(popover)
        .getByRole("button", { name: copy.submit })
        .getAttribute("aria-disabled"),
    ).toBeNull(),
  );

const row: NotConfirmedLesson = {
  id: lesson.id,
  day: "Mo., 07.12.",
  time: "18:00–19:30",
  studentName: "Nora Klein",
  subject: "Mathe",
  minutes: 90,
  marks: [],
  edit: lesson,
};

test("“Betrag” is the lesson's API amount, and the quote's for an unsaved change of the inputs it depends on", async () => {
  const popover = await open();
  expect(amountOf(popover)).toBe("60,00\u00a0€");
  expect(within(popover).getByLabelText(copy.end).textContent).toBe("19:30");

  // A note changes no amount: no quote.
  fireEvent.change(within(popover).getByLabelText(copy.note), {
    target: { value: "Länger gemacht" },
  });
  expect(amountOf(popover)).toBe("60,00\u00a0€");

  fireEvent.click(within(popover).getByRole("radio", { name: "60" }));
  // Until its own quote came, a changed input shows no amount.
  expect(amountOf(popover)).toBe(addCopy.amountPending);
  await quoted(popover);
  expect(quotes).toEqual([
    {
      studentId: lesson.studentId,
      date: "2026-12-07",
      time: "18:00",
      minutes: "60",
      rate: "",
      lesson: { id: lesson.id, rate: "" },
    },
  ]);
  expect(within(popover).getByLabelText(copy.end).textContent).toBe("19:00");
});

test("“Speichern” sends the inputs on screen with the lesson as it opened, and a save closes the popover", async () => {
  // The popover closes with an animation, as in the browser: it stays in the page for a moment.
  vi.spyOn(window, "getComputedStyle").mockImplementation(
    (element) =>
      ({
        get animationName() {
          return element.getAttribute("data-state") ?? "none";
        },
        getPropertyValue: () => "",
      }) as unknown as CSSStyleDeclaration,
  );
  const popover = await open();
  fireEvent.change(
    within(popover).getByLabelText(copy.otherDuration, { exact: false }),
    { target: { value: "75" } },
  );
  const form = within(popover).getByRole("form");
  const submit = within(popover).getByRole("button", { name: copy.submit });
  // The second click of a double click whose first came before the amount: nobody read it.
  await quoted(popover);
  submit.click();
  fireEvent.submit(form);
  expect(saves).toHaveLength(0);
  await unlocked(popover);
  // Two clicks before React renders again: one write.
  act(() => {
    submit.click();
    submit.click();
  });
  // While it closes, a further Enter stores nothing again.
  await waitFor(() => expect(popover.dataset.state).toBe("closed"));
  expect(popover.isConnected).toBe(true);
  await act(async () => fireEvent.submit(form));
  expect(saves).toHaveLength(1);
  expect(saves[0]).toEqual({
    start: {
      lessonId: lesson.id,
      date: "2026-12-07",
      time: "18:00",
      minutes: "90",
      rate: "",
      note: "",
    },
    form: {
      minutes: "75",
      date: "2026-12-07",
      time: "18:00",
      rate: "",
      note: "",
    },
  });
});

// A refusal keeps what was entered, to correct and save again. After an open answer the page was read again, so
// the popover offers only "Schließen": a further "Speichern" would compare against the lesson as it first opened.
test.each([
  [
    "a refused save keeps the popover open with its message, and nothing claims success",
    { status: "refused", message: copy.errors.lesson_charged! },
    true,
  ],
  [
    "an uncertain save keeps the popover open with its message and offers only “Schließen”",
    { status: "uncertain", message: copy.uncertain },
    false,
  ],
  ["a save whose answer is lost counts as uncertain", "lost", false],
] as const)("%s", async (_name, state, savesAgain) => {
  answer.current = state;
  const popover = await open();
  fireEvent.click(within(popover).getByRole("radio", { name: "45" }));
  await quoted(popover);
  await unlocked(popover);
  const submit = within(popover).getByRole("button", { name: copy.submit });
  submit.focus();
  fireEvent.click(submit);
  const alert = await within(popover).findByRole("alert");
  expect(alert.textContent).toBe(
    state === "lost" ? copy.uncertain : state.message,
  );
  expect(screen.getByRole("dialog", { name: copy.title })).toBe(popover);
  for (const name of [copy.submit, copy.cancel]) {
    expect(within(popover).queryByRole("button", { name }) !== null).toBe(
      savesAgain,
    );
  }
  if (!savesAgain) {
    // "Speichern" is gone with the focus it held: the focus stays in the popover.
    const close = within(popover)
      .getAllByRole("button", { name: copy.close })
      .at(-1)!;
    expect(document.activeElement).toBe(close);
    // It stands where "Speichern" was: a second click does not take the answer away unread.
    fireEvent.click(close);
    expect(screen.getByRole("dialog", { name: copy.title })).toBe(popover);
    return;
  }
  // Every field keeps what was entered: a second click sends the same change.
  fireEvent.click(within(popover).getByRole("button", { name: copy.submit }));
  await waitFor(() => expect(saves).toHaveLength(2));
  expect(saves[1]).toEqual(saves[0]);
  expect(saves[1]!.form.minutes).toBe("45");
  // The same refusal is a new alert, so it is announced again.
  expect(await within(popover).findByRole("alert")).not.toBe(alert);
  // It goes once what it is about changes.
  fireEvent.change(within(popover).getByLabelText(copy.note), {
    target: { value: "Länger gemacht" },
  });
  expect(within(popover).queryByRole("alert")).toBeNull();
});

test("a changed duration is saved only with its own quote on screen; a failed quote says so and loads again", async () => {
  quote.current = "failed";
  const popover = await open();
  const form = within(popover).getByRole("form");
  fireEvent.click(within(popover).getByRole("radio", { name: "60" }));
  fireEvent.submit(form);
  await waitFor(() =>
    expect(amountOf(popover)).toContain(addCopy.amountFailed),
  );
  fireEvent.submit(form);

  quote.current = "quoted";
  fireEvent.click(within(popover).getByText(addCopy.amountRetry));
  fireEvent.submit(form);
  await quoted(popover);
  expect(saves).toHaveLength(0);
  await unlocked(popover);
  fireEvent.submit(form);
  await waitFor(() => expect(saves).toHaveLength(1));
});

test("“Neu ermitteln” and “Absage eintragen” drop no unsaved change, and neither write starts while the other runs", async () => {
  answer.current = { status: "refused", message: copy.errors.lesson_charged! };
  const popover = await open({ resolvePayer: true });
  const button = (name: string) =>
    within(popover).getByRole("button", { name });
  const note = within(popover).getByLabelText(copy.note);
  fireEvent.change(note, { target: { value: "Länger gemacht" } });
  for (const name of [copy.resolvePayer, cancelCopy.open]) {
    fireEvent.click(button(name));
    expect(within(popover).getByRole("alert").textContent).toBe(copy.unsaved);
  }
  expect(note).toHaveProperty("value", "Länger gemacht");

  let release = () => {};
  held.current = new Promise((resolve) => (release = resolve));
  fireEvent.change(note, { target: { value: "" } });
  fireEvent.click(button(copy.submit));
  expect(button(copy.resolvePayer).getAttribute("aria-disabled")).toBe("true");
  fireEvent.click(button(copy.resolvePayer));
  // Closed now, it would take the answer with it.
  fireEvent.click(button(copy.close));
  fireEvent.click(button(copy.cancel));
  fireEvent.keyDown(popover, { key: "Escape" });
  await act(async () => release());
  // The refusal shows: nothing took the popover away.
  await within(popover).findByText(copy.errors.lesson_charged!);
  expect(resolves).toEqual([]);

  held.current = new Promise((resolve) => (release = resolve));
  fireEvent.click(button(copy.resolvePayer));
  expect(button(copy.submit).getAttribute("aria-disabled")).toBe("true");
  fireEvent.click(button(copy.submit));
  await act(async () => release());
  expect([saves.length, resolves.length]).toEqual([1, 1]);
});

test("from “Speichern” until the answer no field changes: an open answer locks the popover with what was sent", async () => {
  answer.current = "lost";
  const popover = await open();
  const minutes = (value: string) =>
    within(popover).getByRole("radio", { name: new RegExp(`^${value}`) });
  fireEvent.click(minutes("60"));
  await quoted(popover);
  await unlocked(popover);
  let release = () => {};
  held.current = new Promise((resolve) => (release = resolve));
  fireEvent.click(within(popover).getByRole("button", { name: copy.submit }));
  fireEvent.click(minutes("45"));
  for (const label of [
    copy.date,
    copy.time,
    copy.otherDuration,
    copy.rate,
    copy.note,
  ]) {
    expect(
      within(popover).getByLabelText(new RegExp(`^${label}`)),
    ).toHaveProperty("readOnly", true);
  }
  await act(async () => release());
  await within(popover).findByRole("alert");
  fireEvent.click(minutes("45"));
  expect(saves.map(({ form }) => form.minutes)).toEqual(["60"]);
  expect(minutes("60").getAttribute("aria-checked")).toBe("true");
});

// The row leaves with the page read again, before the answer or once the popover shows it: a stored duration answered
// with an error starts the row afresh, and a list that could not be read again is gone.
test.each([
  [copy.submit, "before"],
  [copy.resolvePayer, "after"],
])(
  "an open answer to “%s” whose row left %s it stays above the lists, and the focus moves to its list's heading",
  async (name, when) => {
    answer.current = "lost";
    const page = (shown: boolean) => (
      <main>
        <ConfirmOutcomeProvider headingId="ready" fallbackFocusId="ready">
          <h2 id="ready" tabIndex={-1}>
            Bereit
          </h2>
          {shown ? (
            <EditLessonPopover
              lesson={lesson}
              resolvePayer
              listHeadingId="ready"
            >
              Nora Klein
            </EditLessonPopover>
          ) : null}
        </ConfirmOutcomeProvider>
      </main>
    );
    const { rerender } = render(page(true));
    fireEvent.click(screen.getByRole("button", { name: /Nora Klein/ }));
    const popover = await screen.findByRole("dialog", { name: copy.title });
    let release = () => {};
    held.current = new Promise((resolve) => (release = resolve));
    const button = within(popover).getByRole("button", { name });
    button.focus();
    fireEvent.click(button);
    if (when === "before") rerender(page(false));
    await act(async () => release());
    if (when === "after") {
      await within(popover).findByRole("alert");
      rerender(page(false));
    }
    expect((await screen.findByRole("alert")).textContent).toBe(
      `Nora Klein, Mo., 07.12., 18:00–19:30: ${copy.uncertain}`,
    );
    expect(document.activeElement).toBe(
      screen.getByRole("heading", { name: "Bereit" }),
    );
    held.current = undefined;
    rerender(page(true));
    const press = async (pressed: string) => {
      fireEvent.click(screen.getByRole("button", { name: /Nora Klein/ }));
      fireEvent.click(await screen.findByRole("button", { name: pressed }));
    };
    // "Speichern" without a change sends nothing, so it settles nothing.
    answer.current = { status: "unchanged" };
    await press(copy.submit);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(screen.getByRole("alert")).toBeDefined();
    // The lesson's next write is confirmed: nothing about it is open any more.
    answer.current = { status: "saved" };
    await press(name);
    await waitFor(() => expect(screen.queryByRole("alert")).toBeNull());
  },
);

test("a lesson charged on an invoice opens read-only: no “Speichern”, no quote, nothing to send", async () => {
  const popover = await open({ lesson: { ...lesson, charged: true } });
  expect(within(popover).queryByRole("button", { name: copy.submit })).toBe(
    null,
  );
  expect(within(popover).getByLabelText(copy.date)).toHaveProperty(
    "readOnly",
    true,
  );
  expect(within(popover).getByRole("radio", { name: "60" })).toHaveProperty(
    "disabled",
    true,
  );
  expect(popover.textContent).toContain(copy.charged);
  expect(amountOf(popover)).toBe("60,00\u00a0€");
  expect(quotes).toEqual([]);
});

test("while a not-confirmed row's popover saves, the row sends nothing and shows it; the answer frees it", async () => {
  answer.current = { status: "refused", message: copy.errors.lesson_charged! };
  render(<NotConfirmedLessons total={1} lessons={[row]} />);
  fireEvent.click(screen.getByRole("button", { name: new RegExp(copy.open) }));
  const popover = await screen.findByRole("dialog", { name: copy.title });
  fireEvent.click(within(popover).getByRole("radio", { name: "60" }));
  await quoted(popover);
  await unlocked(popover);
  let release = () => {};
  held.current = new Promise((resolve) => (release = resolve));
  const outcome = (name: string) => screen.getByRole("button", { name });
  fireEvent.click(within(popover).getByRole("button", { name: copy.submit }));
  expect(saves).toHaveLength(1);
  // The old duration, 90 minutes, would overwrite the one being saved.
  for (const name of ["Gehalten", "Absage < 24 h", "Ausgefallen"]) {
    expect(outcome(name).getAttribute("aria-disabled")).toBe("true");
    fireEvent.click(outcome(name));
  }
  const chips = screen
    .getAllByRole("radio")
    .filter((chip) => !popover.contains(chip));
  expect(chips.map((chip) => chip.hasAttribute("disabled"))).toEqual(
    chips.map(() => true),
  );
  await act(async () => release());
  expect(confirms).toEqual([]);
  await waitFor(() =>
    expect(outcome("Gehalten").getAttribute("aria-disabled")).toBeNull(),
  );
});

// The popover lies over the rows below: the second click of a double click hits "Gehalten" there.
test.each([copy.cancel, copy.submit])(
  "a second click after “%s” closed the popover confirms no row below it",
  async (name) => {
    render(<NotConfirmedLessons total={1} lessons={[row]} />);
    fireEvent.click(
      screen.getByRole("button", { name: new RegExp(copy.open) }),
    );
    const popover = await screen.findByRole("dialog", { name: copy.title });
    fireEvent.click(within(popover).getByRole("button", { name }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Gehalten" }));
    });
    expect(confirms).toEqual([]);
  },
);

test("“Neu ermitteln” is offered on a row of a block without a payer and sends its lesson, never on a not-confirmed row", async () => {
  const popover = await open({ resolvePayer: true });
  fireEvent.click(
    within(popover).getByRole("button", { name: copy.resolvePayer }),
  );
  await waitFor(() => expect(resolves).toEqual([lesson.id]));
  cleanup();

  render(<NotConfirmedLessons total={1} lessons={[row]} />);
  fireEvent.click(screen.getByRole("button", { name: new RegExp(copy.open) }));
  const fromRow = await screen.findByRole("dialog", { name: copy.title });
  expect(
    within(fromRow).queryByRole("button", { name: copy.resolvePayer }),
  ).toBe(null);
});

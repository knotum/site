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
  editLesson as editCopy,
  recordCancellation as copy,
} from "@/content/lessons";

import type {
  CancellationInputs,
  CancellationPreviewInput,
  CancellationPreviewView,
  RecordCancellationState,
} from "../model/cancellation";
import { useSettling } from "@/lib/list-change";

import type { EditableLesson } from "../model/edit-lesson";
import type { CancellationStart } from "../server/actions";

const { records, previews, preview, opening, answer } = vi.hoisted(() => ({
  /** Each "Absage speichern": the lesson as the page showed it, which it was bound to, and its form. */
  records: [] as {
    lessonId: string;
    confirmed: boolean;
    shown: unknown;
    form: Record<string, FormDataEntryValue>;
  }[],
  /** The inputs each preview was asked for. */
  previews: [] as unknown[],
  preview: {
    current: (() => ({ status: "failed" })) as (
      input: CancellationPreviewInput,
    ) => CancellationPreviewView,
  },
  /** "Abgesagt am" as the server gives it when B4 opens: none, as the lesson started. */
  opening: { current: "" as string | Promise<string> },
  /** What a save answers; a promise holds it open, as a slow API would; `lost` when its answer never arrives. */
  answer: {
    current: { status: "recorded" } as
      RecordCancellationState | Promise<RecordCancellationState> | "lost",
  },
}));

vi.mock("../server/actions", () => ({
  recordCancellation: async (
    start: CancellationStart,
    _previous: unknown,
    form: FormData,
  ) => {
    records.push({ ...start, form: Object.fromEntries(form) });
    if (answer.current === "lost") throw new TypeError("Failed to fetch");
    return answer.current;
  },
  previewCancellation: async (input: CancellationPreviewInput) => {
    previews.push(input);
    return preview.current(input);
  },
  readCancelledAt: async () => ({ cancelledAt: await opening.current }),
  editLesson: async () => ({ status: "saved" }),
  quoteLesson: async () => ({ status: "failed" }),
  resolveLessonPayer: async () => ({ status: "resolved" }),
}));

vi.mock("@/lib/reread-page", () => ({ rereadPage: async () => {} }));

import { ConfirmOutcomeProvider, useReportOutcome } from "./confirm-outcome";
import { EditLessonPopover } from "./edit-lesson-popover";
import { RecordCancellationProvider } from "./record-cancellation-dialog";

beforeAll(() => {
  // jsdom lacks the layout API Radix's positioning calls.
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});

afterEach(() => {
  // An outcome holds closing back for a moment; the next test starts after it.
  vi.useFakeTimers();
  cleanup();
  vi.runAllTimers();
  vi.useRealTimers();
  records.length = 0;
  previews.length = 0;
  preview.current = () => ({ status: "failed" });
  opening.current = "";
  answer.current = { status: "recorded" };
});

const lesson: EditableLesson = {
  id: "00000000-0000-4000-8000-000000000731",
  studentId: "00000000-0000-4000-8000-000000000203",
  studentName: "Elif Yılmaz",
  planned: "Mo., 07.12. 10:00–10:45",
  date: "2026-12-07",
  time: "10:00",
  minutes: 45,
  rate: "",
  note: "",
  amountCents: 3000,
  charged: false,
  cancellation: {
    subject: "Python",
    day: "Mo., 07.12.",
    time: "10:00–10:45",
    shown: {
      status: "cancelled",
      calendarState: "changed",
      startsAt: "2026-12-07T09:00:00+00:00",
      minutes: 45,
    },
    confirmed: false,
    stored: null,
  },
};

/**
 * A preview whose answer follows no clock: 31,25 € and the suggestion as given, so a B4 that worked out a notice
 * or an amount itself would differ.
 */
const suggesting =
  (notice: "late" | "in_time" | null, suggestBillable: boolean | null) =>
  (): CancellationPreviewView => ({
    status: "previewed",
    amountCents: 3125,
    minutesBefore: notice === null ? null : 1290,
    notice,
    suggestBillable,
  });

/** Stands for a row that writes, and for the open answers earlier writes of this and another lesson left. */
function Behind() {
  const report = useReportOutcome();
  const leaveOpen = () => {
    for (const [lessonId, name] of [
      [lesson.id, "Elif"],
      ["another", "Noah"],
    ] as const) {
      report?.({ lessonId, lesson: name, message: "offen", uncertain: true });
    }
  };
  return (
    <button data-testid="behind" disabled={useSettling()} onClick={leaveOpen} />
  );
}

/** A list below B4's provider, as A2 holds them, with the lesson's row or, once it left, without it. */
const page = (row: EditableLesson | null) => (
  <ConfirmOutcomeProvider headingId="behind" fallbackFocusId="behind">
    <RecordCancellationProvider fallbackFocusId="list">
      {row && <EditLessonPopover lesson={row}>Elif Yılmaz</EditLessonPopover>}
      <Behind />
    </RecordCancellationProvider>
  </ConfirmOutcomeProvider>
);

/** Opens the popover of the row, then B4 from it; `leave` takes the row out of its list, as a re-read does. */
let leave = () => {};
async function openB4(start: EditableLesson = lesson) {
  const { rerender } = render(page(start));
  leave = () => rerender(page(null));
  fireEvent.click(screen.getByRole("button", { name: /Elif Yılmaz/ }));
  const popover = await screen.findByRole("dialog", { name: editCopy.title });
  const opener = within(popover).getByRole("button", { name: copy.open });
  // The second click of a double click on "Absage eintragen" does not close what the first one opened. The clock
  // stands still between the two, however slow the machine is.
  const clock = vi.spyOn(performance, "now").mockReturnValue(performance.now());
  fireEvent.click(opener);
  const dialog = screen.getByRole("dialog", { name: copy.title });
  fireEvent.click(within(dialog).getByRole("button", { name: copy.cancel }));
  clock.mockRestore();
  return dialog;
}

const radio = (dialog: HTMLElement, name: string) =>
  within(dialog).getByRole("radio", { name });
const chip = (dialog: HTMLElement, name: string) =>
  within(dialog).getByRole("button", { name });
const at = (dialog: HTMLElement, value: string) =>
  fireEvent.change(within(dialog).getByLabelText(copy.cancelledAt), {
    target: { value },
  });
/** The preview's live region, above the one of the outcome. */
const banner = (dialog: HTMLElement) =>
  within(dialog).getAllByRole("status")[0]!;
/** "Absage speichern" sends again: a moment after the preview's answer, longer on a busy machine than by default. */
const unlocked = (dialog: HTMLElement) =>
  waitFor(
    () =>
      expect(
        within(dialog)
          .getByRole("button", { name: copy.submit })
          .getAttribute("aria-disabled"),
      ).toBeNull(),
    { timeout: 4000 },
  );
/** A double click on "Absage speichern", faster than React renders: it sends once. */
const save = (dialog: HTMLElement) =>
  act(() => {
    const button = within(dialog).getByRole("button", { name: copy.submit });
    button.click();
    button.click();
  });

// What is checked on screen is what goes out, field by field, for each kind (L6's acceptance); a pick wins over the
// API's suggestion and holds when "Abgesagt am" changes.
test.each([
  [
    "a family's late cancellation: time, channel, “Kulanz” held over a new time, and “Notfall”",
    suggesting("late", true),
    (dialog: HTMLElement) => {
      at(dialog, "2026-12-06T13:00");
      fireEvent.click(chip(dialog, "WhatsApp"));
    },
    async (dialog: HTMLElement) => {
      fireEvent.click(radio(dialog, copy.billings.waive));
      fireEvent.click(chip(dialog, "Notfall"));
      at(dialog, "2026-12-06T14:00");
      // Whether the pick fits the new time is not on screen yet.
      save(dialog);
      await waitFor(() => expect(previews).toHaveLength(2));
      await waitFor(() =>
        expect(banner(dialog).textContent).toContain("vorher"),
      );
      expect(records).toEqual([]);
    },
    {
      kind: "family",
      cancelledAt: "2026-12-06T14:00",
      channel: "whatsapp",
      status: "cancelled",
      billing: "waive",
      reason: "emergency",
    },
  ],
  [
    "a family's cancellation picked “rechtzeitig” against a late suggestion",
    suggesting("late", true),
    async (dialog: HTMLElement) => {
      await unlocked(dialog);
      at(dialog, "2026-12-06T13:00");
      // Nothing is checked yet, and the preview is about to: the save waits for it.
      save(dialog);
    },
    (dialog: HTMLElement) => {
      fireEvent.click(radio(dialog, copy.statuses.not_held));
      expect(banner(dialog).textContent).toContain(copy.conflicts.late);
    },
    {
      kind: "family",
      cancelledAt: "2026-12-06T13:00",
      channel: "",
      status: "not_held",
    },
  ],
  [
    "“Nicht erschienen”: no time and no channel, billed as suggested, with “Schule”",
    suggesting(null, true),
    async (dialog: HTMLElement) => {
      await unlocked(dialog);
      fireEvent.click(radio(dialog, copy.kinds.no_show));
      save(dialog);
    },
    (dialog: HTMLElement) => fireEvent.click(chip(dialog, "Schule")),
    { kind: "no_show", status: "cancelled", billing: "bill", reason: "school" },
  ],
  [
    "“Ich sage ab”: time and channel, never billed, no reason",
    suggesting("late", false),
    (dialog: HTMLElement) => {
      fireEvent.click(radio(dialog, copy.kinds.maintainer));
      at(dialog, "2026-12-07T08:00");
      fireEvent.click(chip(dialog, "Telefon"));
    },
    () => {},
    {
      kind: "maintainer",
      cancelledAt: "2026-12-07T08:00",
      channel: "phone",
      status: "not_held",
    },
  ],
])("B4 sends what it shows: %s", async (_name, answers, fill, pick, sent) => {
  preview.current = answers;
  const dialog = await openB4();
  await fill(dialog);
  // The suggestion is checked once the preview answered.
  await waitFor(() => expect(previews).toHaveLength(1));
  if (sent.kind !== "maintainer") {
    await waitFor(() =>
      expect(
        radio(dialog, copy.billings.bill).getAttribute("aria-checked"),
      ).toBe("true"),
    );
  }
  await pick(dialog);
  await unlocked(dialog);
  save(dialog);
  await waitFor(() => expect(records).toHaveLength(1));
  expect(records[0]).toEqual({
    lessonId: lesson.id,
    confirmed: false,
    shown: lesson.cancellation.shown,
    form: sent,
  });
  await within(dialog).findByText(copy.recorded);
});

test("the preselection is the preview's, asked again for each new time; nothing is checked before its answer", async () => {
  preview.current = suggesting("in_time", false);
  const dialog = await openB4();
  at(dialog, "2026-12-01T09:00");
  expect(
    within(dialog).queryByRole("radio", {
      checked: true,
      name: copy.statuses.not_held,
    }),
  ).toBeNull();
  await waitFor(() =>
    expect(
      radio(dialog, copy.statuses.not_held).getAttribute("aria-checked"),
    ).toBe("true"),
  );
  expect(
    within(dialog).queryByRole("radiogroup", { name: copy.billing }),
  ).toBeNull();

  // Late, yet not suggested for billing: the screen follows the API's answer, not the times.
  preview.current = suggesting("late", false);
  at(dialog, "2026-12-06T13:00");
  await waitFor(() =>
    expect(
      radio(dialog, copy.statuses.cancelled).getAttribute("aria-checked"),
    ).toBe("true"),
  );
  expect(radio(dialog, copy.billings.waive).getAttribute("aria-checked")).toBe(
    "true",
  );
  expect(banner(dialog).textContent).toBe(
    "21,5 Stunden vorher" + copy.notices.late,
  );
  expect(radio(dialog, copy.billings.bill).textContent).toContain("31,25");
  expect(previews).toEqual([
    { lessonId: lesson.id, kind: "family", cancelledAt: "2026-12-01T09:00" },
    { lessonId: lesson.id, kind: "family", cancelledAt: "2026-12-06T13:00" },
  ]);
});

const stored: CancellationInputs = {
  kind: "family",
  cancelledAt: "2026-12-06T13:00",
  channel: "",
  status: "cancelled",
  billing: "waive",
  reason: "emergency",
};

// Option C of #432's first decision: a stored decision gives way to the suggestion once the time is corrected; a pick
// made in this dialog holds, "Berechnen" with the "verspätet" it needs, and B4 flags it when the new notice does not
// fit.
test("a corrected time asks for the suggestion anew over the stored decision; a pick made here holds and is flagged", async () => {
  preview.current = suggesting("late", true);
  const dialog = await openB4({
    ...lesson,
    cancellation: {
      ...lesson.cancellation,
      stored,
    },
  });
  await waitFor(() => expect(previews).toHaveLength(1));
  preview.current = suggesting("in_time", false);
  at(dialog, "2026-12-01T09:00");
  await waitFor(() =>
    expect(
      radio(dialog, copy.statuses.not_held).getAttribute("aria-checked"),
    ).toBe("true"),
  );

  preview.current = suggesting("late", false);
  at(dialog, "2026-12-06T14:00");
  await waitFor(() =>
    expect(
      radio(dialog, copy.billings.waive).getAttribute("aria-checked"),
    ).toBe("true"),
  );
  fireEvent.click(radio(dialog, copy.billings.bill));
  preview.current = suggesting("in_time", false);
  at(dialog, "2026-12-01T10:00");
  await waitFor(() =>
    expect(banner(dialog).textContent).toContain(copy.conflicts.in_time),
  );
  await unlocked(dialog);
  save(dialog);
  await waitFor(() => expect(records).toHaveLength(1));
  expect(records[0]!.form).toMatchObject({
    status: "cancelled",
    billing: "bill",
  });
});

test("a new kind drops the stored “Kulanz” and a picked one: each kind starts from its own suggestion", async () => {
  preview.current = suggesting("late", true);
  const dialog = await openB4({
    ...lesson,
    cancellation: { ...lesson.cancellation, stored },
  });
  const billed = () =>
    waitFor(() =>
      expect(
        radio(dialog, copy.billings.bill).getAttribute("aria-checked"),
      ).toBe("true"),
    );
  fireEvent.click(radio(dialog, copy.kinds.no_show));
  await billed();
  fireEvent.click(radio(dialog, copy.billings.waive));
  fireEvent.click(radio(dialog, copy.kinds.family));
  await billed();
});

test("Escape closes B4 at once, also right after it opened", async () => {
  fireEvent.keyDown(await openB4(), { key: "Escape" });
  expect(screen.queryByRole("dialog", { name: copy.title })).toBeNull();
});

test("a recorded cancellation settles the lesson's open answer, and once B4 closes the rows behind it wait", async () => {
  preview.current = suggesting("late", true);
  const dialog = await openB4({
    ...lesson,
    cancellation: { ...lesson.cancellation, stored },
  });
  const behind = screen.getByTestId("behind");
  const free = () =>
    waitFor(() => expect(behind).toHaveProperty("disabled", false));
  await free();
  fireEvent.click(behind);
  expect(screen.getByText("Elif: offen")).toBeDefined();
  await unlocked(dialog);
  save(dialog);
  await waitFor(() => expect(screen.queryByText("Elif: offen")).toBeNull());
  expect(screen.getByText("Noah: offen")).toBeDefined();
  await free();
  fireEvent.click(
    within(dialog).getAllByRole("button", { name: copy.close }).at(-1)!,
  );
  expect(behind).toHaveProperty("disabled", true);
});

test("“Berechnen” is sent only with the preview's amount on screen; a failed preview says so and loads again", async () => {
  const dialog = await openB4({
    ...lesson,
    cancellation: {
      ...lesson.cancellation,
      stored: { ...stored, billing: "bill" },
    },
  });
  save(dialog);
  const retry = await within(dialog).findByText(copy.previewRetry);
  save(dialog);
  preview.current = suggesting("late", true);
  fireEvent.click(retry);
  expect(document.activeElement).toBe(banner(dialog));
  save(dialog);
  await within(dialog).findByText("21,5 Stunden vorher");
  // The second click of a double click whose first came before the amount: nobody read it.
  save(dialog);
  await unlocked(dialog);
  expect(records).toHaveLength(0);
  save(dialog);
  await waitFor(() => expect(records).toHaveLength(1));
});

// The one click "Absage < 24 h" stores no time: B4 adds the channel and says so, and makes no time up. Without that
// stored cancellation a missing time goes out as missing, which the action refuses.
test.each([
  ["stored without a time", { ...stored, cancelledAt: "" }, "stored"],
  ["of a lesson that started, not stored yet", null, undefined],
] as const)(
  "a cancellation %s opens without one and makes none up",
  async (_name, start, timeUnknown) => {
    preview.current = suggesting(null, null);
    // A time the server would say for a new cancellation: a stored one asks for none.
    if (start) opening.current = "2026-12-07T09:58";
    const dialog = await openB4({
      ...lesson,
      cancellation: { ...lesson.cancellation, stored: start },
    });
    expect(within(dialog).getByLabelText(copy.cancelledAt)).toHaveProperty(
      "value",
      "",
    );
    fireEvent.click(chip(dialog, "Telefon"));
    await waitFor(() => expect(previews).toHaveLength(start ? 1 : 0));
    await unlocked(dialog);
    save(dialog);
    await waitFor(() => expect(records).toHaveLength(1));
    expect(records[0]!.form).toMatchObject({
      cancelledAt: "",
      channel: "phone",
    });
    expect(records[0]!.form.timeUnknown).toBe(timeUnknown);
  },
);

test("“Abgesagt am” starts with what the server says as B4 opens; nothing goes out before that, and a time being entered stays", async () => {
  let reply!: (now: string) => void;
  const opens = async () => {
    opening.current = new Promise((resolve) => (reply = resolve));
    const dialog = await openB4();
    const field = within(dialog).getByLabelText<HTMLInputElement>(
      copy.cancelledAt,
    );
    fireEvent.click(radio(dialog, copy.statuses.not_held));
    save(dialog);
    expect(field.value).toBe("");
    return { dialog, field };
  };
  const first = await opens();
  await act(async () => reply("2026-12-07T09:58"));
  await waitFor(() => expect(first.field.value).toBe("2026-12-07T09:58"));
  expect(records).toEqual([]);
  cleanup();

  const second = await opens();
  second.field.focus();
  await act(async () => reply("2026-12-07T09:59"));
  await unlocked(second.dialog);
  expect(second.field.value).toBe("");
});

test("a recorded cancellation opens with its stored values over the suggestion, and a new channel keeps the reason", async () => {
  preview.current = suggesting("late", true);
  const dialog = await openB4({
    ...lesson,
    cancellation: { ...lesson.cancellation, confirmed: true, stored },
  });
  await waitFor(() => expect(previews).toHaveLength(1));
  expect(radio(dialog, copy.billings.waive).getAttribute("aria-checked")).toBe(
    "true",
  );
  expect(chip(dialog, "Notfall").getAttribute("aria-pressed")).toBe("true");
  fireEvent.click(chip(dialog, "Telefon"));
  await within(dialog).findByText("21,5 Stunden vorher");
  await unlocked(dialog);
  save(dialog);
  await waitFor(() => expect(records).toHaveLength(1));
  expect(records[0]).toMatchObject({ confirmed: true });
  expect(records[0]!.form).toEqual({ ...stored, channel: "phone" });
});

test("from “Absage speichern” until the answer no field changes and the focus stays; a refusal frees them as sent", async () => {
  let reply!: (state: RecordCancellationState) => void;
  answer.current = new Promise((resolve) => (reply = resolve));
  const dialog = await openB4({
    ...lesson,
    cancellation: { ...lesson.cancellation, stored },
  });
  fireEvent.click(chip(dialog, "Telefon"));
  // A failed preview: loaded again, it would check what it suggests.
  const retry = await within(dialog).findByText(copy.previewRetry);
  await unlocked(dialog);
  save(dialog);
  fireEvent.click(retry);
  expect(retry.isConnected).toBe(true);
  for (const name of ["E-Mail", "Schule"]) {
    fireEvent.click(chip(dialog, name));
  }
  for (const name of [
    copy.billings.bill,
    copy.statuses.not_held,
    copy.kinds.maintainer,
  ]) {
    fireEvent.click(radio(dialog, name));
  }
  expect(within(dialog).getByLabelText(copy.cancelledAt)).toHaveProperty(
    "readOnly",
    true,
  );
  // A browser takes the focus from a disabled control, which jsdom does not show.
  expect(radio(dialog, copy.billings.waive)).toHaveProperty("disabled", false);
  await act(async () =>
    reply({ status: "refused", message: copy.errors.lesson_charged! }),
  );
  save(dialog);
  await waitFor(() => expect(records).toHaveLength(2));
  expect(records[1]).toEqual(records[0]);
  expect(records[1]!.form).toEqual({ ...stored, channel: "phone" });
});

// A refusal keeps what was chosen, to correct and save again. After a recorded cancellation or an open answer the
// page was read again and the row may have left its list (#433): the outcome stays until "Schließen", and the write is
// never retried.
test.each([
  [
    "a recorded cancellation says so while its row leaves, until “Schließen”",
    { status: "recorded" },
    copy.recorded,
    false,
  ],
  [
    "a refusal keeps B4 open with its message",
    { status: "refused", message: copy.errors.lesson_charged! },
    copy.errors.lesson_charged!,
    true,
  ],
  [
    "an uncertain answer keeps its message while its row leaves, until “Schließen”",
    { status: "uncertain", message: copy.uncertain },
    copy.uncertain,
    false,
  ],
  ["a lost answer counts as uncertain", "lost", copy.uncertain, false],
  [
    "a lesson confirmed meanwhile says so while its row leaves, until “Schließen”",
    { status: "outdated", message: copy.outdated },
    copy.outdated,
    false,
  ],
] as const)("%s", async (_name, state, message, savesAgain) => {
  answer.current = state;
  preview.current = suggesting("late", true);
  const dialog = await openB4({
    ...lesson,
    cancellation: { ...lesson.cancellation, stored },
  });
  fireEvent.click(radio(dialog, copy.billings.bill));
  await within(dialog).findByText("21,5 Stunden vorher");
  await unlocked(dialog);
  chip(dialog, copy.submit).focus();
  save(dialog);
  const shown = await within(dialog).findByText(message);
  if (!savesAgain) leave();
  expect(dialog.contains(shown)).toBe(true);
  expect(dialog.contains(document.activeElement)).toBe(true);
  expect(screen.getByRole("dialog", { name: copy.title })).toBe(dialog);
  for (const name of [copy.submit, copy.cancel]) {
    expect(within(dialog).queryByRole("button", { name }) !== null).toBe(
      savesAgain,
    );
  }
  if (!savesAgain) {
    const close = within(dialog)
      .getAllByRole("button", { name: copy.close })
      .at(-1)!;
    // It stands where "Absage speichern" was: the second click of a double click does not take the outcome away.
    fireEvent.click(close);
    expect(screen.getByRole("dialog", { name: copy.title })).toBe(dialog);
    await waitFor(() => expect(close.getAttribute("aria-disabled")).toBeNull());
    fireEvent.click(close);
    await waitFor(() =>
      expect(screen.queryByRole("dialog", { name: copy.title })).toBeNull(),
    );
    return;
  }
  // Every field keeps what was chosen: a second click sends the same cancellation.
  save(dialog);
  await waitFor(() => expect(records).toHaveLength(2));
  expect(records[1]).toEqual(records[0]);
  expect(records[1]!.form).toEqual({ ...stored, billing: "bill" });
  // The same refusal is a new alert, so it is announced again.
  expect(await within(dialog).findByRole("alert")).not.toBe(shown);
  // It goes once what it is about changes.
  fireEvent.click(chip(dialog, "Telefon"));
  expect(within(dialog).queryByRole("alert")).toBeNull();
});

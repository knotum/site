import {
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
import type { EditableLesson } from "../model/edit-lesson";

const { records, previews, preview, answer } = vi.hoisted(() => ({
  /** Each "Absage speichern": the lesson it was bound to, and its form. */
  records: [] as {
    lessonId: string;
    form: Record<string, FormDataEntryValue>;
  }[],
  /** The inputs each preview was asked for. */
  previews: [] as unknown[],
  preview: {
    current: (() => ({ status: "failed" })) as (
      input: CancellationPreviewInput,
    ) => CancellationPreviewView,
  },
  answer: { current: { status: "recorded" } as RecordCancellationState },
}));

vi.mock("../server/actions", () => ({
  recordCancellation: async (
    lessonId: string,
    _previous: unknown,
    form: FormData,
  ) => {
    records.push({ lessonId, form: Object.fromEntries(form) });
    return answer.current;
  },
  previewCancellation: async (input: CancellationPreviewInput) => {
    previews.push(input);
    return preview.current(input);
  },
  editLesson: async () => ({ status: "saved" }),
  quoteLesson: async () => ({ status: "failed" }),
  resolveLessonPayer: async () => ({ status: "resolved" }),
}));

import { EditLessonPopover } from "./edit-lesson-popover";

beforeAll(() => {
  // jsdom lacks the layout API Radix's positioning calls.
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});

afterEach(() => {
  cleanup();
  records.length = 0;
  previews.length = 0;
  preview.current = () => ({ status: "failed" });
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
    started: true,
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

/** Opens the popover of the row, then B4 from it. */
async function openB4(start: EditableLesson = lesson) {
  render(<EditLessonPopover lesson={start}>Elif Yılmaz</EditLessonPopover>);
  fireEvent.click(screen.getByRole("button", { name: /Elif Yılmaz/ }));
  const popover = await screen.findByRole("dialog", { name: editCopy.title });
  fireEvent.click(within(popover).getByRole("button", { name: copy.open }));
  return screen.findByRole("dialog", { name: copy.title });
}

const radio = (dialog: HTMLElement, name: string) =>
  within(dialog).getByRole("radio", { name });
const chip = (dialog: HTMLElement, name: string) =>
  within(dialog).getByRole("button", { name });
const at = (dialog: HTMLElement, value: string) =>
  fireEvent.change(within(dialog).getByLabelText(copy.cancelledAt), {
    target: { value },
  });
const save = (dialog: HTMLElement) =>
  fireEvent.click(within(dialog).getByRole("button", { name: copy.submit }));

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
      await waitFor(() => expect(previews).toHaveLength(2));
      await waitFor(() =>
        expect(within(dialog).getByRole("status").textContent).not.toBe(""),
      );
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
    (dialog: HTMLElement) => at(dialog, "2026-12-06T13:00"),
    (dialog: HTMLElement) =>
      fireEvent.click(radio(dialog, copy.statuses.not_held)),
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
    (dialog: HTMLElement) => fireEvent.click(radio(dialog, copy.kinds.no_show)),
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
  fill(dialog);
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
  save(dialog);
  await waitFor(() => expect(records).toHaveLength(1));
  expect(records[0]).toEqual({ lessonId: lesson.id, form: sent });
  await waitFor(() =>
    expect(screen.queryByRole("dialog", { name: copy.title })).toBeNull(),
  );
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
  expect(within(dialog).getByRole("status").textContent).toBe(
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

test("a recorded cancellation opens with its stored values over the suggestion, and a new channel keeps the reason", async () => {
  preview.current = suggesting("late", true);
  const dialog = await openB4({
    ...lesson,
    cancellation: { ...lesson.cancellation, stored },
  });
  await waitFor(() => expect(previews).toHaveLength(1));
  expect(radio(dialog, copy.billings.waive).getAttribute("aria-checked")).toBe(
    "true",
  );
  expect(chip(dialog, "Notfall").getAttribute("aria-pressed")).toBe("true");
  fireEvent.click(chip(dialog, "Telefon"));
  save(dialog);
  await waitFor(() => expect(records).toHaveLength(1));
  expect(records[0]!.form).toEqual({ ...stored, channel: "phone" });
});

// A refusal keeps what was chosen, to correct and save again. After an open answer the page was read again, so B4
// offers only "Schließen": the write is never retried.
test.each([
  [
    "a refusal keeps B4 open with its message",
    { status: "refused", message: copy.errors.lesson_charged! },
    true,
  ],
  [
    "an uncertain answer keeps B4 open with its message and offers only “Schließen”",
    { status: "uncertain", message: copy.uncertain },
    false,
  ],
] as const)("%s", async (_name, state, savesAgain) => {
  answer.current = state;
  const dialog = await openB4({
    ...lesson,
    cancellation: { ...lesson.cancellation, stored },
  });
  fireEvent.click(radio(dialog, copy.billings.bill));
  chip(dialog, copy.submit).focus();
  save(dialog);
  const alert = await within(dialog).findByRole("alert");
  expect(alert.textContent).toBe(state.message);
  expect(dialog.contains(document.activeElement)).toBe(true);
  expect(screen.getByRole("dialog", { name: copy.title })).toBe(dialog);
  for (const name of [copy.submit, copy.cancel]) {
    expect(within(dialog).queryByRole("button", { name }) !== null).toBe(
      savesAgain,
    );
  }
  if (!savesAgain) return;
  // Every field keeps what was chosen: a second click sends the same cancellation.
  save(dialog);
  await waitFor(() => expect(records).toHaveLength(2));
  expect(records[1]).toEqual(records[0]);
  expect(records[1]!.form).toEqual({ ...stored, billing: "bill" });
  // The same refusal is a new alert, so it is announced again.
  expect(await within(dialog).findByRole("alert")).not.toBe(alert);
});

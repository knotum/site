import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

import { invoices } from "@/content/invoices";

import type { RecordingState } from "../model/recordings";

const { answers, sent } = vi.hoisted(() => ({
  /** The answer the next recording gets; none is an answer lost on the way. */
  answers: [] as RecordingState[],
  /** The recordings the action received, by invoice. */
  sent: [] as { invoiceId: string; recording: FormDataEntryValue | null }[],
}));

vi.mock("@/lib/reread-page", () => ({ rereadPage: async () => {} }));
vi.mock("../server/actions", () => ({
  recordInvoice: async (
    invoiceId: string,
    _previous: unknown,
    form: FormData,
  ) => {
    sent.push({ invoiceId, recording: form.get("recording") });
    const answer = answers.shift();
    if (answer === undefined) throw new Error("the connection broke");
    return answer;
  },
}));

import { InvoiceRecordings } from "./invoice-recordings";

const copy = invoices.recordings;
const ID = "00000000-0000-4000-8000-000000010011";

afterEach(() => {
  cleanup();
  sent.length = 0;
  answers.length = 0;
});

const button = (name: string) => screen.getByRole("button", { name });
/** Waits until a button answers a click again. */
const usable = (name: string) =>
  waitFor(() => expect(button(name).getAttribute("aria-disabled")).toBeNull());
/** The recording's button, then the confirmation's once it takes a click. */
const record = async (name: string) => {
  fireEvent.click(button(name));
  await usable(name);
  fireEvent.click(button(name));
};

test("a recording is sent only after its confirmation, once, and a cancelled one not at all; the answer hands the focus back", async () => {
  answers.push({ status: "done", recording: "markCancelled", differences: [] });
  render(
    <InvoiceRecordings
      invoiceId={ID}
      state="needs_check"
      recordings={["refresh", "markCancelled"]}
    />,
  );

  fireEvent.click(button(copy.actions.refresh));
  expect(screen.getByText(copy.questions.refresh)).toBeTruthy();
  fireEvent.click(button(copy.cancel));
  expect(sent).toEqual([]);

  fireEvent.click(button(copy.actions.markCancelled));
  expect(screen.getByText(copy.questions.markCancelled)).toBeTruthy();
  expect(sent).toEqual([]);
  // The question stands where the button was: the second click of a double click does not answer it unread.
  const confirm = button(copy.actions.markCancelled);
  fireEvent.click(confirm);
  expect(sent).toEqual([]);
  await usable(copy.actions.markCancelled);
  fireEvent.click(confirm);
  // While it runs the pressed button keeps the focus (a disabled one would lose it) and drops a second click.
  expect(confirm).toHaveProperty("disabled", false);
  fireEvent.click(confirm);

  expect((await screen.findByRole("status")).textContent).toBe(
    copy.done.markCancelled,
  );
  expect(sent).toEqual([{ invoiceId: ID, recording: "markCancelled" }]);
  // The confirmation is gone: the focus returns to the recording's button, not to the page.
  await waitFor(() =>
    expect(document.activeElement).toBe(button(copy.actions.markCancelled)),
  );
  // An answer lost on the way is open, in the aside, and nothing is sent again.
  await record(copy.actions.refresh);
  expect((await screen.findByRole("alert")).textContent).toBe(copy.uncertain);
  expect(sent).toHaveLength(2);
});

// The aside shows what the API answered, and a refusal only its message (A3; I3).
test.each<
  [string, RecordingState, "pending" | "unknown" | "draft", string, string[]]
>([
  [
    "a refresh with differences",
    { status: "done", recording: "refresh", differences: ["sum", "positions"] },
    "draft",
    `${copy.done.refresh} In sevDesk anders: Summe, Positionen`,
    [],
  ],
  [
    "a refresh that finds the invoice missing",
    { status: "missing" },
    "draft",
    copy.missing,
    [],
  ],
  [
    "a reconcile that lists drafts",
    {
      status: "reconciled",
      outcome: "undecided",
      candidates: [
        {
          sevdeskId: "90105",
          number: null,
          totalCents: 8000,
          createdAt: "Di., 08.12., 17:58",
        },
        {
          sevdeskId: "90106",
          number: "RE-2106",
          totalCents: null,
          createdAt: null,
        },
      ],
    },
    "unknown",
    copy.reconciled.undecided,
    ["Ohne Nummer · Di., 08.12., 17:58 · 80,00\u00a0€", "RE-2106"],
  ],
  [
    "a refusal of a pending invoice",
    {
      status: "refused",
      code: "invoice_state",
      message: copy.errors.invoice_state,
    },
    "pending",
    `${copy.errors.invoice_state} ${copy.stillPending}`,
    [],
  ],
  [
    "the same refusal of an unknown invoice",
    {
      status: "refused",
      code: "invoice_state",
      message: copy.errors.invoice_state,
    },
    "unknown",
    copy.errors.invoice_state,
    [],
  ],
])("the aside shows %s", async (_name, answer, state, text, candidates) => {
  answers.push(answer);
  const recording = state === "draft" ? "refresh" : "reconcile";
  render(
    <InvoiceRecordings invoiceId={ID} state={state} recordings={[recording]} />,
  );
  await record(copy.actions[recording]);

  const shown = await screen.findByRole(
    answer.status === "refused" || answer.status === "missing"
      ? "alert"
      : "status",
  );
  expect(shown.textContent).toContain(text);
  if (answer.status === "refused") {
    expect(shown.textContent).toBe(text);
  }
  const items = within(shown).queryAllByRole("listitem");
  expect(items.map((item) => item.textContent)).toEqual(
    candidates.map((line) => `${line}${copy.candidateOpen}`),
  );
  for (const item of items) {
    expect(
      within(item).getByRole("link", { name: copy.candidateOpen }),
    ).toHaveProperty("target", "_blank");
  }
  // The recording's button is back; nothing else was sent.
  await waitFor(() => button(copy.actions[recording]));
  expect(sent).toHaveLength(1);
  if (answer.status !== "refused") return;
  // The same refusal again is a new alert, so it is announced again.
  answers.push(answer);
  await record(copy.actions[recording]);
  await waitFor(() => expect(sent).toHaveLength(2));
  expect(await screen.findByRole("alert")).not.toBe(shown);
});

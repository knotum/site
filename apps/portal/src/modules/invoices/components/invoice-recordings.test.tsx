import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

import { invoices } from "@/content/invoices";

import type { Recording, RecordingState } from "../model/recordings";

const { answers, sent } = vi.hoisted(() => ({
  /** The answer the next recording gets; none is an answer lost on the way. */
  answers: [] as (RecordingState | Promise<RecordingState>)[],
  /** The recordings the action received, by invoice. */
  sent: [] as { invoiceId: string; recording: Recording }[],
}));

vi.mock("@/lib/reread-page", () => ({ rereadPage: async () => {} }));
vi.mock("../server/actions", () => ({
  recordInvoice: async (invoiceId: string, recording: Recording) => {
    sent.push({ invoiceId, recording });
    const answer = answers.shift();
    if (answer === undefined) throw new Error("the connection broke");
    return answer;
  },
}));

import { DetailAside } from "./detail-aside";
import { InvoiceRecordings } from "./invoice-recordings";
import { RecordingsElsewhere, RecordingsProvider } from "./recordings-provider";

const copy = invoices.recordings;
const ID = "00000000-0000-4000-8000-000000010011";
const OTHER = "00000000-0000-4000-8000-000000010012";

type Offer = Parameters<typeof InvoiceRecordings>[0]["invoice"];
const offer = (invoice: Pick<Offer, "state" | "recordings">): Offer => ({
  id: ID,
  number: "RE-2011",
  date: "08.12.2026",
  payerName: "Petra Schulz",
  totalCents: 40000,
  sevdeskTotalCents: 38000,
  ...invoice,
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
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
  let answer!: (state: RecordingState) => void;
  answers.push(new Promise((resolve) => (answer = resolve)));
  render(
    <RecordingsProvider>
      <InvoiceRecordings
        invoice={offer({
          state: "needs_check",
          recordings: ["refresh", "markCancelled", "acceptSevdeskAmount"],
        })}
      />
    </RecordingsProvider>,
  );

  // Both sums as the API sent them, never their difference.
  fireEvent.click(button(copy.actions.acceptSevdeskAmount));
  screen.getByRole("group", {
    name: "Rechnung: 400,00\u00a0€. Zuletzt in sevDesk gelesen: 380,00\u00a0€. Bruttobetrag aus sevDesk als Guthaben übernehmen?",
  });
  fireEvent.click(button(copy.cancel));
  expect(sent).toEqual([]);

  fireEvent.click(button(copy.actions.markCancelled));
  const question = screen.getByRole("group", {
    name: copy.questions.markCancelled,
  });
  // A second or a held Enter falls on "Abbrechen", the first button.
  expect(within(question).getAllByRole("button")[0]).toBe(button(copy.cancel));
  expect(document.activeElement).toBe(button(copy.cancel));
  expect(sent).toEqual([]);
  // The question stands where the button was: the second click of a double click does not answer it unread.
  const confirm = button(copy.actions.markCancelled);
  fireEvent.click(confirm);
  expect(sent).toEqual([]);
  await usable(copy.actions.markCancelled);
  fireEvent.click(confirm);
  // It says that it runs. The pressed button keeps the focus (a disabled one would lose it) and drops a second click.
  expect(screen.getByRole("status").textContent).toBe(
    copy.running.markCancelled,
  );
  expect(question.getAttribute("aria-busy")).toBe("true");
  expect(confirm).toHaveProperty("disabled", false);
  fireEvent.click(confirm);
  // The answer is there, React has not drawn it yet: the old button still sends nothing.
  await act(async () => {
    answer({
      status: "done",
      recording: "markCancelled",
      differences: [],
      consequence: "lessonsOpen",
    });
    for (let i = 0; i < 9; i++) await Promise.resolve();
    confirm.click();
  });

  await screen.findByText("Storno eingetragen. Die Termine sind wieder offen.");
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
    "a reconcile that failed",
    {
      status: "reconciled",
      outcome: "failed",
      candidates: [],
      consequence: "lessonsOpen",
    },
    "unknown",
    `${copy.reconciled.failed} Die Termine sind wieder offen.`,
    [],
  ],
  [
    "a reconcile that came too early",
    {
      status: "refused",
      code: "invoice_reconcile_too_early",
      message: copy.errors.invoice_reconcile_too_early,
    },
    "pending",
    copy.errors.invoice_reconcile_too_early,
    [],
  ],
  [
    "a refused state",
    {
      status: "refused",
      code: "invoice_state",
      message: copy.errors.invoice_state,
    },
    "unknown",
    `${copy.errors.invoice_state} ${copy.reread}`,
    [],
  ],
])("the aside shows %s", async (_name, answer, state, text, candidates) => {
  answers.push(answer);
  const recording = state === "draft" ? "refresh" : "reconcile";
  render(
    <RecordingsProvider>
      <InvoiceRecordings invoice={offer({ state, recordings: [recording] })} />
    </RecordingsProvider>,
  );
  await record(copy.actions[recording]);

  await waitFor(() => expect(screen.queryByRole("group")).toBeNull());
  const shown = screen.getByRole(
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
  expect(sent).toHaveLength(1);
  if (answer.status !== "refused") return;
  // The same refusal again is a new alert, so it is announced again.
  answers.push(answer);
  await record(copy.actions[recording]);
  await waitFor(() => expect(sent).toHaveLength(2));
  expect(await screen.findByRole("alert")).not.toBe(shown);
});

// The page is read again with the answer, or another invoice is opened first: the answer stays, by its invoice's name.
test.each<[string, "lost" | "other" | "closed"]>([
  ["the invoice cannot be read again", "lost"],
  ["another invoice is open by then", "other"],
  ["the aside is closed by then", "closed"],
])("a recording's answer stays on screen when %s", async (_name, then) => {
  vi.stubGlobal("matchMedia", () => ({ matches: true }));
  let answer!: (state: RecordingState) => void;
  answers.push(new Promise((resolve) => (answer = resolve)));
  const page = (open: string | null, readable: boolean) => (
    <RecordingsProvider>
      <RecordingsElsewhere />
      {open === null ? null : (
        <DetailAside
          key={open}
          invoiceId={open}
          label={invoices.detail.label}
          closeLabel={invoices.detail.close}
          closeHref="/admin/rechnungen"
        >
          {readable ? (
            <InvoiceRecordings
              invoice={{
                ...offer({ state: "open", recordings: ["refresh"] }),
                id: open,
              }}
            />
          ) : null}
        </DetailAside>
      )}
    </RecordingsProvider>
  );
  const { rerender } = render(page(ID, true));
  await record(copy.actions.refresh);
  rerender(
    page({ lost: ID, other: OTHER, closed: null }[then], then !== "lost"),
  );
  expect(screen.getByRole("status").textContent).toBe(
    `RE-2011 · Petra Schulz: ${copy.running.refresh}`,
  );

  answer({ status: "uncertain", message: copy.uncertain });
  const alert = await screen.findByRole("alert");
  expect(alert.textContent).toBe(`RE-2011 · Petra Schulz: ${copy.uncertain}`);
  const aside = screen.queryByRole("complementary");
  expect(aside?.contains(alert) ?? false).toBe(then === "lost");
  if (then === "lost") {
    expect(document.activeElement).toBe(alert.parentElement);
    return;
  }
  // Its own aside shows it with the recordings; read there, it goes when that closes.
  rerender(page(ID, true));
  expect(screen.getByRole("alert").textContent).toBe(copy.uncertain);
  rerender(page(null, true));
  expect(screen.queryByRole("alert")).toBeNull();
});

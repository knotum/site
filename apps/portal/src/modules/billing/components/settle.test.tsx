import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

import { billing } from "@/content/billing";

import type { SettleView } from "../model/settle";

const copy = billing.settle;

const { sent, answer } = vi.hoisted(() => ({
  /** Every settle the browser sent: its arguments. */
  sent: [] as unknown[][],
  /** The next answer; a promise holds it open, as a slow API would. */
  answer: { current: undefined as unknown },
}));

vi.mock("../server/actions", () => ({
  settlePrepaid: async (...args: unknown[]) => {
    sent.push(args);
    return (await answer.current) as SettleView;
  },
}));

import { SettleButton, SettleProvider } from "./settle";

afterEach(() => {
  cleanup();
  sent.length = 0;
});

const ACCOUNT = "00000000-0000-4000-8000-000000000801";
const heading = (
  <h2 id="ready" tabIndex={-1}>
    Bereit
  </h2>
);

/**
 * Renders the button of one block under "Bereit", inside the provider as the region holds it, and opens the
 * dialog; `leave()` takes the block away, as reading the page again does once the settle charged its lessons.
 */
async function openDialog() {
  const page = (block: boolean) => (
    <SettleProvider fallbackFocusId="ready">
      {heading}
      {block ? (
        <SettleButton
          offer={{ accountId: ACCOUNT, payerName: "Petra Schulz" }}
        />
      ) : null}
    </SettleProvider>
  );
  const { rerender } = render(page(true));
  fireEvent.click(screen.getByRole("button", { name: copy.button }));
  const submit = screen.getByRole("button", { name: copy.submit });
  // The second click of that double click may land here: it settles nothing nobody read.
  fireEvent.click(submit);
  await waitFor(() => expect(submit.getAttribute("aria-disabled")).toBeNull());
  expect(sent).toEqual([]);
  return {
    dialog: screen.getByRole("dialog", { name: copy.title }),
    submit,
    leave: () => rerender(page(false)),
  };
}

test("the confirmation names the payer and starts on “Abbrechen”; a double click settles the offered account once, a refusal stays", async () => {
  let reply!: (view: SettleView) => void;
  answer.current = new Promise((resolve) => (reply = resolve));
  const { dialog, submit } = await openDialog();
  expect(dialog.textContent).toContain(copy.confirm("Petra Schulz"));
  expect(screen.getByText(copy.warning)).toBeDefined();
  expect(document.activeElement).toBe(
    screen.getByRole("button", { name: copy.cancel }),
  );

  fireEvent.click(submit);
  fireEvent.click(submit);
  expect(screen.getByRole("status").textContent).toContain(copy.settling);
  await act(async () =>
    reply({
      status: "refused",
      message: copy.errors.prepaid_account_not_found!,
    }),
  );
  expect(sent).toEqual([[ACCOUNT]]);
  expect(dialog.isConnected).toBe(true);
  expect(screen.getByRole("alert").textContent).toContain(
    copy.errors.prepaid_account_not_found!,
  );
});

// After the answer the outcome stays in the dialog while the block leaves, as the page is read again: a confirmed
// settle and one that charged nothing (an account closed meanwhile, whose lessons turn into an invoice block) offer
// only "Schließen", which puts focus on "Bereit" once the block left.
test.each([
  ["confirmed", { status: "done" }, "status", copy.done],
  [
    "charging nothing",
    { status: "nothing", message: copy.nothing },
    "alert",
    copy.nothing,
  ],
] as const)("a settle %s", async (_name, view, role, text) => {
  let reply!: (view: SettleView) => void;
  answer.current = new Promise((resolve) => (reply = resolve));
  const { submit, leave } = await openDialog();
  fireEvent.click(submit);
  // The answer is there, React has not drawn it yet: the old button settles no second time.
  await act(async () => {
    reply(view);
    for (let i = 0; i < 9; i++) await Promise.resolve();
    submit.click();
  });
  expect(sent).toHaveLength(1);
  leave();
  const dialog = screen.getByRole("dialog", { name: copy.title });
  expect((await screen.findByRole(role)).textContent).toContain(text);
  expect(screen.queryByRole("button", { name: copy.submit })).toBeNull();
  expect(screen.queryByText(copy.confirm("Petra Schulz"))).toBeNull();
  // "Schließen" stands where the button was: a second click just after the outcome does not take it away.
  const close = screen.getByRole("button", { name: copy.close });
  fireEvent.click(close);
  expect(close.getAttribute("aria-disabled")).toBe("true");
  await waitFor(() => expect(close.getAttribute("aria-disabled")).toBeNull());
  fireEvent.click(close);
  await waitFor(() => expect(dialog.isConnected).toBe(false));
  expect(document.activeElement).toBe(
    screen.getByRole("heading", { name: "Bereit" }),
  );
});

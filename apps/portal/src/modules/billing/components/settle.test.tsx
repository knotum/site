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

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
}));
vi.mock("../server/actions", () => ({
  settlePrepaid: async (...args: unknown[]) => {
    sent.push(args);
    return (await answer.current) as SettleView;
  },
}));

import { SettleButton } from "./settle";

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

/** Renders the button under "Bereit" and opens its dialog; `leave()` takes the block away, as a reread does. */
function openDialog() {
  const { rerender } = render(
    <>
      {heading}
      <SettleButton
        offer={{ accountId: ACCOUNT, payerName: "Petra Schulz" }}
        fallbackFocusId="ready"
      />
    </>,
  );
  fireEvent.click(screen.getByRole("button", { name: copy.button }));
  return {
    dialog: screen.getByRole("dialog", { name: copy.title }),
    submit: screen.getByRole("button", { name: copy.submit }),
    leave: () => rerender(heading),
  };
}

test("the confirmation names the payer and starts on “Abbrechen”; a double click settles the offered account once, a refusal stays", async () => {
  let reply!: (view: SettleView) => void;
  answer.current = new Promise((resolve) => (reply = resolve));
  const { dialog, submit } = openDialog();
  expect(dialog.textContent).toContain(copy.confirm("Petra Schulz"));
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

// After the answer: a confirmed settle closes the dialog, an open one stays with its message; once the block left,
// focus is on "Bereit".
test.each([
  ["confirmed", { status: "done" }, undefined],
  ["answered open", { status: "open", message: copy.open }, copy.open],
] as const)("a settle %s", async (_name, view, message) => {
  answer.current = view;
  const { submit, leave } = openDialog();
  fireEvent.click(submit);
  await waitFor(() => expect(sent).toHaveLength(1));
  if (message === undefined) {
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  } else {
    expect((await screen.findByRole("alert")).textContent).toContain(message);
  }
  leave();
  expect(document.activeElement).toBe(
    screen.getByRole("heading", { name: "Bereit" }),
  );
});

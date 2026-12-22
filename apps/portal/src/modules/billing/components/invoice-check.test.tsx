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

import { billing } from "@/content/billing";

import type {
  CheckView,
  CreateView,
  PlannedInvoice,
  ResolveView,
} from "../model/check";

const copy = billing.check;

const { previews, creates, resolves, answer, pending, rereadPage } = vi.hoisted(
  () => ({
    /** The lessons each preview was asked for. */
    previews: [] as unknown[],
    /** The check ids each create was sent with. */
    creates: [] as unknown[],
    resolves: [] as unknown[],
    answer: {
      preview: [] as CheckView[],
      /** `lost`: the action's answer never arrives, as when a proxy cuts a slow create. */
      create: { status: "open" } as CreateView | "lost",
      resolve: { status: "resolved" } as ResolveView,
    },
    /** Set to hold the create's answer open, as a slow API would. */
    pending: { current: undefined as Promise<void> | undefined },
    rereadPage: vi.fn(async () => {}),
  }),
);

vi.mock("@/lib/reread-page", () => ({ rereadPage }));

vi.mock("../server/actions", () => ({
  previewInvoice: async (lessonIds: unknown) => {
    previews.push(lessonIds);
    // The previews in order; the last one answers every further one.
    return answer.preview.length > 1
      ? answer.preview.shift()!
      : answer.preview[0]!;
  },
  createInvoice: async (checkId: unknown) => {
    creates.push(checkId);
    await pending.current;
    if (answer.create === "lost") throw new TypeError("Failed to fetch");
    return answer.create;
  },
  resolveCheckPayers: async (checkId: unknown) => {
    resolves.push(checkId);
    return answer.resolve;
  },
}));

import { CreateInvoiceButton, InvoiceCheckProvider } from "./invoice-check";

beforeAll(() => {
  // jsdom lacks the layout APIs Radix calls.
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
  previews.length = 0;
  creates.length = 0;
  resolves.length = 0;
  answer.preview = [];
  answer.create = { status: "open" };
  answer.resolve = { status: "resolved" };
  pending.current = undefined;
  rereadPage.mockClear();
});

const position = (lessonId: string, amountCents: number) => ({
  lessonId,
  partName: "Nachhilfe Mathe",
  description: "01.12.2026, 14:00 Uhr",
  minutes: 60,
  rateCentsPerHour: 4000,
  amountCents,
});
/** Its positions come to 100,00 €, the API's total is 105,00 € on purpose: the check adds nothing up. */
const INVOICE: PlannedInvoice = {
  header: "Rechnung Nr. [%RECHNUNGSNUMMER%]",
  invoiceDate: "Di., 08.12.",
  deliveryFrom: "Di., 01.12.",
  deliveryUntil: "Mi., 02.12.",
  headText: "Hallo Katrin Becker,",
  footText: "Bitte überweisen.",
  taxText: "Gemäß § 19 UStG keine Umsatzsteuer.",
  timeToPayDays: 14,
  positions: [position("l1", 4000), position("l2", 6000)],
  totalCents: 10500,
};
const READY: CheckView = {
  status: "ready",
  checkId: "check-1",
  payerName: "Katrin Becker",
  invoice: INVOICE,
  warnings: [],
};
const CREATE = `Entwurf erstellen · 105,00\u00a0€`;

/** Opens the check of the family's block and waits for its preview, whose buttons do not send yet. */
async function openUnread(...views: CheckView[]) {
  answer.preview = views.length > 0 ? views : [READY];
  render(
    <InvoiceCheckProvider fallbackFocusId="ready">
      <CreateInvoiceButton
        target={{ lessonIds: ["l1", "l2"], totalCents: 10500 }}
      />
    </InvoiceCheckProvider>,
  );
  fireEvent.click(
    screen.getByRole("button", { name: `Rechnung erstellen · 105,00\u00a0€` }),
  );
  const dialog = await screen.findByRole("dialog", { name: copy.title });
  await waitFor(() => expect(previews).toHaveLength(1));
  await waitFor(() =>
    expect(within(dialog).queryByText(copy.loading)).toBeNull(),
  );
  return dialog;
}

const createButton = (dialog: HTMLElement) =>
  within(dialog).queryByRole("button", { name: CREATE });

const sends = (button: HTMLElement | null) =>
  waitFor(() => expect(button?.ariaDisabled ?? null).toBeNull());

/** The check once it takes an answer. */
async function openCheck(...views: CheckView[]) {
  const dialog = await openUnread(...views);
  await sends(createButton(dialog));
  return dialog;
}

test("the check shows the API's planned invoice and total, never its positions added up", async () => {
  const dialog = await openCheck();
  expect(previews).toEqual([["l1", "l2"]]);
  const table = within(dialog).getByRole("table", { name: copy.positions });
  expect(
    within(table)
      .getAllByRole("cell")
      .filter((cell) => cell.textContent?.endsWith("€"))
      .map((cell) => cell.textContent),
  ).toEqual(["40,00\u00a0€", "60,00\u00a0€"]);
  expect(dialog.textContent).toContain("105,00\u00a0€");
  expect(dialog.textContent).not.toContain("100,00\u00a0€");
  expect(createButton(dialog)).not.toBeNull();
});

test("a blocked preview names its blockers and offers no create", async () => {
  const dialog = await openCheck({
    status: "blocked",
    checkId: "check-1",
    payerName: "Katrin Becker",
    blockers: ["no_sevdesk_contact", "subject_without_part"],
    warnings: [],
  });
  expect(
    within(within(dialog).getByRole("list", { name: copy.blockers }))
      .getAllByRole("listitem")
      .map((item) => item.textContent),
  ).toEqual([
    billing.blockers.no_sevdesk_contact,
    billing.blockers.subject_without_part,
  ]);
  expect(within(dialog).queryByRole("button", { name: /Entwurf/ })).toBeNull();
});

const DETAIL = "/admin/rechnungen?rechnung=inv-1";

// Each outcome in its own words, one create each and no second create offered; only `created` says a draft exists,
// and the dry run shows the planned draft as one. The server reads the page again on an answer; on a lost answer
// the browser does.
test.each([
  {
    name: "created",
    outcome: { status: "created", invoiceId: "inv-1", drift: false },
    text: copy.created,
    link: DETAIL,
  },
  {
    name: "unknown",
    outcome: { status: "unknown", invoiceId: "inv-1" },
    text: copy.unknown,
    link: DETAIL,
    open: true,
  },
  { name: "failed", outcome: { status: "failed" }, text: copy.failed },
  {
    name: "dryRun",
    outcome: { status: "dryRun", invoice: INVOICE },
    text: copy.dryRun,
  },
  {
    name: "refused",
    outcome: { status: "refused", message: copy.errors.mixed_payers! },
    text: copy.errors.mixed_payers!,
  },
  {
    name: "open",
    outcome: { status: "open" },
    text: copy.open,
    link: "/admin/rechnungen",
    open: true,
  },
  {
    name: "nothing, its answer lost,",
    outcome: "lost",
    text: copy.open,
    link: "/admin/rechnungen",
    open: true,
    readsAgain: true,
  },
] as {
  name: string;
  outcome: CreateView | "lost";
  text: string;
  link?: string;
  open?: boolean;
  readsAgain?: boolean;
}[])(
  "a create answered $name says so and offers no second create",
  async ({ outcome, text, link, open = false, readsAgain = false }) => {
    answer.create = outcome;
    const dialog = await openCheck();
    fireEvent.click(createButton(dialog)!);
    await waitFor(() => expect(dialog.textContent).toContain(text));
    expect(creates).toEqual(["check-1"]);
    expect(createButton(dialog)).toBeNull();
    if (outcome === "lost" || outcome.status !== "created") {
      expect(dialog.textContent).not.toContain(copy.created);
    }
    const toInvoices = within(dialog).queryByRole("link", {
      name: copy.toInvoices,
    });
    expect(toInvoices?.getAttribute("href")).toBe(link);
    // An open outcome carries its own mark, a failure none.
    expect(within(dialog).queryByText(copy.openMark) !== null).toBe(open);
    expect(rereadPage).toHaveBeenCalledTimes(readsAgain ? 1 : 0);
  },
);

test("an outdated preview reloads the check and sends no create", async () => {
  answer.create = { status: "outdated" };
  const dialog = await openCheck(READY, { ...READY, checkId: "check-2" });
  fireEvent.click(createButton(dialog)!);
  await waitFor(() => expect(previews).toHaveLength(2));
  await waitFor(() => expect(createButton(dialog)).not.toBeNull());
  expect(dialog.textContent).toContain(copy.outdated);
  expect(creates).toEqual(["check-1"]);
  // The reloaded check takes its own create: the first one's lock is off.
  answer.create = { status: "failed" };
  await sends(createButton(dialog));
  fireEvent.click(createButton(dialog)!);
  await within(dialog).findByText(copy.failed);
  expect(creates).toEqual(["check-1", "check-2"]);
});

test("the second click of a double click on “Rechnung erstellen” creates nothing", async () => {
  const dialog = await openUnread();
  fireEvent.click(createButton(dialog)!);
  await sends(createButton(dialog));
  expect(creates).toEqual([]);
});

test("a double click sends one create; the button says it is busy until the answer", async () => {
  let release = () => {};
  pending.current = new Promise((resolve) => (release = resolve));
  answer.create = { status: "failed" };
  const dialog = await openCheck();
  const button = createButton(dialog)!;
  fireEvent.click(button);
  fireEvent.click(button);
  await waitFor(() =>
    expect(button.getAttribute("aria-disabled")).toBe("true"),
  );
  // The answer is there, React has not drawn it yet: the old button still sends nothing.
  await act(async () => {
    release();
    for (let i = 0; i < 9; i++) await Promise.resolve();
    button.click();
  });
  await within(dialog).findByRole("alert");
  expect(creates).toEqual(["check-1"]);
  // A slower second click lands on "Schließen" or beside the smaller dialog: the outcome stays until it was seen.
  const close = within(dialog).getByText(copy.close);
  fireEvent.click(close);
  fireEvent.keyDown(dialog, { key: "Escape" });
  expect(screen.getByRole("dialog", { name: copy.title })).toBe(dialog);
  await waitFor(() => expect(close.getAttribute("aria-disabled")).toBeNull());
  fireEvent.click(close);
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
});

test.each<[string, ResolveView, string]>([
  ["resolves it", { status: "resolved" }, ""],
  [
    "whose check is gone says that nothing was sent",
    { status: "stale" },
    copy.resolveStale,
  ],
])(
  "“Neu ermitteln” on a changed payer %s and reloads the check",
  async (_name, resolved, note) => {
    answer.resolve = resolved;
    const dialog = await openCheck(
      { ...READY, warnings: ["payer_changed"] },
      { ...READY, checkId: "check-2" },
    );
    expect(dialog.textContent).toContain(billing.warnings.payer_changed);
    fireEvent.click(
      within(dialog).getByRole("button", { name: copy.resolvePayer }),
    );
    await waitFor(() => expect(previews).toHaveLength(2));
    await waitFor(() =>
      expect(dialog.textContent).not.toContain(billing.warnings.payer_changed),
    );
    expect(within(dialog).getByRole("status").textContent).toBe(note);
    expect(resolves).toEqual(["check-1"]);
    expect(creates).toEqual([]);
  },
);

import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeAll, expect, test, vi } from "vitest";

import { billing } from "@/content/billing";
import { holdWrites } from "@/lib/list-change";

import type { CheckView } from "../model/check";
import type { RunCreateView } from "../model/create-all";

const copy = billing.createAll;

const { previews, creates, answer, pending, routerRefresh, rereadPage } =
  vi.hoisted(() => ({
    /** The lessons each preview was asked for. */
    previews: [] as string[][],
    /** The check ids each create was sent with. */
    creates: [] as unknown[],
    answer: {
      /** Per block's first lesson, the previews in order; the last answers every further one. */
      preview: {} as Record<string, CheckView[]>,
      /** Per check id; `lost`: the action's answer never arrives. */
      create: {} as Record<string, RunCreateView | "lost">,
    },
    /** Set to hold every create's answer open, as a slow API would. */
    pending: { current: undefined as Promise<void> | undefined },
    routerRefresh: vi.fn(),
    rereadPage: vi.fn(async () => {}),
  }));

vi.mock("next/navigation", async (original) => ({
  ...(await original<typeof import("next/navigation")>()),
  useRouter: () => ({ refresh: routerRefresh }),
}));
vi.mock("@/lib/reread-page", () => ({ rereadPage }));

vi.mock("../server/actions", () => ({
  resolveCheckPayers: async () => ({ status: "resolved" }),
  listReadyBlocks: async () => ({
    status: "listed",
    blocks: ["a", "b", "c", "d"].map((key) => ({
      key,
      title: `Familie ${key.toUpperCase()}`,
      lessonIds: [key],
    })),
  }),
  previewInvoice: async (lessonIds: string[]) => {
    previews.push(lessonIds);
    const views = answer.preview[lessonIds[0]!]!;
    return views.length > 1 ? views.shift()! : views[0]!;
  },
  createInvoice: async () => ({ status: "open" }),
  createReadyInvoice: async (checkId: string) => {
    creates.push(checkId);
    await pending.current;
    const outcome = answer.create[checkId] ?? {
      status: "created",
      invoiceId: `inv-${checkId}`,
      drift: false,
    };
    if (outcome === "lost") throw new TypeError("Failed to fetch");
    return outcome;
  },
}));

import { CreateAllButton, CreateAllProvider } from "./create-all";

beforeAll(() => {
  // jsdom lacks the layout APIs Radix calls.
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});

afterEach(() => {
  cleanup();
  // A dialog that closes holds writes back for a moment; the next test starts after it.
  vi.useFakeTimers();
  holdWrites();
  vi.runAllTimers();
  vi.useRealTimers();
  previews.length = 0;
  creates.length = 0;
  answer.create = {};
  pending.current = undefined;
  routerRefresh.mockClear();
});

const ready = (checkId: string): CheckView => ({
  status: "ready",
  checkId,
  payerName: `Zahler ${checkId}`,
  warnings: [],
  invoice: {
    header: "Rechnung",
    invoiceDate: "Di., 08.12.",
    deliveryFrom: "Di., 01.12.",
    deliveryUntil: null,
    headText: "",
    footText: "",
    taxText: "",
    timeToPayDays: 14,
    positions: [],
    totalCents: 4000,
  },
});

/**
 * Opens the run over four ready blocks: a and d preview ready, b's preview turns up a blocker meanwhile, c's
 * preview fails; `changes` replaces previews. Waits until every preview is shown.
 */
async function openRun(changes: Record<string, CheckView[]> = {}) {
  answer.preview = {
    a: [ready("check-a")],
    b: [
      {
        status: "blocked",
        checkId: "check-b",
        payerName: null,
        blockers: ["subject_without_part"],
        warnings: [],
      },
    ],
    c: [{ status: "failed", message: "Vorschau kaputt", retry: true }],
    d: [ready("check-d")],
    ...changes,
  };
  const view = render(
    <CreateAllProvider fallbackFocusId="ready">
      <CreateAllButton />
    </CreateAllProvider>,
  );
  fireEvent.click(screen.getByRole("button", { name: copy.button }));
  const dialog = await screen.findByRole("dialog", { name: copy.titles.check });
  const confirm = await within(dialog).findByRole("button", {
    name: copy.confirm,
  });
  // The second click of a double click on "Alle erstellen" may find it under the pointer: nobody read it yet.
  fireEvent.click(confirm);
  await waitFor(() => expect(confirm.getAttribute("aria-disabled")).toBeNull());
  expect(creates).toEqual([]);
  return { dialog, confirm, unmount: view.unmount };
}

const block = (dialog: HTMLElement, title: string) =>
  within(dialog).getByRole("region", { name: title });

test("each ready block is created once, in order; a block whose preview turns up a blocker or fails is skipped and named", async () => {
  const { dialog, confirm } = await openRun();
  expect(previews).toEqual([["a"], ["b"], ["c"], ["d"]]);
  // The payer the API invoices, which may differ from the listing's name.
  expect(block(dialog, "Familie A").textContent).toContain(
    billing.check.payer.replace("{payer}", "Zahler check-a"),
  );
  fireEvent.click(confirm);

  const result = await within(dialog).findByText(copy.ended.settled);
  expect(creates).toEqual(["check-a", "check-d"]);
  for (const title of ["Familie A", "Familie D"]) {
    expect(block(dialog, title).textContent).toContain(billing.check.created);
  }
  expect(block(dialog, "Familie B").textContent).toContain(copy.skipped);
  expect(block(dialog, "Familie B").textContent).toContain(
    billing.blockers.subject_without_part,
  );
  expect(block(dialog, "Familie C").textContent).toBe(
    `Familie C${copy.skipped}: Vorschau kaputt`,
  );
  // The page is read again once the run is over, and focus moves to its result.
  expect(routerRefresh).toHaveBeenCalledTimes(1);
  await waitFor(() =>
    expect(result.closest("[tabindex='-1']")).toBe(document.activeElement),
  );
});

test("a double click starts one run; while it creates, the progress is announced and the dialog stays", async () => {
  let release = () => {};
  pending.current = new Promise((resolve) => (release = resolve));
  const { dialog, confirm } = await openRun();
  fireEvent.click(confirm);
  fireEvent.click(confirm);
  await waitFor(() =>
    expect(confirm.getAttribute("aria-disabled")).toBe("true"),
  );
  expect(within(dialog).getByRole("status").textContent).toBe(
    copy.creating(1, 2),
  );
  const titled = (title: string) =>
    expect(screen.getByRole("dialog", { name: title })).toBe(dialog);
  titled(copy.titles.running);
  fireEvent.click(confirm);
  // Closing the tab now would hide which drafts exist, so the browser asks first; after the run it does not.
  const leaveAsks = () =>
    !window.dispatchEvent(new Event("beforeunload", { cancelable: true }));
  expect(leaveAsks()).toBe(true);
  for (const close of within(dialog).getAllByRole("button", {
    name: billing.check.close,
  })) {
    fireEvent.click(close);
  }
  expect(screen.queryByRole("dialog")).not.toBeNull();
  release();
  await within(dialog).findByText(copy.ended.settled);
  titled(copy.titles.created);
  expect(leaveAsks()).toBe(false);
  // "Schließen" stands where the button was: a second click just after the result does not take it away.
  fireEvent.click(within(dialog).getByText(billing.check.close));
  expect(screen.queryByRole("dialog")).not.toBeNull();
  expect(creates).toEqual(["check-a", "check-d"]);
});

test("an outdated preview reloads that block's check and creates nothing more for it; a block no longer ready says why it is skipped", async () => {
  answer.create = {
    "check-a": { status: "outdated" },
    "check-d": { status: "notReady" },
  };
  const { dialog, confirm } = await openRun();
  answer.preview.a = [ready("check-a2")];
  fireEvent.click(confirm);
  await within(dialog).findByText(copy.ended.settled);
  expect(screen.getByRole("dialog", { name: copy.titles.none })).toBe(dialog);
  expect(previews.filter(([id]) => id === "a")).toHaveLength(2);
  expect(creates).toEqual(["check-a", "check-d"]);
  expect(block(dialog, "Familie A").textContent).toContain(copy.outdated);
  expect(block(dialog, "Familie D").textContent).toContain(copy.notReady);
});

// A lost answer leaves it open whether sevDesk holds a draft: it stops the run (Decide, L8), and the browser reads
// the page again for it. The stop rule's other rows are the model's (`create-all.test.ts`).
test("a create whose answer is lost stops the run, and later blocks are not created", async () => {
  answer.create = { "check-a": "lost" };
  const { dialog, confirm } = await openRun();
  fireEvent.click(confirm);
  await within(dialog).findByText(copy.ended.stopped);
  expect(screen.getByRole("dialog", { name: copy.titles.stopped })).toBe(
    dialog,
  );
  expect(creates).toEqual(["check-a"]);
  expect(block(dialog, "Familie D").textContent).toContain(copy.notRun);
  expect(rereadPage).toHaveBeenCalledTimes(1);
});

test("an open outcome on the last block names the open draft in the title; with a block left out the run counts as stopped", async () => {
  answer.create = { "check-d": "lost" };
  const full = await openRun({ b: [ready("check-b")], c: [ready("check-c")] });
  fireEvent.click(full.confirm);
  await within(full.dialog).findByText(copy.ended.open);
  expect(screen.getByRole("dialog", { name: copy.titles.open })).toBe(
    full.dialog,
  );
  full.unmount();
  creates.length = 0;

  const partial = await openRun();
  fireEvent.click(partial.confirm);
  await within(partial.dialog).findByText(copy.ended.open);
  expect(screen.getByRole("dialog", { name: copy.titles.stopped })).toBe(
    partial.dialog,
  );
});

test("leaving the page mid-run sends no further create", async () => {
  let release = () => {};
  pending.current = new Promise((resolve) => (release = resolve));
  const { confirm, unmount } = await openRun();
  fireEvent.click(confirm);
  await waitFor(() => expect(creates).toEqual(["check-a"]));
  unmount();
  release();
  await new Promise((resolve) => setTimeout(resolve, 0));
  expect(creates).toEqual(["check-a"]);
});

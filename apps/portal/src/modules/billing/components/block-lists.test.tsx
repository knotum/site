import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, beforeAll, expect, test } from "vitest";

import type { BlockPage, PayerBlock } from "../model/blocks";
import { DeferredBlocks, ReadyBlocks } from "./block-lists";
import { ReadyAside, SummaryLine } from "./summary";

beforeAll(() => {
  // jsdom lacks the layout API Radix's positioning calls.
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});

afterEach(cleanup);

const row = (id: string, studentName: string, amountCents: number) => ({
  id,
  day: "Di., 01.12.",
  time: "14:00–15:00",
  studentName,
  subject: "Mathe",
  minutes: 60,
  plannedMinutes: null,
  cancellation: null,
  amountCents,
  edit: {
    id,
    studentId: "00000000-0000-4000-8000-000000000202",
    studentName,
    planned: "Di., 01.12. 14:00–15:00",
    date: "2026-12-01",
    time: "14:00",
    minutes: 60,
    rate: "",
    note: "",
    amountCents,
    charged: false,
    cancellation: {
      subject: "Mathe",
      day: "Di., 01.12.",
      time: "14:00–15:00",
      shown: {
        status: "held" as const,
        calendarState: "in_calendar" as const,
        startsAt: "2026-12-01T13:00:00+00:00",
        minutes: 60,
      },
      confirmed: true,
      stored: null,
    },
  },
});

/** The fixture's family: its rows come to 100,00 €, the API's sum is 105,00 € on purpose. */
const family: PayerBlock = {
  payerId: "00000000-0000-4000-8000-000000000602",
  payerName: "Katrin Becker",
  route: "invoice",
  state: "ready",
  students: ["Jonas Becker", "Lea Becker"],
  lessonIds: ["l1", "l2"],
  lessonCount: 2,
  totalCents: 10500,
  deferredUntil: null,
  untilNextLesson: null,
  prepaidAccountId: null,
  blockers: [],
  warnings: [],
  rows: [row("l1", "Jonas Becker", 4000), row("l2", "Lea Becker", 6000)],
};

const pageOf = (...blocks: PayerBlock[]): BlockPage => ({
  total: blocks.length,
  page: 1,
  blocks,
});
const href = (page: number) => `/admin/abrechnen?bereit=${page}`;
const ready = (ready: BlockPage, blocked = pageOf()) =>
  render(
    <ReadyBlocks
      ready={ready}
      blocked={blocked}
      readyHref={href}
      blockedHref={href}
    />,
  );

test("every amount, sum and count shown is the API's, never the rows or blocks added up", () => {
  ready(pageOf(family));
  render(
    <DeferredBlocks
      deferred={pageOf({
        ...family,
        payerName: "Thomas Wagner",
        lessonIds: ["l3"],
        state: "deferred",
        lessonCount: 2,
        totalCents: 8000,
        deferredUntil: "Fr., 11.12.",
        rows: [],
      })}
      href={href}
    />,
  );
  const summary = { readyCount: 2, readyTotalCents: 16500, deferredCount: 1 };
  render(<SummaryLine summary={summary} />);
  render(<ReadyAside summary={summary} />);

  const becker = screen.getByRole("region", { name: "Katrin Becker" });
  expect(within(becker).getByText("105,00 €", { exact: false })).toBeTruthy();
  expect(within(becker).queryByText("100,00 €", { exact: false })).toBeNull();
  expect(
    within(becker)
      .getAllByRole("cell")
      .filter((cell) => cell.textContent?.endsWith("€"))
      .map((cell) => cell.textContent),
  ).toEqual(["40,00\u00a0€", "60,00\u00a0€"]);
  expect(
    screen.getByRole("region", { name: "Thomas Wagner" }).textContent,
  ).toContain("2 Termine · Summe 80,00\u00a0€");
  expect(screen.getByText("2 bereit").parentElement?.textContent).toBe(
    "2 bereit · 165,00\u00a0€ · 1 zurückgestellt",
  );
  expect(
    screen.getByRole("region", { name: "Bereit zum Abrechnen" }).textContent,
  ).toBe("Bereit165,00\u00a0€2 Rechnungen");
});

// A code the API sends on a block shows its label, one without a label the generic mark (docs/specs/admin-app.md,
// Error codes); that every code has a label is the typecheck's. A deferred block shows what will block it, also an
// ambiguous payer of lessons that stored one.
test.each([
  ["blocked", "route", "manual", "BuT"],
  ["blocked", "blocker", "no_sevdesk_contact", "Kein sevDesk-Kontakt"],
  ["blocked", "warning", "payer_changed", "Zahler geändert"],
  ["blocked", "blocker", "unknown", "Unbekannter Hinweis"],
  ["deferred", "blocker", "payer_ambiguous", "Mehrere Zahler"],
] as const)("a %s block's %s %s reads %s", (state, kind, code, label) => {
  const list = pageOf({
    ...family,
    state,
    route: kind === "route" ? code : family.route,
    blockers: kind === "blocker" ? [code] : [],
    warnings: kind === "warning" ? [code] : [],
  });
  if (state === "blocked") ready(pageOf(), list);
  else render(<DeferredBlocks deferred={list} href={href} />);
  const marks = screen.getByRole("list", { name: "Hinweise" });
  expect(within(marks).getByRole("listitem").textContent).toBe(label);
});

// "Neu ermitteln" resolves a missing payer (docs/specs/admin-app.md, L2): its popover offers it on the rows of a
// block the API marks `payer_missing`, and on no other block's.
test("a row's popover offers “Neu ermitteln” in a block without a payer, and not in a ready block", async () => {
  ready(
    pageOf(family),
    pageOf({
      ...family,
      payerId: null,
      payerName: null,
      state: "blocked",
      students: ["Lea Becker"],
      lessonIds: ["l9"],
      lessonCount: 1,
      totalCents: 6000,
      blockers: ["payer_missing"],
      rows: [row("l9", "Lea Becker", 6000)],
    }),
  );
  for (const [name, offered] of [
    ["Katrin Becker", false],
    ["Lea Becker", true],
  ] as const) {
    const block = screen.getByRole("region", { name });
    fireEvent.click(
      within(block).getAllByRole("button", { name: /^Termin bearbeiten/ })[0]!,
    );
    const popover = await within(block).findByRole("dialog", {
      name: "Termin bearbeiten",
    });
    expect(
      within(popover).queryByRole("button", { name: "Neu ermitteln" }) !== null,
    ).toBe(offered);
  }
});

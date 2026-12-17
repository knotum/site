import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import type { BlockPage, PayerBlock } from "../model/blocks";
import { DeferredBlocks, ReadyBlocks } from "./block-lists";
import { ReadyAside, SummaryLine } from "./summary";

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

// Each code the API sends on a block shows its label (docs/specs/admin-app.md, Error codes).
test.each([
  ["route", "manual", "BuT"],
  ["blocker", "lesson_not_open", "Termin nicht mehr offen"],
  ["blocker", "lesson_not_ended", "Termin noch nicht vorbei"],
  ["blocker", "payer_ambiguous", "Mehrere Zahler"],
  ["blocker", "payer_missing", "Kein Zahler hinterlegt"],
  ["blocker", "no_sevdesk_contact", "Kein sevDesk-Kontakt"],
  ["blocker", "manual_payer", "Wird von Hand abgerechnet"],
  ["blocker", "prepaid_payer", "Vorkasse"],
  ["blocker", "subject_without_part", "Fach ohne sevDesk-Artikel"],
  ["warning", "payer_changed", "Zahler geändert"],
] as const)("a block's %s %s reads %s", (kind, code, label) => {
  ready(
    pageOf(),
    pageOf({
      ...family,
      state: "blocked",
      route: kind === "route" ? code : family.route,
      blockers: kind === "blocker" ? [code] : [],
      warnings: kind === "warning" ? [code] : [],
    }),
  );
  const marks = screen.getByRole("list", { name: "Hinweise" });
  expect(within(marks).getByRole("listitem").textContent).toBe(label);
});

test("with no block ready or blocked, Bereit says so", () => {
  ready(pageOf());
  expect(screen.getByRole("region", { name: "Bereit" }).textContent).toContain(
    "Gerade ist nichts bereit.",
  );
});

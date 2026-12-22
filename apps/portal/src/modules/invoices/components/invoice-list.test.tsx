import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, expect, onTestFinished, test, vi } from "vitest";

import type { InvoiceAddress } from "../model/address";
import {
  UNKNOWN_CODE,
  type InvoiceRow,
  type InvoiceSummary,
} from "../model/invoices";
import { InvoiceSearch, InvoiceTabs } from "./filters";
import { InvoiceList, StateTag } from "./invoice-list";
import { InvoiceSummaryLine, OpenInvoices } from "./summary";

// `next/form` needs the app router; the search is a plain GET form for these tests.
vi.mock("next/form", () => ({
  default: (props: React.ComponentProps<"form">) => <form {...props} />,
}));

afterEach(cleanup);

const row = (id: string, fields: Partial<InvoiceRow>): InvoiceRow => ({
  id,
  state: "open",
  kind: "lessons",
  flags: [],
  number: `RE-${id}`,
  date: "07.12.2026",
  payerName: "Katrin Becker",
  lessonCount: 2,
  topupMinutes: null,
  due: "21.12.2026",
  totalCents: 8000,
  openCents: 8000,
  ...fields,
});

/** The API's numbers: its counts and its open sum are its own, never the rows shown added up. */
const summary: InvoiceSummary = {
  counts: { all: 316, draft: 0, open: 6, overdue: 2, paid: 301, cancelled: 2 },
  openCents: 79500,
  refreshedAt: "Di., 08.12., 09:00",
};

const overdue = row("2008", {
  state: "overdue",
  payerName: "Sandra Schneider",
  due: "07.12.2026",
  totalCents: 9000,
  openCents: 6000,
});

const address = (fields: Partial<InvoiceAddress> = {}): InvoiceAddress => ({
  tab: "all",
  q: undefined,
  page: 1,
  invoice: undefined,
  ...fields,
});

test("every amount and count shown is the API's, never the rows added up", () => {
  render(<InvoiceSummaryLine summary={summary} />);
  render(<InvoiceTabs summary={summary} address={address()} />);
  render(
    <InvoiceList
      list={{
        total: 316,
        page: 2,
        rows: [
          overdue,
          row("2012", { kind: "topup", topupMinutes: 600, totalCents: 40000 }),
        ],
      }}
      address={address({ page: 2 })}
    />,
  );
  render(<OpenInvoices summary={summary} overdue={[overdue]} />);

  expect(screen.getByText("6 offen").parentElement?.textContent).toBe(
    "6 offen · 795,00\u00a0€ · 2 überfällig",
  );
  expect(
    within(screen.getByRole("navigation", { name: "Filter" }))
      .getAllByRole("link")
      .map((tab) => tab.textContent),
  ).toEqual([
    "Alle 316",
    "Offen 6",
    "Überfällig 2",
    "Bezahlt 301",
    "Storniert 2",
  ]);

  const table = screen.getByRole("table", { name: "Rechnungsliste" });
  expect(
    within(table)
      .getAllByRole("row")
      .slice(1)
      .map((tr) =>
        within(tr)
          .getAllByRole("cell")
          .map((cell) => cell.textContent),
      ),
  ).toEqual([
    [
      "Überfällig",
      "RE-2008",
      "07.12.2026",
      "Sandra Schneider",
      "2",
      "07.12.2026",
      "90,00\u00a0€",
    ],
    [
      "Offen",
      "RE-2012",
      "07.12.2026",
      "Katrin Becker Vorkasse",
      "600 Min.",
      "21.12.2026",
      "400,00\u00a0€",
    ],
  ]);
  expect(screen.getByText("51–100 von 316")).toBeTruthy();

  const box = screen.getByRole("region", { name: "Offene Rechnungen" });
  expect(box.textContent).toContain("Offene Rechnungen6 · 795,00\u00a0€");
  expect(within(box).getByRole("listitem").textContent).toBe(
    "Sandra SchneiderRE-2008 · fällig 07.12.202660,00\u00a0€Überfällig",
  );
});

// A tab or a new search opens the first page and keeps the other filter; a page keeps both (I1's acceptance).
test("a tab or a search lands on page 1, and a page keeps the tab and the search", () => {
  const shown = address({ tab: "open", q: "Becker", page: 3, invoice: "x" });
  render(<InvoiceTabs summary={summary} address={shown} />);
  render(<InvoiceSearch address={shown} />);
  render(
    <InvoiceList
      list={{ total: 316, page: 3, rows: [row("1", {})] }}
      address={shown}
    />,
  );

  expect(
    screen.getByRole("link", { name: "Bezahlt 301" }).getAttribute("href"),
  ).toBe("/admin/rechnungen?status=bezahlt&q=Becker");
  expect(
    screen.getByRole("link", { name: "Offen 6" }).getAttribute("aria-current"),
  ).toBe("page");
  const search = screen.getByRole("search");
  expect([...new FormData(search as HTMLFormElement).keys()]).toEqual([
    "status",
    "q",
  ]);
  expect(
    screen.getByRole("link", { name: "Seite 4" }).getAttribute("href"),
  ).toBe("/admin/rechnungen?status=offen&q=Becker&seite=4");
  expect(screen.getByRole("link", { name: "RE-1" }).getAttribute("href")).toBe(
    "/admin/rechnungen?status=offen&q=Becker&seite=3&rechnung=1",
  );
});

test("a click anywhere on a row follows its number once, the row's one link; marking text or a modifier key does not", () => {
  const followed: (string | null)[] = [];
  // Taken before the link sees it, as there is no router here.
  const take = (event: MouseEvent) => {
    const link = (event.target as Element).closest("a");
    if (link === null) return;
    event.preventDefault();
    followed.push(link.getAttribute("href"));
  };
  window.addEventListener("click", take, true);
  onTestFinished(() => window.removeEventListener("click", take, true));
  const list = { total: 1, page: 1, rows: [row("1", {})] };
  render(<InvoiceList list={list} address={address()} />);
  const recipient = screen.getByText("Katrin Becker");
  const click = (target: Element, to: MouseEventInit = {}) => {
    fireEvent.mouseDown(target, { clientX: 10 });
    fireEvent.click(target, { detail: 1, clientX: 10, ...to });
  };

  click(recipient, { clientX: 40 });
  click(recipient, { metaKey: true });
  expect(followed).toEqual([]);
  click(recipient);
  expect(followed).toEqual(["/admin/rechnungen?rechnung=1"]);
  click(within(screen.getByRole("table")).getByRole("link"));
  expect(followed).toHaveLength(2);
  // Assistive technology clicks without a press of its own; one released elsewhere came before.
  fireEvent.mouseDown(recipient, { clientX: 90 });
  fireEvent.click(recipient);
  expect(followed).toHaveLength(3);
});

// The API's own display state `unknown` keeps its label; only a state without a label is the generic mark.
test.each([
  ["unknown", "Wird geprüft"],
  [UNKNOWN_CODE, "Unbekannt"],
] as const)("the display state %s reads %s", (state, label) => {
  render(<StateTag state={state} />);
  expect(screen.getByText(label)).toBeTruthy();
});

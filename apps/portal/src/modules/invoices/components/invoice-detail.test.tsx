import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import type { InvoiceDetail as Invoice } from "../model/invoices";
import { InvoiceDetail, TopupUsageBox } from "./invoice-detail";

afterEach(cleanup);

const position = (amountCents: number) => ({
  description: "Mo., 23.11.2026, 16:00 Uhr",
  studentName: "Mia Schneider",
  subject: "Mathe",
  minutes: 60,
  amountCents,
  voided: false,
});

/**
 * The API's numbers, each its own: the total is not the positions added up, the rest not the total less what is
 * paid (an overpaid invoice's rest is negative, as the API sends it), and sevDesk's sum differs.
 */
const invoice: Invoice = {
  id: "00000000-0000-4000-8000-000000010008",
  state: "partly_paid",
  kind: "lessons",
  flags: ["drift"],
  number: "RE-2008",
  date: "24.11.2026",
  payerName: "Sandra Schneider",
  lessonCount: 2,
  topupMinutes: null,
  due: "07.12.2026",
  totalCents: 9000,
  openCents: -1500,
  sevdeskTotalCents: 9100,
  paidCents: 6000,
  sevdeskId: "90008",
  prepaidAccountId: null,
  hoursTotal: null,
  positions: [position(2500), position(2500)],
  history: [{ event: "partly_paid", when: null, paidCents: 6000 }],
  recordings: [],
};

test("an invoice missing in sevDesk says what to do and shows the money paid, and a balance in the red in euros without hours", () => {
  render(
    <InvoiceDetail
      read={{
        invoice: {
          ...invoice,
          state: "needs_check",
          flags: ["sevdeskMissing"],
          openCents: null,
        },
      }}
      usage={
        <TopupUsageBox
          usage={{
            hours: null,
            creditCents: 38000,
            deficitCents: -3750,
            lessons: [],
          }}
        />
      }
    />,
  );
  expect(screen.getByText("Bezahlt").nextSibling?.textContent).toBe(
    "60,00\u00a0€",
  );
  expect(screen.queryByText(/Noch offen/)).toBeNull();
  expect(
    screen.getByText(/Hier lässt sich das noch nicht eintragen/),
  ).toBeDefined();
  expect(
    screen.getByText("Als Guthaben gebucht").nextSibling?.textContent,
  ).toBe("380,00\u00a0€");
  expect(screen.getByText("Guthaben im Minus").nextSibling?.textContent).toBe(
    "-37,50\u00a0€",
  );
  expect(screen.queryByRole("meter")).toBeNull();
});

test("every amount in the aside is the API's, never added up or taken off", () => {
  const { container } = render(
    <InvoiceDetail
      read={{ invoice }}
      usage={
        <TopupUsageBox
          usage={{
            hours: { left: "7", total: "10", leftText: "7", totalText: "10" },
            creditCents: null,
            deficitCents: null,
            lessons: [
              {
                id: "l1",
                day: "Fr., 27.11.",
                studentName: "Ben Schulz",
                subject: "Mathe",
                minutes: 60,
                amountCents: -4000,
              },
            ],
          }}
        />
      }
    />,
  );

  expect(
    screen.getByText("Fällig am 07.12.2026").parentElement?.textContent,
  ).toBe("Fällig am 07.12.202690,00\u00a0€");
  expect(
    [...container.querySelectorAll("dl > div")].map((line) => line.textContent),
  ).toEqual([
    "In sevDesk91,00\u00a0€",
    "Bezahlt60,00\u00a0€",
    "Noch offen (überzahlt)-15,00\u00a0€",
  ]);
  expect(
    within(screen.getByRole("region", { name: "Termine" }))
      .getAllByRole("listitem")
      .map((item) => item.lastElementChild?.textContent),
  ).toEqual(["25,00\u00a0€", "25,00\u00a0€"]);
  expect(screen.getByRole("region", { name: "Verlauf" }).textContent).toContain(
    "Teilzahlung · 60,00\u00a0€",
  );
  expect(
    screen
      .getByRole("meter", { name: "Vorkasse" })
      .getAttribute("aria-valuetext"),
  ).toBe("7 von 10 Stunden übrig");
  expect(
    screen.getByRole("list", { name: "Verrechnete Termine" }).textContent,
  ).toBe("Fr., 27.11. · Ben Schulz · Mathe · 60 Min.-40,00\u00a0€");
});

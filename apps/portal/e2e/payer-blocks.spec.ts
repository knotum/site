import { expect, test, type Locator } from "@playwright/test";

import { adminAccount } from "@knotum/api-client/stub/fixtures";

import { collectProblems, logIn } from "./helpers";

/** The amounts of a block's rows, in order. */
const amounts = (block: Locator) =>
  block.getByRole("row").getByRole("cell").filter({ hasText: "€" });

// L4's check against the stub's blocks (docs/specs/admin-app.md, L4), as each login starts with them.
test("A2 shows each payer's block with the API's sum and marks, the blocked ones after the ready ones, and the deferred ones apart", async ({
  page,
}) => {
  const problems = await collectProblems(page);
  await logIn(page, adminAccount);

  await expect(page.getByText("3 bereit")).toBeVisible();
  await expect(page.getByRole("main")).toContainText(
    "3 bereit · 205,00 € · 1 zurückgestellt",
  );
  await expect(
    page.getByRole("region", { name: "Bereit zum Abrechnen" }),
  ).toContainText(/205,00\s€\s*3 Rechnungen/);

  const ready = page.getByRole("region", { name: "Bereit", exact: true });
  await expect(ready.getByRole("heading", { level: 3 })).toHaveText([
    "Katrin Becker",
    "Elif Yılmaz",
    "Paul Neumann",
    "Landratsamt Musterkreis",
    "Petra Schulz",
    "Lea Becker",
    "Katrin Becker",
    "Sandra Schneider",
    "Monika Fischer",
    "Nora Klein",
  ]);

  // A family with two children: its rows come to 100,00 €, the API's sum is 105,00 € on purpose.
  const beckers = ready.getByRole("region", { name: "Katrin Becker" });
  const family = beckers.first();
  const familyManual = beckers.nth(1);
  await expect(family).toContainText("Jonas Becker, Lea Becker");
  await expect(family).toContainText("Zahler geändert");
  await expect(amounts(family)).toHaveText(["40,00 €", "60,00 €"]);
  await expect(family).toContainText("Summe 105,00 €");
  await expect(family).not.toContainText("100,00 €");
  // At 1280 px the column beside the aside is at its narrowest: no table is wider than its card, which cut the amounts.
  const cut = await ready
    .getByRole("table")
    .evaluateAll(
      (tables) =>
        tables.filter(
          ({ parentElement: box }) => box!.scrollWidth > box!.clientWidth,
        ).length,
    );
  expect(cut).toBe(0);
  // The same payer's second block, on route manual: only its own lesson.
  await expect(familyManual).toContainText("BuT");
  await expect(amounts(familyManual)).toHaveText(["40,00 €"]);

  // A self-paying student, a BuT payer, a prepaid family and a payer without a sevDesk contact.
  await expect(
    ready.getByRole("region", { name: "Elif Yılmaz" }),
  ).toContainText("Summe 60,00 €");
  const but = ready.getByRole("region", { name: "Landratsamt Musterkreis" });
  await expect(but.getByRole("list", { name: "Hinweise" })).toHaveText(
    /BuT\s*Zurückgestellt bis Do\., 31\.12\.(?:2026)?\s*Wird von Hand abgerechnet/,
  );
  await expect(
    ready
      .getByRole("region", { name: "Petra Schulz" })
      .getByRole("list", { name: "Hinweise" }),
  ).toHaveText(/Vorkasse\s*Wird mit Vorkasse verrechnet/);
  const noContact = ready.getByRole("region", { name: "Sandra Schneider" });
  await expect(noContact).toContainText("Kein sevDesk-Kontakt");
  await expect(noContact).toContainText("Absage < 24 h");

  // A lesson without a payer: its own block under its student.
  const noPayer = ready.getByRole("region", { name: "Nora Klein" });
  await expect(noPayer).toContainText("Kein Zahler hinterlegt");
  await expect(noPayer).toContainText("Mehrere Zahler");
  await expect(noPayer).toContainText("90 Min.geplant 60 Min.");

  const deferred = page.getByRole("region", { name: "Zurückgestellt" });
  const wagner = deferred.getByRole("region", { name: "Thomas Wagner" });
  await expect(wagner).toContainText("2 Termine · Summe 80,00 €");
  await expect(wagner).toContainText("bis Fr., 11.12.");
  // Its stored payer is no longer the only one: the blocker shows while the block is deferred.
  await expect(wagner).toContainText("Mehrere Zahler");
  await expect(wagner.getByRole("table")).toHaveCount(0);

  expect(problems).toEqual([]);
});

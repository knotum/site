import { expect, test, type Page } from "@playwright/test";

import { adminAccount, invoiceCases } from "@knotum/api-client/stub/fixtures";

import { collectProblems, logIn } from "./helpers";

/** The list's rows, without the header. */
const rows = (page: Page) =>
  page.getByRole("table", { name: "Rechnungsliste" }).locator("tbody tr");

const range = (page: Page) =>
  page.getByRole("navigation", { name: "Seiten der Rechnungen" });

// I1's check against the stub's invoices (docs/specs/admin-app.md, I1): read-only, the same for every login.
test("A3 shows the API's counts, pages 50 at a time and opens each tab and search on its first page", async ({
  page,
}) => {
  const problems = await collectProblems(page);
  await logIn(page, adminAccount);
  await page.goto("/admin/rechnungen");

  const main = page.getByRole("main");
  await expect(main).toContainText("6 offen · 795,00 € · 2 überfällig");
  await expect(main).toContainText("sevDesk · Stand Di., 08.12., 09:00");
  const tabs = page.getByRole("navigation", { name: "Filter" });
  await expect(tabs.getByRole("link")).toHaveText([
    "Alle 316",
    "Entwürfe 2",
    "Offen 6",
    "Überfällig 2",
    "Bezahlt 301",
    "Storniert 2",
  ]);

  // Page 2 of 7, newest first.
  await expect(rows(page)).toHaveCount(50);
  await expect(range(page)).toContainText("1–50 von 316");
  await range(page).getByRole("link", { name: "Seite 2" }).click();
  await expect(page).toHaveURL("/admin/rechnungen?seite=2");
  await expect(range(page)).toContainText("51–100 von 316");
  // The next page is read from its top.
  await expect(
    page.getByRole("region", { name: "Rechnungsliste" }),
  ).toBeFocused();
  await expect(
    range(page).getByRole("link", { name: "Seite 7" }),
  ).toBeVisible();
  await expect(rows(page)).toHaveCount(50);

  // Each tab opens its first page with the API's view.
  for (const [name, slug, total, states] of [
    ["Entwürfe", "entwuerfe", 2, ["Entwurf"]],
    ["Offen", "offen", 6, ["Offen", "Überfällig", "Teilbezahlt"]],
    ["Überfällig", "ueberfaellig", 2, ["Überfällig"]],
    ["Bezahlt", "bezahlt", 301, ["Bezahlt"]],
    ["Storniert", "storniert", 2, ["Storniert", "Verworfen"]],
  ] as const) {
    const shown = Math.min(total, 50);
    await tabs.getByRole("link", { name: new RegExp(`^${name} `) }).click();
    await expect(page).toHaveURL(`/admin/rechnungen?status=${slug}`);
    await expect(rows(page)).toHaveCount(shown);
    await expect(range(page)).toContainText(`1–${shown} von ${total}`);
    for (const chip of await rows(page)
      .locator("td:first-child > div > span")
      .allTextContents()) {
      expect(states).toContain(chip);
    }
  }

  // The "Alle" tab holds what waits for a person, with its state and marks.
  await tabs.getByRole("link", { name: /^Alle / }).click();
  await expect(page).toHaveURL("/admin/rechnungen");
  const topup = rows(page).filter({ hasText: "RE-2012" });
  await expect(topup).toContainText("Vorkasse");
  await expect(topup).toContainText("Betrag geändert");
  await expect(topup).toContainText("600 Min.");
  await expect(rows(page).filter({ hasText: "Wird erstellt" })).toHaveCount(1);

  // A search keeps the tab and opens the first page; one without hits says so.
  await page.goto("/admin/rechnungen?status=bezahlt&seite=3");
  const search = page.getByRole("searchbox", {
    name: "Rechnungen durchsuchen",
  });
  await search.fill("Nirgendwo Niemand");
  await search.press("Enter");
  await expect(page).toHaveURL(
    "/admin/rechnungen?status=bezahlt&q=Nirgendwo+Niemand",
  );
  await expect(main).toContainText("Keine Rechnung passt zur Suche.");

  // A long recipient keeps its full name in the title.
  await tabs.getByRole("link", { name: /^Alle / }).click();
  await expect(page).toHaveURL("/admin/rechnungen?q=Nirgendwo+Niemand");
  await search.fill("Lernförderung");
  await search.press("Enter");
  await expect(rows(page)).toHaveCount(1);
  const recipient = rows(page).locator("td:nth-child(4) span[title]");
  await expect(recipient).toHaveAttribute(
    "title",
    "Landratsamt Musterkreis, Amt für Soziales, Bildung und Teilhabe, Abteilung Lernförderung",
  );

  expect(problems).toEqual([]);
});

test("A2's aside shows the API's open invoices and the first overdue ones", async ({
  page,
}) => {
  const problems = await collectProblems(page);
  await logIn(page, adminAccount);

  const box = page.getByRole("region", { name: "Offene Rechnungen" });
  await expect(box).toContainText("6 · 795,00 €");
  await expect(
    box
      .getByRole("list", { name: "Überfällige Rechnungen" })
      .getByRole("listitem"),
  ).toHaveText([
    /Sandra Schneider\s*RE-2008 · fällig 07\.12\.2026\s*60,00\s€\s*Überfällig/,
    /Thomas Wagner\s*RE-2007 · fällig 04\.12\.2026\s*60,00\s€\s*Überfällig/,
  ]);
  await box.getByRole("link", { name: "Alle Rechnungen" }).click();
  await expect(page).toHaveURL("/admin/rechnungen");

  expect(problems).toEqual([]);
});

// I2's check against the stub (docs/specs/admin-app.md, I2): each state's aside, read-only. The dunning level and
// the PDF wait for the API (SF6-6, SF6-7).
test("A3's aside shows each invoice as the API sent it and closes back to the list as it was", async ({
  page,
}) => {
  const problems = await collectProblems(page);
  await logIn(page, adminAccount);
  const aside = page.getByRole("complementary", { name: "Rechnungsdetails" });

  // Opened from the list: it takes the focus, its row is current, and closing keeps the tab and the search.
  await page.goto("/admin/rechnungen?status=offen&q=Klein");
  await rows(page).getByRole("link", { name: "RE-2009" }).click();
  await expect(page).toHaveURL(
    `/admin/rechnungen?status=offen&q=Klein&rechnung=${invoiceCases.partlyPaid.id}`,
  );
  await expect(aside).toBeFocused();
  await expect(rows(page).filter({ hasText: "RE-2009" })).toHaveAttribute(
    "aria-current",
    "true",
  );
  // Beside the detail, on a tablet, the list still shows its amounts without scrolling sideways.
  await page.setViewportSize({ width: 1180, height: 820 });
  await expect(
    rows(page).getByRole("cell", { name: "90,00 €" }),
  ).toBeInViewport({ ratio: 1 });
  await expect(aside).toContainText("Fällig am 10.12.202690,00 €");
  await expect(aside).toContainText("Bezahlt60,00 €Noch offen30,00 €");
  await expect(aside).toContainText("Teilzahlung · 60,00 €");
  await aside.getByRole("link", { name: "Schließen" }).click();
  await expect(page).toHaveURL("/admin/rechnungen?status=offen&q=Klein");
  await expect(aside).toHaveCount(0);
  await expect(rows(page).getByRole("link", { name: "RE-2009" })).toBeFocused();

  // Each state the check names, by its id.
  for (const [invoice, shown, sevdesk] of [
    [
      invoiceCases.draftWithDrift,
      ["Entwurf", "Weicht ab", "In sevDesk35,00 €"],
      true,
    ],
    [
      invoiceCases.open,
      ["RE-2001 · 07.12.2026", "Offen", "Fällig am 21.12.2026"],
      true,
    ],
    [
      invoiceCases.overdue,
      [
        "RE-2007",
        "Überfällig",
        "Fällig seit 04.12.2026",
        "Fällig, nicht bezahlt",
      ],
      true,
    ],
    [
      invoiceCases.topup,
      [
        "Vorkasse",
        "Betrag geändert",
        "In sevDesk380,00 €",
        "7 von 10 Stunden übrig",
      ],
      true,
    ],
    [invoiceCases.cancelled, ["Storniert", "entfällt"], true],
    [invoiceCases.unknown, ["Wird geprüft", "Erstellt"], false],
  ] as const) {
    await page.goto(`/admin/rechnungen?rechnung=${invoice.id}`);
    for (const text of shown) await expect(aside).toContainText(text);
    await expect(
      aside.getByRole("link", { name: "In sevDesk öffnen" }),
    ).toHaveCount(sevdesk ? 1 : 0);
  }
  // A draft shows no number, not even the one sevDesk gave it.
  await page.goto(
    `/admin/rechnungen?rechnung=${invoiceCases.draftWithDrift.id}`,
  );
  await expect(aside).toContainText("08.12.2026");
  await expect(aside).not.toContainText("RE-2003");
  await expect(
    aside.getByRole("list", { name: "Verrechnete Termine" }),
  ).toHaveCount(0);
  await page.goto(`/admin/rechnungen?rechnung=${invoiceCases.topup.id}`);
  await expect(
    aside
      .getByRole("list", { name: "Verrechnete Termine" })
      .getByRole("listitem"),
  ).toHaveCount(3);

  // An invoice the API does not know is its own state; the list stays.
  await page.goto(
    "/admin/rechnungen?rechnung=00000000-0000-4000-8000-999999999999",
  );
  await expect(aside).toContainText("Diese Rechnung gibt es nicht.");
  await expect(rows(page)).toHaveCount(50);

  expect(problems).toEqual([]);
});

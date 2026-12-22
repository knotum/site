import { expect, test, type Page } from "@playwright/test";

import { adminAccount, invoiceCases } from "@knotum/api-client/stub/fixtures";

import { collectProblems, logIn } from "./helpers";

/** The list's rows, without the header. */
const rows = (page: Page) =>
  page.getByRole("table", { name: "Rechnungsliste" }).locator("tbody tr");

const range = (page: Page) =>
  page.getByRole("navigation", { name: "Seiten der Rechnungen" });

// I1's check against the stub's invoices (docs/specs/admin-app.md, I1): read-only; each login starts from the fixtures.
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

  // Opened from the list by a click beside the number, the row's one tab stop: it takes the focus, its row is
  // current, and closing keeps the tab and the search.
  await page.goto("/admin/rechnungen?status=offen&q=Klein");
  const partlyPaid = rows(page).filter({ hasText: "RE-2009" });
  await expect(partlyPaid.locator("a, button, [tabindex]")).toHaveText([
    "RE-2009",
  ]);
  await partlyPaid.getByRole("cell", { name: "90,00 €" }).click();
  await expect(page).toHaveURL(
    `/admin/rechnungen?status=offen&q=Klein&rechnung=${invoiceCases.partlyPaid.id}`,
  );
  await expect(aside).toBeFocused();
  await expect(partlyPaid).toHaveAttribute("aria-current", "true");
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
  await expect(partlyPaid.getByRole("link")).toBeFocused();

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

// I3's check against the stub (docs/specs/admin-app.md, I3): each recording asks once more, then shows the API's
// answer; a refused one, also a young pending invoice's, changes nothing. Each login has its own invoices.
test("each recording in A3's aside asks first, then shows the API's answer, and a refused one changes nothing", async ({
  page,
}) => {
  const problems = await collectProblems(page);
  await logIn(page, adminAccount);
  const aside = page.getByRole("complementary", { name: "Rechnungsdetails" });
  const actions = aside.getByRole("region", { name: "Aktionen" });
  const open = (invoice: { id: string }) =>
    page.goto(`/admin/rechnungen?rechnung=${invoice.id}`);
  /** The recording's button, then the confirmation's, which carries the same name. */
  const record = async (name: string) => {
    await actions.getByRole("button", { name }).click();
    await expect(
      actions.getByRole("button", { name: "Abbrechen" }),
    ).toBeVisible();
    // The question is answered only after a moment, so a double click sends nothing unread.
    await expect(actions.getByRole("button", { name })).toBeEnabled();
    await actions.getByRole("button", { name }).click();
  };

  // A draft deleted in sevDesk: the refresh flags it, then "Entwurf verworfen" records it.
  await open(invoiceCases.draft);
  await record("Aktualisieren");
  await expect(actions.getByRole("alert")).toHaveText(
    "sevDesk kennt diese Rechnung nicht.",
  );
  await expect(aside).toContainText("Fehlt in sevDesk");
  await record("Entwurf verworfen");
  await expect(actions.getByRole("status")).toHaveText(
    "Als verworfen eingetragen. Die Termine sind wieder offen.",
  );
  await expect(aside).toContainText("Verworfen");
  // The API keeps its flag; there is nothing left to do about it.
  await expect(aside).not.toContainText("Fehlt in sevDesk");
  await expect(actions.getByRole("button")).toHaveCount(0);
  // The page read again took the button that held the focus: it goes to the answer, not to the page's start.
  await expect(actions.locator("[tabindex='-1']")).toBeFocused();

  // A Storno sevDesk does not hold: refused, and the invoice stays as it was.
  await open(invoiceCases.open);
  await record("Storno eintragen");
  await expect(actions.getByRole("alert")).toHaveText(
    "Das geht bei dieser Rechnung gerade nicht. Nichts geändert. Die Rechnung ist neu geladen.",
  );
  await expect(aside).toContainText("Offen");
  await expect(actions.getByRole("button")).toHaveText([
    "Aktualisieren",
    "Storno eintragen",
  ]);

  // One sevDesk holds: recorded.
  await open(invoiceCases.needsCheck);
  await record("Storno eintragen");
  await expect(actions.getByRole("status")).toHaveText(
    "Storno eingetragen. Die Termine sind wieder offen.",
  );
  await expect(aside).toContainText("Storniert");

  // An unknown invoice: the drafts the API cannot decide between, each with its way into sevDesk.
  await open(invoiceCases.unknown);
  await record("Abgleichen");
  await expect(actions.getByRole("status")).toContainText("Nicht eindeutig.");
  const candidates = actions.getByRole("list", { name: "Entwürfe in sevDesk" });
  await expect(candidates.getByRole("listitem")).toHaveCount(2);
  await expect(
    candidates.getByRole("link", { name: "In sevDesk öffnen" }),
  ).toHaveCount(2);

  // A young pending invoice: the API refuses, and the aside says that sevDesk may still be saving it.
  await open(invoiceCases.pending);
  await record("Abgleichen");
  await expect(actions.getByRole("alert")).toContainText(
    "sevDesk speichert den Entwurf vielleicht noch.",
  );
  await expect(aside).toContainText("Wird erstellt");

  // A top-up whose sevDesk amount differs: accepted, and the mark leaves.
  await open(invoiceCases.topup);
  await record("Betrag übernehmen");
  await expect(actions.getByRole("status")).toHaveText("Betrag übernommen.");
  await expect(aside).not.toContainText("Betrag geändert");

  expect(problems).toEqual([]);
});

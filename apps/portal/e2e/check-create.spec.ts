import {
  expect,
  test,
  type APIRequestContext,
  type Locator,
  type Page,
} from "@playwright/test";

import { adminAccount } from "@knotum/api-client/stub/fixtures";

import { collectProblems, logIn, STUB_PORT } from "./helpers";

const stub = `http://127.0.0.1:${STUB_PORT}/__stub`;

/** How many invoice creates the stub received so far, refused ones included (a stub-only route). */
async function creates(request: APIRequestContext): Promise<number> {
  const response = await request.get(`${stub}/invoice-creates`);
  return ((await response.json()) as unknown[]).length;
}

/**
 * The outcome the stub's next preview or create answers with (a stub-only switch, used once). It is the stub's,
 * not the login's: the tests of this file run one after another, and no other spec sets it.
 */
async function next(
  request: APIRequestContext,
  outcome: { preview?: string; create?: string },
) {
  const response = await request.post(`${stub}/invoice-outcome`, {
    data: outcome,
  });
  expect(response.status()).toBe(204);
}

const ready = (page: Page) =>
  page.getByRole("region", { name: "Bereit", exact: true });

/** Opens the check of a ready block by its payer (the first of two) and waits for the preview. */
async function openCheck(page: Page, payer: string): Promise<Locator> {
  await ready(page)
    .getByRole("region", { name: payer })
    .first()
    .getByRole("button", { name: /^Rechnung erstellen/ })
    .click();
  const dialog = page.getByRole("dialog", { name: "Rechnung prüfen" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText("Die Vorschau wird geladen …")).toHaveCount(0);
  return dialog;
}

const createButton = (dialog: Locator) =>
  dialog.getByRole("button", { name: /^Entwurf erstellen/ });

// L5's check against the stub (docs/specs/admin-app.md, L5): each login starts from the fixtures, so a create in
// one test leaves the next one's blocks whole.
test("a clean draft: the check shows the planned invoice, a double click creates once, the block leaves “Bereit”", async ({
  page,
  request,
}) => {
  const problems = await collectProblems(page);
  await logIn(page, adminAccount);
  await expect(page.getByRole("main")).toContainText("2 bereit · 165,00 €");

  const trigger = ready(page)
    .getByRole("region", { name: "Elif Yılmaz" })
    .getByRole("button", { name: "Rechnung erstellen · 60,00 €" });
  await trigger.click();
  const dialog = page.getByRole("dialog", { name: "Rechnung prüfen" });
  // Focus moves into the dialog; Escape closes it and returns focus to the block's button.
  await expect(dialog.getByRole("button", { name: "Schließen" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(trigger).toBeFocused();

  await trigger.click();
  await expect(dialog).toContainText("Rechnung an Elif Yılmaz");
  await expect(
    dialog.getByRole("table", { name: "Positionen" }).getByRole("row"),
  ).toHaveCount(3);
  await expect(dialog).toContainText(/Summe\s*60,00 €/);

  const before = await creates(request);
  await createButton(dialog).dblclick();
  await expect(dialog.getByRole("status")).toHaveText(
    "Der Entwurf liegt in sevDesk.",
  );
  expect(await creates(request)).toBe(before + 1);
  await expect(
    dialog.getByRole("link", { name: "Unter „Rechnungen“ ansehen" }),
  ).toHaveAttribute("href", /^\/admin\/rechnungen\?rechnung=[\w-]+$/);

  // The page was read again: the block left, and focus goes to "Bereit" when the dialog closes.
  await expect(
    ready(page).getByRole("region", { name: "Elif Yılmaz" }),
  ).toHaveCount(0);
  await expect(page.getByRole("main")).toContainText("1 bereit · 105,00 €");
  await dialog.getByRole("button", { name: "Schließen" }).last().click();
  await expect(
    ready(page).getByRole("heading", { name: "Bereit", exact: true }),
  ).toBeFocused();

  expect(problems).toEqual([]);
});

test("a changed payer: kept by a create, or resolved anew and the check reloaded", async ({
  page,
}) => {
  const problems = await collectProblems(page);
  await logIn(page, adminAccount);

  // Resolved anew: the warning goes, and the block's mark with it.
  let dialog = await openCheck(page, "Katrin Becker");
  await expect(dialog).toContainText("Rechnung an Katrin Becker");
  await expect(dialog.getByRole("list", { name: "Hinweise" })).toHaveText(
    "Zahler geändert",
  );
  // The API's total, not its positions added up (40,00 € and 60,00 €).
  await expect(dialog).toContainText(/Summe\s*105,00 €/);
  await dialog.getByRole("button", { name: "Neu ermitteln" }).click();
  await expect(dialog.getByRole("list", { name: "Hinweise" })).toHaveCount(0);
  await expect(createButton(dialog)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(
    ready(page).getByRole("region", { name: "Katrin Becker" }).first(),
  ).not.toContainText("Zahler geändert");

  // Kept: a new login starts from the fixtures, and creating keeps the stored payer.
  await logIn(page, adminAccount);
  dialog = await openCheck(page, "Katrin Becker");
  await expect(dialog).toContainText("Zahler geändert");
  await createButton(dialog).click();
  await expect(dialog.getByRole("status")).toHaveText(
    "Der Entwurf liegt in sevDesk.",
  );

  expect(problems).toEqual([]);
});

test("an outdated preview reloads the check and sends no create", async ({
  page,
  request,
}) => {
  await logIn(page, adminAccount);
  const dialog = await openCheck(page, "Elif Yılmaz");
  await next(request, { create: "preview_outdated" });
  const before = await creates(request);
  await createButton(dialog).click();
  await expect(dialog).toContainText(
    "Seit der Vorschau hat sich etwas geändert.",
  );
  await expect(createButton(dialog)).toBeVisible();
  expect(await creates(request)).toBe(before + 1);
  await expect(
    ready(page).getByRole("region", { name: "Elif Yılmaz" }),
  ).toHaveCount(1);
});

// The outcomes that need sevDesk or a race, one after another through the stub's switch. Only `unknown` keeps the
// lessons charged, so it comes last; no outcome offers a second create.
test("a blocker, mixed payers, a failed draft, the dry run, an open outcome and an unknown one", async ({
  page,
  request,
}) => {
  const problems = await collectProblems(page);
  await logIn(page, adminAccount);
  const elif = ready(page).getByRole("region", { name: "Elif Yılmaz" });

  await next(request, { preview: "blocker" });
  let dialog = await openCheck(page, "Elif Yılmaz");
  await expect(
    dialog.getByRole("list", { name: "Das hält die Rechnung auf" }),
  ).toHaveText("Fach ohne sevDesk-Artikel");
  await expect(createButton(dialog)).toHaveCount(0);
  await page.keyboard.press("Escape");

  const outcomes: [string, string, number][] = [
    [
      "mixed_payers",
      "Diese Termine gehören inzwischen zu mehreren Zahlern.",
      1,
    ],
    [
      "failed",
      "sevDesk hat den Entwurf nicht angelegt. Die Termine sind wieder offen.",
      1,
    ],
    [
      "dry_run",
      "Probemodus: nichts angelegt und nichts an sevDesk gesendet.",
      1,
    ],
    ["server_error", "Ob der Entwurf angelegt wurde, ist offen.", 1],
    ["unknown", "Ob sevDesk den Entwurf angelegt hat, wird geprüft.", 0],
  ];
  for (const [outcome, text, blocksLeft] of outcomes) {
    dialog = await openCheck(page, "Elif Yılmaz");
    await next(request, { create: outcome });
    await createButton(dialog).click();
    await expect(dialog).toContainText(text);
    await expect(createButton(dialog)).toHaveCount(0);
    if (outcome !== "unknown") {
      await expect(dialog).not.toContainText("Der Entwurf liegt in sevDesk.");
    }
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await expect(elif).toHaveCount(blocksLeft);
  }

  expect(problems).toEqual([]);
});

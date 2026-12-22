import { expect, test, type Page, type Request } from "@playwright/test";

import { adminAccount } from "@knotum/api-client/stub/fixtures";

import { collectProblems, logIn } from "./helpers";

const ready = (page: Page) =>
  page.getByRole("region", { name: "Bereit", exact: true });

/**
 * The server actions the page sends from now on (a POST with Next's `Next-Action` header). Counted in the browser,
 * so copies of a test running in parallel against one stub (`--repeat-each`) never count each other's.
 */
function actionsFrom(page: Page): Request[] {
  const sent: Request[] = [];
  page.on("request", (request) => {
    if (request.method() === "POST" && request.headers()["next-action"]) {
      sent.push(request);
    }
  });
  return sent;
}

// L5's check on the page (docs/specs/admin-app.md, L5), against the stub: what only a page shows, the page read
// again after a create or "Neu ermitteln" and the focus around the dialog. Each outcome in its own words is the
// component's and the action's (docs/testing.md, "Create invoice"). Each login starts from the fixtures, so a create
// in one test leaves the next one's blocks whole.
test("a clean draft: the check shows the planned invoice, a double click creates once, the block leaves “Bereit”", async ({
  page,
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
  await expect(dialog).toContainText(/Summe\s*60,00\s€/);

  const actions = actionsFrom(page);
  await dialog.getByRole("button", { name: /^Entwurf erstellen/ }).dblclick();
  await expect(dialog.getByText("Der Entwurf liegt in sevDesk.")).toBeVisible();
  expect(actions).toHaveLength(1);
  await expect(
    dialog.getByRole("link", { name: "Unter „Rechnungen“ ansehen" }),
  ).toHaveAttribute("href", /^\/admin\/rechnungen\?rechnung=[\w-]+$/);

  // The page was read again behind the dialog and the outcome stayed. The modal dialog hides the page from the
  // accessibility tree (`aria-hidden`), so the page is read by its text here, and by role once the dialog closed.
  await expect(page.locator("main")).toContainText("1 bereit · 105,00 €");
  await expect(dialog.getByText("Der Entwurf liegt in sevDesk.")).toBeVisible();
  await dialog.getByRole("button", { name: "Schließen" }).last().click();
  await expect(dialog).toHaveCount(0);
  // The block left, and focus went to "Bereit".
  await expect(
    ready(page).getByRole("heading", { name: "Bereit", exact: true }),
  ).toBeFocused();
  await expect(
    ready(page).getByRole("region", { name: "Elif Yılmaz" }),
  ).toHaveCount(0);

  expect(problems).toEqual([]);
});

test("a changed payer resolved anew: the check reloads and the block's mark goes", async ({
  page,
}) => {
  const problems = await collectProblems(page);
  await logIn(page, adminAccount);

  const block = ready(page)
    .getByRole("region", { name: "Katrin Becker" })
    .first();
  await block.getByRole("button", { name: /^Rechnung erstellen/ }).click();
  const dialog = page.getByRole("dialog", { name: "Rechnung prüfen" });
  await expect(dialog.getByRole("list", { name: "Hinweise" })).toHaveText(
    "Zahler geändert",
  );
  await dialog.getByRole("button", { name: "Neu ermitteln" }).click();
  await expect(dialog.getByRole("list", { name: "Hinweise" })).toHaveCount(0);
  await expect(
    dialog.getByRole("button", { name: /^Entwurf erstellen/ }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(block).not.toContainText("Zahler geändert");

  expect(problems).toEqual([]);
});

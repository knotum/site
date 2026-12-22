import { expect, test, type Page, type Request } from "@playwright/test";

import { adminAccount } from "@knotum/api-client/stub/fixtures";

import { collectProblems, logIn } from "./helpers";

const ready = (page: Page) =>
  page.getByRole("region", { name: "Bereit", exact: true });

/** The server actions the page sends from now on, counted in the browser (as in `check-create.spec.ts`). */
function actionsFrom(page: Page): Request[] {
  const sent: Request[] = [];
  page.on("request", (request) => {
    if (request.method() === "POST" && request.headers()["next-action"]) {
      sent.push(request);
    }
  });
  return sent;
}

// L8's check on the page (docs/specs/admin-app.md, L8), against the stub: three ready blocks, the blocked and the
// deferred ones not offered, and Paul Neumann's ready block turning up a blocker in its preview (the stub's
// `previewBlockers`). What only a page shows: the run over the aside, the page read again with the outcomes kept,
// and focus. The stop rule and each outcome in its words are the logic's and the component's (docs/testing.md,
// "Create invoice"). Each login starts from the fixtures, so the creates here leave the other tests' blocks whole.
test("“Alle erstellen” creates each ready block once, skips and names the one whose preview turns up a blocker, and keeps the outcomes while the page is read again", async ({
  page,
}) => {
  const problems = await collectProblems(page);
  await logIn(page, adminAccount);
  await expect(page.getByRole("main")).toContainText("3 bereit · 205,00 €");

  const trigger = page
    .getByRole("region", { name: "Bereit zum Abrechnen" })
    .getByRole("button", { name: "Alle erstellen" });
  await trigger.click();
  // Its title, and with it its name, follows the run.
  const dialog = page.getByRole("dialog");
  await expect(dialog).toHaveAccessibleName("Alle Rechnungen prüfen");
  await expect(
    dialog
      .getByRole("list", { name: "Bereite Blöcke" })
      .getByRole("heading", { level: 3 }),
  ).toHaveText(["Katrin Becker", "Elif Yılmaz", "Paul Neumann"]);
  const paul = dialog.getByRole("region", { name: "Paul Neumann" });
  await expect(paul).toContainText("Übersprungen");
  await expect(paul).toContainText("Fach ohne sevDesk-Artikel");

  const actions = actionsFrom(page);
  await dialog.getByRole("button", { name: "Entwürfe erstellen" }).dblclick();
  await expect(dialog.getByText("Fertig.")).toBeVisible();
  await expect(dialog).toHaveAccessibleName("Entwürfe erstellt");
  await expect
    .poll(() => page.evaluate(() => document.activeElement?.textContent))
    .toBe("Fertig.");
  expect(actions).toHaveLength(2);
  for (const name of ["Katrin Becker", "Elif Yılmaz"]) {
    await expect(dialog.getByRole("region", { name })).toContainText(
      "Der Entwurf liegt in sevDesk.",
    );
  }

  // The page was read again behind the dialog and the outcomes stayed. The modal dialog hides the page from the
  // accessibility tree (`aria-hidden`), so the page is read by its text here, and by role once the dialog closed.
  await expect(page.locator("main")).toContainText("1 bereit · 40,00 €");
  await expect(dialog.getByText("Der Entwurf liegt in sevDesk.")).toHaveCount(
    2,
  );
  await dialog.getByRole("button", { name: "Schließen" }).last().click();
  await expect(dialog).toHaveCount(0);
  await expect(trigger).toBeFocused();
  // The created blocks left "Bereit" (Katrin Becker's blocked BuT block stays), the skipped one stayed.
  await expect(
    ready(page).getByRole("region", { name: "Paul Neumann" }),
  ).toBeVisible();
  await expect(
    ready(page).getByRole("region", { name: "Elif Yılmaz" }),
  ).toHaveCount(0);
  await expect(
    ready(page).getByRole("region", { name: "Katrin Becker" }),
  ).toHaveCount(1);

  expect(problems).toEqual([]);
});

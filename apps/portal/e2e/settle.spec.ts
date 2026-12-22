import { expect, test, type Page, type Request } from "@playwright/test";

import { adminAccount } from "@knotum/api-client/stub/fixtures";

import { collectProblems, logIn } from "./helpers";

const ready = (page: Page) =>
  page.getByRole("region", { name: "Bereit", exact: true });
const block = (page: Page, name: string) =>
  ready(page).getByRole("region", { name });

/** The server actions the page sends from now on, counted in the browser (see `check-create.spec.ts`). */
function actionsFrom(page: Page): Request[] {
  const sent: Request[] = [];
  page.on("request", (request) => {
    if (request.method() === "POST" && request.headers()["next-action"]) {
      sent.push(request);
    }
  });
  return sent;
}

/**
 * Confirms "Mit Vorkasse verrechnen" on `name`'s block: the outcome stays in the dialog while the page is read again
 * and the block leaves "Bereit"; closing it puts focus on "Bereit".
 */
async function settle(page: Page, name: string) {
  await block(page, name)
    .getByRole("button", { name: "Mit Vorkasse verrechnen" })
    .click();
  const dialog = page.getByRole("dialog", { name: "Mit Vorkasse verrechnen" });
  await expect(dialog).toContainText(name);
  const actions = actionsFrom(page);
  await dialog.getByRole("button", { name: "Verrechnen" }).dblclick();
  await expect(dialog.getByText("Mit Vorkasse verrechnet.")).toBeVisible();
  expect(actions).toHaveLength(1);
  // The modal dialog hides the page from the accessibility tree (`aria-hidden`): the page is read by its text
  // while it is open, and by role once it closed.
  await expect(page.locator("main")).not.toContainText(name);
  await dialog.getByRole("button", { name: "Schließen" }).click();
  await expect(dialog).toHaveCount(0);
  await expect(block(page, name)).toHaveCount(0);
  await expect(
    ready(page).getByRole("heading", { name: "Bereit", exact: true }),
  ).toBeFocused();
}

// L11's prepaid part on the page (docs/specs/admin-app.md, L11), against the stub: a prepaid block with enough
// credit and one with too little, which the API settles all the same. The request with the account only and each
// outcome in its own words are the logic's and the component's (docs/testing.md, "Recordings"). The stub keeps a
// login's settles, so the next test starts from the fixtures.
test("“Mit Vorkasse verrechnen” is offered only on prepaid blocks, settles once per click, and the block leaves “Bereit” while the outcome stays", async ({
  page,
}) => {
  const problems = await collectProblems(page);
  await logIn(page, adminAccount);

  // Only a prepaid block offers it: not a BuT block, not an invoice block.
  for (const name of ["Landratsamt Musterkreis", "Elif Yılmaz"]) {
    await expect(
      block(page, name).getByRole("button", {
        name: "Mit Vorkasse verrechnen",
      }),
    ).toHaveCount(0);
  }

  // The confirmation starts on "Abbrechen"; Escape closes it and returns focus to the button, nothing is settled.
  const trigger = block(page, "Petra Schulz").getByRole("button", {
    name: "Mit Vorkasse verrechnen",
  });
  await trigger.click();
  const dialog = page.getByRole("dialog", { name: "Mit Vorkasse verrechnen" });
  await expect(dialog.getByRole("button", { name: "Abbrechen" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(trigger).toBeFocused();
  await expect(block(page, "Petra Schulz")).toBeVisible();

  // Enough credit, then too little: the API charges either, the second leaving a negative balance.
  await settle(page, "Petra Schulz");
  await settle(page, "Monika Fischer");
  // Blocked blocks count in neither the header nor the aside.
  await expect(page.getByRole("main")).toContainText("3 bereit · 205,00 €");

  // A reload keeps it: the API charged the lessons, not the page.
  await page.reload();
  await expect(ready(page)).toBeVisible();
  for (const name of ["Petra Schulz", "Monika Fischer"]) {
    await expect(block(page, name)).toHaveCount(0);
  }

  expect(problems).toEqual([]);
});

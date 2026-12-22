import { expect, test, type Locator, type Page } from "@playwright/test";

import { adminAccount } from "@knotum/api-client/stub/fixtures";

import { collectProblems, logIn } from "./helpers";

const ready = (page: Page) =>
  page.getByRole("region", { name: "Bereit", exact: true });
const deferred = (page: Page) =>
  page.getByRole("region", { name: "Zurückgestellt", exact: true });
const elif = (region: Locator) =>
  region.getByRole("region", { name: "Elif Yılmaz" });

/**
 * Defers Elif Yılmaz's block with `pick`, which returns the day it chose as the page shows it, and checks the block
 * moved to "Zurückgestellt" until that day.
 */
async function defer(page: Page, pick: (popover: Locator) => Promise<string>) {
  await elif(ready(page))
    .getByRole("button", { name: "Zurückstellen" })
    .click();
  const popover = page.getByRole("dialog", { name: "Zurückstellen bis" });
  const day = await pick(popover);
  await expect(elif(ready(page))).toHaveCount(0);
  await expect(elif(deferred(page))).toContainText(day);
  await expect(page.getByRole("main")).toContainText("2 bereit · 145,00 €");
  await expect(
    ready(page).getByRole("heading", { name: "Bereit", exact: true }),
  ).toBeFocused();
}

/**
 * Brings the deferred block back with "Jetzt abrechnen". After a reload the server's HTML shows the button free, and
 * hydration then holds the page's writes for half a second (`HoldWritesOnAppear`): a click that falls into the hold
 * sends nothing, as it does for a visitor, so it is made again while the block is still there.
 */
async function release(page: Page) {
  const button = elif(deferred(page)).getByRole("button", {
    name: "Jetzt abrechnen",
  });
  await expect(async () => {
    if (await button.count()) await button.click({ timeout: 1000 });
    await expect(elif(deferred(page))).toHaveCount(0, { timeout: 2000 });
  }).toPass();
  await expect(elif(ready(page))).toBeVisible();
  await expect(page.getByRole("main")).toContainText("3 bereit · 205,00 €");
}

// L7 on the page (docs/specs/admin-app.md, L7), against the stub: defer each way, then "Jetzt abrechnen", and a
// reload keeps the deferral. Which choices a day offers, the day each sends and each outcome in its own words are
// the logic's and the component's (docs/testing.md, "Lesson writes"). The stub keeps a login's deferrals, so the
// next test starts from the fixtures.
test("a block deferred each way moves to “Zurückgestellt”, a reload keeps it, “Jetzt abrechnen” brings it back", async ({
  page,
}) => {
  const problems = await collectProblems(page);
  await logIn(page, adminAccount);

  // A block without a payer offers no deferral.
  await expect(
    ready(page)
      .getByRole("region", { name: "Nora Klein" })
      .getByRole("button", { name: "Zurückstellen" }),
  ).toHaveCount(0);

  // The popover by keyboard: focus moves to its choices, and a second Enter chooses none (Escape's return of focus is
  // the widget's test).
  const trigger = elif(ready(page)).getByRole("button", {
    name: "Zurückstellen",
  });
  await trigger.press("Enter");
  const popover = page.getByRole("dialog", { name: "Zurückstellen bis" });
  await expect(
    popover.getByRole("list", { name: "Zurückstellen bis" }),
  ).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(popover.getByRole("status")).toBeEmpty();
  // The fixed choices the day offers: the week's and the month's end only before their day.
  const offered: string[] = [];
  for (const name of [
    "Bis zum nächsten Termin",
    "Bis Ende der Woche",
    "Bis Monatsende",
  ])
    if (await popover.getByRole("button", { name }).count()) offered.push(name);
  await page.keyboard.press("Escape");
  await expect(popover).toBeHidden();

  // Each of them, then a date.
  for (const name of offered) {
    await defer(page, async (opened) => {
      const option = opened.getByRole("button", { name });
      const day = await option.locator("span").last().innerText();
      await option.click();
      return day;
    });
    await release(page);
  }

  await defer(page, async (opened) => {
    const field = opened.getByLabel("Datum wählen");
    const earliest = (await field.getAttribute("min"))!;
    await field.fill(earliest);
    await opened.getByRole("button", { name: "Bis zu diesem Tag" }).click();
    const [, month, day] = earliest.split("-");
    return `${day}.${month}.`;
  });

  // A reload keeps a deferral: the API holds it, not the page.
  await page.reload();
  await expect(elif(deferred(page))).toBeVisible();
  await expect(elif(ready(page))).toHaveCount(0);
  await release(page);

  expect(problems).toEqual([]);
});

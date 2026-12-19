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
 * Defers Elif Yılmaz's block with `pick`, which returns the day it chose as the page shows it, checks the block moved
 * to "Zurückgestellt" until that day, then brings it back with "Jetzt abrechnen".
 */
async function deferAndRelease(
  page: Page,
  pick: (popover: Locator) => Promise<string>,
) {
  await elif(ready(page))
    .getByRole("button", { name: "Zurückstellen" })
    .click();
  const popover = page.getByRole("dialog", { name: "Zurückstellen bis" });
  const day = await pick(popover);
  await expect(elif(ready(page))).toHaveCount(0);
  await expect(elif(deferred(page))).toContainText(day);
  await expect(page.getByRole("main")).toContainText("1 bereit · 105,00 €");
  await expect(
    ready(page).getByRole("heading", { name: "Bereit", exact: true }),
  ).toBeFocused();

  await elif(deferred(page))
    .getByRole("button", { name: "Jetzt abrechnen" })
    .click();
  await expect(elif(deferred(page))).toHaveCount(0);
  await expect(elif(ready(page))).toBeVisible();
  await expect(page.getByRole("main")).toContainText("2 bereit · 165,00 €");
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

  // The popover: focus on its first choice once it is open (Escape's return of focus is the widget's test).
  const trigger = elif(ready(page)).getByRole("button", {
    name: "Zurückstellen",
  });
  await trigger.click();
  const popover = page.getByRole("dialog", { name: "Zurückstellen bis" });
  await expect(
    popover.getByRole("button", { name: /^Bis zum nächsten Termin/ }),
  ).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(popover).toBeHidden();

  // Each fixed choice the day offers (the week's and the month's end only before their day), then a date.
  for (const name of [
    "Bis zum nächsten Termin",
    "Bis Ende der Woche",
    "Bis Monatsende",
  ]) {
    await trigger.click();
    await expect(popover).toBeVisible();
    const choice = popover.getByRole("button", {
      name: new RegExp(`^${name}`),
    });
    const offered = (await choice.count()) > 0;
    await page.keyboard.press("Escape");
    await expect(popover).toBeHidden();
    if (!offered) continue;
    await deferAndRelease(page, async (opened) => {
      const option = opened.getByRole("button", {
        name: new RegExp(`^${name}`),
      });
      const day = await option.locator("span").last().innerText();
      await option.click();
      return day;
    });
  }

  await deferAndRelease(page, async (opened) => {
    const field = opened.getByLabel("Datum wählen");
    const earliest = (await field.getAttribute("min"))!;
    await field.fill(earliest);
    await opened.getByRole("button", { name: "Bis zu diesem Tag" }).click();
    const [, month, day] = earliest.split("-");
    return `${day}.${month}.`;
  });

  // A reload keeps a deferral: the API holds it, not the page.
  await trigger.click();
  await popover
    .getByRole("button", { name: /^Bis zum nächsten Termin/ })
    .click();
  await expect(elif(deferred(page))).toBeVisible();
  await page.reload();
  await expect(elif(deferred(page))).toBeVisible();
  await expect(elif(ready(page))).toHaveCount(0);

  expect(problems).toEqual([]);
});

import { expect, test, type Page } from "@playwright/test";

import { adminAccount } from "@knotum/api-client/stub/fixtures";

import { collectProblems, logIn } from "./helpers";

/** L12 against the stub's subjects (docs/specs/admin-app.md, L12, Check). */
const subject = (page: Page, name: string) =>
  page.getByRole("listitem", { name });

test("a subject linked to its part is offered for a lesson at once, without a reload of the app", async ({
  page,
}) => {
  const problems = await collectProblems(page);
  await logIn(page, adminAccount);
  await page.getByRole("link", { name: "Fächer" }).click();
  await expect(page.getByRole("heading", { name: "Fächer" })).toBeVisible();

  const latein = subject(page, "Latein");
  await expect(latein).toContainText("Ohne sevDesk-Artikel");
  await latein.getByRole("button", { name: "Verknüpfen" }).click();
  await expect(
    latein.getByRole("button", { name: "Speichern" }),
  ).toBeDisabled();
  await latein.getByRole("combobox", { name: "sevDesk-Artikel" }).click();
  await page.getByRole("option", { name: "Nachhilfe Latein" }).click();
  await latein.getByRole("button", { name: "Speichern" }).click();
  await expect(latein).toContainText("Nachhilfe Latein");
  await expect(latein.getByRole("form")).toHaveCount(0);

  await page.getByRole("link", { name: "Abrechnen" }).click();
  await page.getByRole("button", { name: "Termin eintragen" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(
    page.getByRole("dialog").getByRole("radio", { name: "Latein" }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);

  await page.getByRole("link", { name: "Fächer" }).click();
  await latein.getByRole("button", { name: "Trennen" }).click();
  await latein.getByRole("button", { name: "Wirklich trennen" }).click();
  await expect(latein).toContainText("Ohne sevDesk-Artikel");
  expect(problems).toEqual([]);
});

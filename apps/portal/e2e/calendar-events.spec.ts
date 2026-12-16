import { expect, test, type Page } from "@playwright/test";

import { adminAccount } from "@knotum/api-client/stub/fixtures";

import { collectProblems, logIn, resetStub } from "./helpers";

/** L10's region on A2, against the stub's occurrences (docs/specs/admin-app.md, L10, Check). */
const region = (page: Page) =>
  page.getByRole("region", { name: "Aus dem Kalender" });
const row = (page: Page, text: string) =>
  region(page).getByRole("listitem").filter({ hasText: text });

test.beforeEach(async ({ request }) => {
  await resetStub(request);
});

test("the region lists an unmatched name, a changed, a vanished and a tentative occurrence with their marks", async ({
  page,
}) => {
  const problems = await collectProblems(page);
  await logIn(page, adminAccount);

  await expect(region(page).getByRole("listitem")).toHaveCount(5);
  await expect(row(page, "Mia S.")).toContainText("Name unbekannt");
  await expect(row(page, "Becker")).toContainText("Name mehrdeutig");
  await expect(row(page, "Nora Klein")).toContainText("Geändert");
  await expect(row(page, "Elif Yılmaz")).toContainText("Verschwunden");
  await expect(row(page, "Tim Hoffmann")).toContainText("Mit Vorbehalt");

  // An occurrence with a lesson is acknowledged, never assigned again.
  const withLesson = row(page, "Nora Klein");
  await expect(
    withLesson.getByRole("button", { name: "Gesehen" }),
  ).toBeVisible();
  await expect(
    withLesson.getByRole("button", { name: "Zuordnen" }),
  ).toHaveCount(0);
  expect(problems).toEqual([]);
});

test("a refused assign stays on its row; an assigned, a dismissed and an acknowledged occurrence leave after the API's answer", async ({
  page,
}) => {
  const problems = await collectProblems(page);
  await logIn(page, adminAccount);

  const ambiguous = row(page, "Becker");
  await ambiguous.getByRole("button", { name: "Zuordnen" }).click();
  await expect(ambiguous.getByLabel("Fach")).toHaveValue("Physik");
  await expect(ambiguous.getByLabel("Minuten")).toHaveValue("90");
  const chooseStudent = async (name: string) => {
    await ambiguous.getByRole("combobox", { name: "Schüler" }).click();
    await page.getByRole("option", { name }).click();
  };

  // Lea has a lesson at that start already: the API refuses, the row says so and stays.
  await chooseStudent("Lea Becker");
  await ambiguous.getByRole("button", { name: "Termin anlegen" }).click();
  await expect(ambiguous.getByRole("alert")).toHaveText(
    "Der Schüler hat zu dieser Zeit schon einen Termin.",
  );

  await chooseStudent("Jonas Becker");
  await ambiguous.getByRole("button", { name: "Termin anlegen" }).click();
  await expect(ambiguous).toHaveCount(0);

  const unmatched = row(page, "Mia S.");
  await unmatched.getByRole("button", { name: "Ausblenden" }).click();
  await unmatched.getByRole("button", { name: "Wirklich ausblenden" }).click();
  await expect(unmatched).toHaveCount(0);

  const changed = row(page, "Nora Klein");
  await changed.getByRole("button", { name: "Gesehen" }).click();
  await expect(changed).toHaveCount(0);

  await expect(region(page).getByRole("listitem")).toHaveCount(2);
  expect(problems).toEqual([]);
});

import { expect, test, type Page } from "@playwright/test";

import { adminAccount } from "@knotum/api-client/stub/fixtures";

import { collectProblems, logIn } from "./helpers";

/** L10's region on A2, against the stub's occurrences (docs/specs/admin-app.md, L10, Check). */
const region = (page: Page) =>
  page.getByRole("region", { name: "Aus dem Kalender" });
const row = (page: Page, text: string) =>
  region(page).getByRole("listitem").filter({ hasText: text });

// Each login gets its own copy of the stub's data, so this test starts from the fixtures on every run.
test('a refused assign stays on its row; an assigned, a dismissed and an acknowledged occurrence leave after the API\'s answer, and the assigned one waits in "Noch nicht bestätigt"', async ({
  page,
}) => {
  const problems = await collectProblems(page);
  await logIn(page, adminAccount);

  const ambiguous = row(page, "Becker");
  await ambiguous.getByRole("button", { name: "Zuordnen" }).click();
  await expect(ambiguous.getByLabel("Fach")).toHaveValue("Physik");
  // The minutes the API measured on the appointment; no alias for a name two students share.
  await expect(ambiguous.getByLabel("Minuten")).toHaveValue("90");
  await expect(ambiguous.getByRole("checkbox")).toHaveCount(0);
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
  await expect(
    ambiguous.getByRole("button", { name: "Termin anlegen" }),
  ).toBeFocused();

  // What was chosen stays for the correction.
  await expect(
    ambiguous.getByRole("combobox", { name: "Schüler" }),
  ).toContainText("Lea Becker");

  await chooseStudent("Jonas Becker");
  await ambiguous.getByRole("button", { name: "Termin anlegen" }).click();
  await expect(ambiguous).toHaveCount(0);
  // The lesson the API created has ended and nobody confirmed it: L1's region lists it.
  const assigned = page
    .getByRole("region", { name: "Noch nicht bestätigt" })
    .getByRole("listitem")
    .filter({ hasText: "Jonas Becker" })
    .filter({ hasText: "Fr., 04.12." });
  await expect(assigned).toContainText("15:00–16:30");

  const unmatched = row(page, "Mia S.");
  await unmatched.getByRole("button", { name: "Ausblenden" }).click();
  await unmatched.getByRole("button", { name: "Wirklich ausblenden" }).click();
  await expect(unmatched).toHaveCount(0);

  const changed = row(page, "Nora Klein");
  await changed.getByRole("button", { name: "Gesehen" }).click();
  await expect(changed).toHaveCount(0);
  // Focus stays in the list, on a row.
  await expect(region(page).locator("li:focus")).toHaveCount(1);

  // What still differs from its lesson stays, each with what the calendar says.
  await expect(region(page).getByRole("listitem")).toHaveCount(3);
  await expect(row(page, "Elif Yılmaz")).toContainText("Verschwunden");
  await expect(row(page, "Mia Wagner")).toContainText("Abgesagt");
  expect(problems).toEqual([]);
});

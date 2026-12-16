import { expect, test } from "@playwright/test";

import { adminAccount } from "@knotum/api-client/stub/fixtures";

import { collectProblems, logIn } from "./helpers";

// Each login gets its own copy of the stub's lessons, so this test starts from the fixtures on every run.
test("not-confirmed lessons: each outcome confirms its row, the marks show, a refusal stays on its row", async ({
  page,
}) => {
  const problems = await collectProblems(page);
  await logIn(page, adminAccount);

  const region = page.getByRole("region", { name: "Noch nicht bestätigt" });
  const count = region.locator("h2 + span");
  const row = (name: string) =>
    region.getByRole("listitem").filter({ hasText: name });
  await expect(region.getByRole("listitem")).toHaveCount(6);
  await expect(count).toHaveText("6");
  await expect(row("Lea Becker")).toContainText("Mo., 07.12.");
  await expect(row("Lea Becker")).toContainText("16:00–17:30");
  await expect(row("Elif Yılmaz")).toContainText("Abgesagt");
  await expect(row("Tim Hoffmann")).toContainText("Nicht mehr im Kalender");
  await expect(row("Mia Wagner")).toContainText("Im Kalender geändert");

  // "Gehalten" with 45 minutes instead of the planned 90: the row leaves once the API confirmed.
  const lea = row("Lea Becker");
  await lea.getByRole("radio", { name: "45", exact: true }).click();
  await expect(
    lea.getByRole("radio", { name: "45", exact: true }),
  ).toBeChecked();
  await lea.getByRole("button", { name: "Gehalten" }).click();
  await expect(lea).toHaveCount(0);
  await expect(count).toHaveText("5");

  await row("Jonas Becker")
    .getByRole("button", { name: "Ausgefallen" })
    .click();
  await expect(row("Jonas Becker")).toHaveCount(0);

  // The imported cancellation, recorded as a family's late one.
  await row("Elif Yılmaz")
    .getByRole("button", { name: "Absage < 24 h" })
    .click();
  await expect(row("Elif Yılmaz")).toHaveCount(0);
  await expect(count).toHaveText("3");

  // The API refuses: its message shows on the row, which stays.
  const noah = row("Noah Klein");
  await noah.getByRole("button", { name: "Gehalten" }).click();
  await expect(noah.getByRole("alert")).toHaveText(
    "Dieser Termin steht schon auf einer Rechnung und lässt sich nicht mehr ändern.",
  );
  await expect(noah).toHaveCount(1);
  await expect(count).toHaveText("3");

  expect(problems).toEqual([]);
});

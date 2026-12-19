import {
  expect,
  test,
  type APIRequestContext,
  type Locator,
  type Page,
} from "@playwright/test";

import type { components } from "@knotum/api-client";
import { adminAccount } from "@knotum/api-client/stub/fixtures";

import { collectProblems, logIn, STUB_PORT } from "./helpers";

type Lesson = components["schemas"]["LessonResponse"];

/** The lessons as the stub's writes stored them (a stub-only route, not the contract). */
async function storedLessons(request: APIRequestContext): Promise<Lesson[]> {
  const response = await request.get(
    `http://127.0.0.1:${STUB_PORT}/__stub/stored-lessons`,
  );
  return response.json();
}

/** Opens the popover "Termin bearbeiten" from the trigger whose name matches `row`. */
async function openPopover(page: Page, row: RegExp): Promise<Locator> {
  await page.getByRole("button", { name: row }).click();
  const popover = page.getByRole("dialog", { name: "Termin bearbeiten" });
  await expect(popover).toBeVisible();
  return popover;
}

/** The amounts of a block's rows, in order. */
const amounts = (block: Locator) =>
  block.getByRole("row").getByRole("cell").filter({ hasText: "€" });

// L2's check against the stub (docs/specs/admin-app.md, L2). Each login gets its own copy of the lessons and blocks.
test("a ready row: Escape and “Abbrechen” send nothing; start, duration and rate save as one change, and the row shows the API's amount", async ({
  page,
  request,
}) => {
  const problems = await collectProblems(page);
  await logIn(page, adminAccount);
  const block = page
    .getByRole("region", { name: "Bereit", exact: true })
    .getByRole("region", { name: "Elif Yılmaz" });
  await expect(amounts(block)).toHaveText(["30,00 €", "30,00 €"]);
  const row = /^Termin bearbeiten: Elif Yılmaz, Mo\., 07\.12\./;
  const storedBefore = (await storedLessons(request)).length;

  // Escape closes it and returns focus to the row's trigger.
  let popover = await openPopover(page, row);
  await expect(popover).toContainText("Elif Yılmaz · geplant Mo., 07.12.");
  await expect(popover.getByLabel("Betrag")).toHaveText("30,00 €");
  await popover.getByLabel("Datum").focus();
  await page.keyboard.press("Escape");
  await expect(popover).toBeHidden();
  await expect(page.getByRole("button", { name: row })).toBeFocused();

  // An unsaved change shows the quote's amount; "Abbrechen" drops it.
  popover = await openPopover(page, row);
  await popover.getByRole("radio", { name: "60", exact: true }).click();
  await popover.getByLabel("Eigener Satz").fill("48");
  await popover.getByLabel("Beginn").fill("11:00");
  await expect(popover.getByLabel("Ende")).toHaveText("12:00");
  await expect(popover.getByLabel("Betrag")).toHaveText("48,00 €");
  await popover.getByRole("button", { name: "Abbrechen" }).click();
  await expect(popover).toBeHidden();
  await expect(amounts(block)).toHaveText(["30,00 €", "30,00 €"]);
  expect(await storedLessons(request)).toHaveLength(storedBefore);

  // Each opening starts from the lesson; "Speichern" sends the change and the row shows the API's amount.
  popover = await openPopover(page, row);
  await expect(popover.getByLabel("Beginn")).toHaveValue("10:00");
  await popover.getByRole("radio", { name: "60", exact: true }).click();
  await popover.getByLabel("Eigener Satz").fill("48");
  await popover.getByLabel("Beginn").fill("11:00");
  await popover.getByRole("button", { name: "Speichern" }).click();
  await expect(popover).toBeHidden();
  await expect(amounts(block)).toHaveText(["48,00 €", "30,00 €"]);
  await expect(block).toContainText("11:00–12:00");
  await expect(block).toContainText("Summe 78,00 €");

  const stored = (await storedLessons(request)).at(-1);
  expect(stored).toMatchObject({
    student_name: "Elif Yılmaz",
    starts_at: "2026-12-07T10:00:00.000Z",
    minutes: 60,
    own_rate_cents_per_hour: 4800,
    amount_cents: 4800,
    status: "held",
  });
  expect(problems).toEqual([]);
});

test("a not-confirmed row: a new duration saves and the row stays unconfirmed, with no “Neu ermitteln”; a charged lesson shows the refusal", async ({
  page,
  request,
}) => {
  const problems = await collectProblems(page);
  await logIn(page, adminAccount);
  const region = page.getByRole("region", { name: "Noch nicht bestätigt" });
  const count = region.getByRole("status");
  await expect(count).toHaveText("7");

  const jonas = region
    .getByRole("listitem")
    .filter({ hasText: "Jonas Becker" });
  let popover = await openPopover(
    page,
    /^Termin bearbeiten: Di\., 08\.12\..*Jonas Becker/,
  );
  await expect(
    popover.getByRole("button", { name: "Zahler neu ermitteln" }),
  ).toHaveCount(0);
  await popover.getByRole("radio", { name: "90", exact: true }).click();
  await popover.getByRole("button", { name: "Speichern" }).click();
  await expect(popover).toBeHidden();
  // A PATCH without a status confirms nothing: the row stays, with the new minutes.
  await expect(jonas.getByRole("radio", { checked: true })).toHaveText(
    "90 Min.",
  );
  await expect(count).toHaveText("7");
  expect((await storedLessons(request)).at(-1)).toMatchObject({
    student_name: "Jonas Becker",
    minutes: 90,
    status: "planned",
    confirmed_at: null,
  });

  // The API refuses every write to this lesson as charged meanwhile: the popover stays with the message.
  popover = await openPopover(page, /^Termin bearbeiten: .*Noah Klein/);
  await popover.getByRole("radio", { name: "45", exact: true }).click();
  await popover.getByRole("button", { name: "Speichern" }).click();
  await expect(popover.getByRole("alert")).toHaveText(
    "Dieser Termin steht schon auf einer Rechnung und lässt sich nicht mehr ändern.",
  );
  await expect(popover).toBeVisible();
  expect(problems).toEqual([]);
});

test("“Neu ermitteln” moves a lesson to the payer the CRM names now; a student with two payers stays blocked", async ({
  page,
}) => {
  const problems = await collectProblems(page);
  await logIn(page, adminAccount);
  const ready = page.getByRole("region", { name: "Bereit", exact: true });
  const family = ready.getByRole("region", { name: "Katrin Becker" }).first();
  await expect(amounts(family)).toHaveCount(2);

  let popover = await openPopover(
    page,
    /^Termin bearbeiten: Lea Becker, Mi\., 02\.12\., 17:30/,
  );
  await popover.getByRole("button", { name: "Zahler neu ermitteln" }).click();
  await expect(ready.getByRole("region", { name: "Lea Becker" })).toHaveCount(
    0,
  );
  await expect(amounts(family)).toHaveCount(3);
  await expect(family).toContainText("Summe 145,00 €");

  const nora = ready.getByRole("region", { name: "Nora Klein" });
  popover = await openPopover(page, /^Termin bearbeiten: Nora Klein/);
  await popover.getByRole("button", { name: "Zahler neu ermitteln" }).click();
  await expect(popover.getByRole("alert")).toHaveText(
    "Für diesen Schüler zahlen weiterhin mehrere. Der Termin bleibt ohne Zahler.",
  );
  await expect(nora).toContainText("Mehrere Zahler");
  await expect(nora).toContainText("Kein Zahler hinterlegt");
  expect(problems).toEqual([]);
});

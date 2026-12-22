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

/** The lesson as the stub's last write stored it (a stub-only route, not the contract). */
async function lastStored(request: APIRequestContext): Promise<Lesson> {
  const response = await request.get(
    `http://127.0.0.1:${STUB_PORT}/__stub/stored-lessons`,
  );
  return ((await response.json()) as Lesson[]).at(-1)!;
}

/** Opens the popover of the row whose trigger matches `row`, then B4 from it. */
async function openB4(page: Page, row: RegExp): Promise<Locator> {
  await page.getByRole("button", { name: row }).click();
  const popover = page.getByRole("dialog", { name: "Termin bearbeiten" });
  await popover.getByRole("button", { name: "Absage eintragen" }).click();
  await expect(popover).toBeHidden();
  const dialog = page.getByRole("dialog", { name: "Absage eintragen" });
  await expect(dialog).toBeVisible();
  return dialog;
}

/**
 * Sends B4, whose outcome stays until "Schließen" while the page is read again behind it, and closes it: Radix hides
 * the page from assistive technology while it is open.
 */
async function save(dialog: Locator) {
  await dialog.getByRole("button", { name: "Absage speichern" }).click();
  await expect(dialog.getByText("Absage gespeichert.")).toBeVisible();
  await dialog.getByRole("button", { name: "Schließen" }).last().click();
  await expect(dialog).toBeHidden();
}

const checked = (dialog: Locator, name: string) =>
  expect(dialog.getByRole("radio", { name, exact: true })).toHaveAttribute(
    "aria-checked",
    "true",
  );

// L6's check against the stub (docs/specs/admin-app.md, L6). Each login gets its own copy of the lessons and blocks.
test("a block row: a family cancelling 21 hours before is “verspätet” and “Berechnen” as the API suggests; “Kulanz” takes the row out", async ({
  page,
  request,
}) => {
  const problems = await collectProblems(page);
  await logIn(page, adminAccount);
  const block = page
    .getByRole("region", { name: "Bereit", exact: true })
    .getByRole("region", { name: "Elif Yılmaz" });

  // Elif Yılmaz's Monday lesson starts at 10:00; 13:00 the day before is 21 hours earlier.
  let dialog = await openB4(
    page,
    /^Termin bearbeiten: Elif Yılmaz ?, Mo\., 07\.12\./,
  );
  await expect(
    dialog.getByRole("radio", { name: "Familie sagt ab" }),
  ).toHaveAttribute("aria-checked", "true");
  await dialog.getByLabel("Abgesagt am").fill("2026-12-06T13:00");
  await expect(dialog.getByRole("status").first()).toContainText(
    "21 Stunden vorher",
  );
  await expect(dialog.getByRole("status").first()).toContainText("unter 24 h");
  await checked(dialog, "verspätet");
  await checked(dialog, "Berechnen");
  await expect(
    dialog.getByRole("radio", { name: "Berechnen", exact: true }),
  ).toContainText("30,00 €");
  await dialog.getByRole("radio", { name: "Kulanz – nicht berechnen" }).click();
  await save(dialog);
  await expect(
    block.getByRole("row").filter({ hasText: "Mo., 07.12." }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("heading", { name: "Bereit", exact: true }),
  ).toBeFocused();
  expect(await lastStored(request)).toMatchObject({
    student_name: "Elif Yılmaz",
    status: "cancelled",
    billable: false,
    cancellation: {
      kind: "family",
      cancelled_at: "2026-12-06T12:00:00.000Z",
      channel: null,
      reason: null,
    },
  });

  // Billed with "Notfall": the row stays, as a late cancellation; re-opened, B4 starts from the stored values, and a
  // channel added keeps the reason.
  dialog = await openB4(
    page,
    /^Termin bearbeiten: Elif Yılmaz ?, Di\., 08\.12\./,
  );
  await dialog.getByLabel("Abgesagt am").fill("2026-12-07T13:00");
  await checked(dialog, "Berechnen");
  await dialog.getByRole("button", { name: "Notfall" }).click();
  await save(dialog);
  await expect(block).toContainText("Absage < 24 h");
  dialog = await openB4(
    page,
    /^Termin bearbeiten: Elif Yılmaz ?, Di\., 08\.12\./,
  );
  await expect(dialog.getByLabel("Abgesagt am")).toHaveValue(
    "2026-12-07T13:00",
  );
  await expect(dialog.getByRole("button", { name: "Notfall" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await dialog.getByRole("button", { name: "Telefon" }).click();
  await save(dialog);
  expect(await lastStored(request)).toMatchObject({
    student_name: "Elif Yılmaz",
    status: "cancelled",
    billable: true,
    cancellation: { kind: "family", channel: "phone", reason: "emergency" },
  });
  expect(problems).toEqual([]);
});

test("not-confirmed rows: in time, “Ich sage ab” and “Nicht erschienen” each confirm the lesson, with no reason where none is taken", async ({
  page,
  request,
}) => {
  const problems = await collectProblems(page);
  await logIn(page, adminAccount);
  const region = page.getByRole("region", { name: "Noch nicht bestätigt" });
  const count = region.getByRole("status");
  await expect(count).toHaveText("7");

  // A family cancelling three days ahead: "rechtzeitig", no "Abrechnung" and no "Grund".
  let dialog = await openB4(
    page,
    /^Termin bearbeiten: Mo\., 07\.12\..*Lea Becker/,
  );
  await dialog.getByLabel("Abgesagt am").fill("2026-12-04T09:00");
  await expect(dialog.getByRole("status").first()).toContainText(
    "3 Tage vorher",
  );
  await checked(dialog, "rechtzeitig");
  await expect(dialog.getByText("Abrechnung")).toHaveCount(0);
  await expect(dialog.getByText("Grund")).toHaveCount(0);
  await dialog.getByRole("button", { name: "WhatsApp" }).click();
  await save(dialog);
  await expect(count).toHaveText("6");
  await expect(
    region.getByRole("heading", { name: "Noch nicht bestätigt" }),
  ).toBeFocused();
  expect(await lastStored(request)).toMatchObject({
    student_name: "Lea Becker",
    status: "not_held",
    billable: false,
    cancellation: { kind: "family", channel: "whatsapp", reason: null },
  });

  // "Ich sage ab": a time and a channel, never billed, no reason.
  dialog = await openB4(page, /^Termin bearbeiten: Mo\., 07\.12\..*Mia Wagner/);
  await dialog.getByRole("radio", { name: "Ich sage ab" }).click();
  await dialog.getByLabel("Abgesagt am").fill("2026-12-07T08:00");
  await dialog.getByRole("button", { name: "Telefon" }).click();
  await expect(dialog.getByText("Abrechnung")).toHaveCount(0);
  await expect(dialog.getByText("Grund")).toHaveCount(0);
  await save(dialog);
  await expect(count).toHaveText("5");
  expect(await lastStored(request)).toMatchObject({
    student_name: "Mia Wagner",
    status: "not_held",
    billable: false,
    cancellation: { kind: "maintainer", channel: "phone" },
  });

  // "Nicht erschienen": no time and no channel; billed as the API suggests, with "Notfall".
  dialog = await openB4(
    page,
    /^Termin bearbeiten: Di\., 08\.12\..*Jonas Becker/,
  );
  await dialog.getByRole("radio", { name: "Nicht erschienen" }).click();
  await expect(dialog.getByLabel("Abgesagt am")).toHaveCount(0);
  await expect(dialog.getByRole("button", { name: "WhatsApp" })).toHaveCount(0);
  await checked(dialog, "Berechnen");
  await dialog.getByRole("button", { name: "Notfall" }).click();
  await save(dialog);
  await expect(count).toHaveText("4");
  expect(await lastStored(request)).toMatchObject({
    student_name: "Jonas Becker",
    status: "cancelled",
    billable: true,
    cancellation: {
      kind: "no_show",
      cancelled_at: null,
      channel: null,
      reason: "emergency",
    },
  });
  expect(problems).toEqual([]);
});

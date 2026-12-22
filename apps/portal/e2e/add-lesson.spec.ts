import {
  expect,
  test,
  type APIRequestContext,
  type Locator,
  type Page,
} from "@playwright/test";

import type { components } from "@knotum/api-client";
import {
  adminAccount,
  notConfirmedLessons,
  students,
} from "@knotum/api-client/stub/fixtures";

import { collectProblems, logIn, STUB_PORT } from "./helpers";

type Lesson = components["schemas"]["LessonResponse"];

/**
 * The lessons the dialog's creates stored (a stub-only route, not the contract). It lists every login's writes, so
 * what other specs write is left out: confirmed fixtures, and lessons assigned from the calendar.
 */
async function createdLessons(request: APIRequestContext): Promise<Lesson[]> {
  const response = await request.get(
    `http://127.0.0.1:${STUB_PORT}/__stub/stored-lessons`,
  );
  const fixtures = new Set<string>(notConfirmedLessons.map(({ id }) => id));
  return ((await response.json()) as Lesson[]).filter(
    ({ id, calendar_state }) => calendar_state === "none" && !fixtures.has(id),
  );
}

/** A lesson that has not happened yet, whenever the test runs. */
const FUTURE = "2099-12-08";

async function open(page: Page): Promise<Locator> {
  await page.getByRole("button", { name: "Termin eintragen" }).click();
  const dialog = page.getByRole("dialog", { name: "Termin eintragen" });
  await expect(dialog).toBeVisible();
  return dialog;
}

/** Student, subject, day and time; the duration stays at its chip unless one is named. */
async function fill(
  page: Page,
  dialog: Locator,
  lesson: {
    student: string;
    subject: string;
    date: string;
    time: string;
    minutes?: string;
  },
) {
  await dialog.getByRole("combobox", { name: "Schüler" }).click();
  await page.getByRole("option", { name: lesson.student }).click();
  await dialog.getByRole("radio", { name: lesson.subject }).click();
  await dialog.getByLabel("Datum").fill(lesson.date);
  await dialog.getByLabel("Beginn").fill(lesson.time);
  if (lesson.minutes) {
    await dialog
      .getByRole("radio", { name: lesson.minutes, exact: true })
      .click();
  }
}

// Each login gets its own copy of the stub's lessons, so each test starts from the fixtures on every run. Only the
// lessons a run stores count: a repeated run against the same stub stored others before.
test("add a past lesson, ticked: it is held at once; a duplicate start and a refused rate keep the dialog open", async ({
  page,
  request,
}) => {
  const problems = await collectProblems(page);
  await logIn(page, adminAccount);
  const trigger = page.getByRole("button", { name: "Termin eintragen" });
  const notConfirmed = page.getByRole("region", {
    name: "Noch nicht bestätigt",
  });
  const storedBefore = (await createdLessons(request)).length;

  // A past lesson, ticked as held: the payer and the amount are the API's quote (Mia's own 30 € per hour).
  let dialog = await open(page);
  await fill(page, dialog, {
    student: "Mia Schneider",
    subject: "Mathe",
    date: "2026-12-08",
    time: "15:30",
  });
  await expect(dialog.getByLabel("Betrag")).toHaveText("30,00 €");
  await expect(dialog).toContainText("Sandra Schneider");
  await expect(
    dialog.getByRole("checkbox", { name: "Als gehalten abhaken" }),
  ).toBeChecked();
  await dialog.getByRole("button", { name: "Eintragen" }).click();
  await expect(dialog).toHaveCount(0);
  await expect(trigger).toBeFocused();
  // Ticked means confirmed: it never waits in "Noch nicht bestätigt".
  await expect(notConfirmed.getByRole("status")).toHaveText("7");
  await expect(notConfirmed.getByText("Mia Schneider")).toHaveCount(0);

  // The same student at the same start: the API refuses, the dialog stays with its message.
  dialog = await open(page);
  await fill(page, dialog, {
    student: "Mia Schneider",
    subject: "Mathe",
    date: "2026-12-08",
    time: "15:30",
  });
  await dialog.getByRole("button", { name: "Eintragen" }).click();
  await expect(dialog.getByRole("alert")).toHaveText(
    "Der Schüler hat zu dieser Zeit schon einen Termin.",
  );
  await expect(dialog).toBeVisible();

  // An own rate the API refuses: no amount, so nothing goes out as held; left unticked, the create is refused.
  await dialog.getByLabel("Eigener Satz").fill("40,01");
  await dialog.getByLabel("Datum").fill("2026-12-09");
  // The quote settled as refused: its reason shows under the rate, and no amount.
  await expect(
    dialog.getByText(
      "Diesen Satz nimmt die API nicht: in Cent muss er durch 4 teilbar sein.",
    ),
  ).toBeVisible();
  await expect(dialog.getByLabel("Betrag")).toHaveText("");
  await expect(
    dialog.getByRole("button", { name: "Eintragen" }),
  ).toBeDisabled();
  await dialog
    .getByRole("checkbox", { name: "Als gehalten abhaken" })
    .uncheck();
  await dialog.getByRole("button", { name: "Eintragen" }).click();
  await expect(dialog.getByRole("alert")).toHaveText(
    "Diesen Satz nimmt die API nicht: in Cent muss er durch 4 teilbar sein.",
  );
  await dialog.getByRole("button", { name: "Abbrechen" }).click();
  await expect(dialog).toHaveCount(0);

  // What the API stored: one lesson for the one accepted click, as entered.
  expect((await createdLessons(request)).slice(storedBefore)).toEqual([
    expect.objectContaining({
      student_id: students.miaSchneider.id,
      status: "held",
      starts_at: "2026-12-08T14:30:00.000Z",
      minutes: 60,
      subject: "Mathe",
      payer_name: "Sandra Schneider",
      own_rate_cents_per_hour: null,
    }),
  ]);

  expect(problems).toEqual([]);
});

test("add lessons left unticked: a past one waits for its confirmation, a future one does not", async ({
  page,
  request,
}) => {
  const problems = await collectProblems(page);
  await logIn(page, adminAccount);
  const notConfirmed = page.getByRole("region", {
    name: "Noch nicht bestätigt",
  });
  const count = notConfirmed.getByRole("status");
  await expect(count).toHaveText("7");
  const storedBefore = (await createdLessons(request)).length;

  // A past lesson left unticked: a student two parties pay for, and it waits in "Noch nicht bestätigt".
  let dialog = await open(page);
  await fill(page, dialog, {
    student: "Nora Klein",
    subject: "Mathe",
    date: "2026-12-07",
    time: "17:00",
    minutes: "45",
  });
  await expect(dialog).toContainText("Mehrere Zahler");
  await dialog
    .getByRole("checkbox", { name: "Als gehalten abhaken" })
    .uncheck();
  await dialog.getByRole("button", { name: "Eintragen" }).click();
  await expect(dialog).toHaveCount(0);
  await expect(
    notConfirmed.getByRole("listitem").filter({ hasText: "Nora Klein" }),
  ).toContainText("17:00–17:45");
  await expect(count).toHaveText("8");

  // A future lesson: ticked, the API refuses it as not started; left planned, it is added, with nothing to confirm yet.
  dialog = await open(page);
  await fill(page, dialog, {
    student: "Lea Becker",
    subject: "Physik",
    date: FUTURE,
    time: "16:00",
    minutes: "90",
  });
  await dialog.getByRole("button", { name: "Eintragen" }).click();
  await expect(dialog.getByRole("alert")).toHaveText(
    "Dieser Termin hat noch nicht begonnen. Als gehalten abhaken geht erst kurz vor Beginn.",
  );
  await dialog
    .getByRole("checkbox", { name: "Als gehalten abhaken" })
    .uncheck();
  await dialog.getByRole("button", { name: "Eintragen" }).click();
  await expect(dialog).toHaveCount(0);
  await expect(count).toHaveText("8");

  // What the API stored: one lesson per accepted click, each as entered.
  expect((await createdLessons(request)).slice(storedBefore)).toEqual([
    expect.objectContaining({
      student_id: students.noraKlein.id,
      status: "planned",
      starts_at: "2026-12-07T16:00:00.000Z",
      minutes: 45,
    }),
    expect.objectContaining({
      student_id: students.leaBecker.id,
      status: "planned",
      minutes: 90,
    }),
  ]);

  expect(problems).toEqual([]);
});

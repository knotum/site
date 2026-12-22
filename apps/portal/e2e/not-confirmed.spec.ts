import { expect, test, type APIRequestContext } from "@playwright/test";

import type { components } from "@knotum/api-client";
import {
  adminAccount,
  notConfirmedLessons,
} from "@knotum/api-client/stub/fixtures";

import { collectProblems, logIn, STUB_PORT } from "./helpers";

/** The lessons as the stub's writes stored them (a stub-only route, not the contract). */
async function storedLessons(
  request: APIRequestContext,
): Promise<components["schemas"]["LessonResponse"][]> {
  const response = await request.get(
    `http://127.0.0.1:${STUB_PORT}/__stub/stored-lessons`,
  );
  return response.json();
}
const idOf = (name: string) =>
  notConfirmedLessons.find((lesson) => lesson.student_name === name)!.id;

// Each login gets its own copy of the stub's lessons, so this test starts from the fixtures on every run.
test("not-confirmed lessons: each outcome confirms its row, the marks show, a refusal stays on its row", async ({
  page,
  context,
  baseURL,
  request,
}) => {
  const problems = await collectProblems(page);
  await logIn(page, adminAccount);

  const region = page.getByRole("region", { name: "Noch nicht bestätigt" });
  const count = region.getByRole("status");
  const row = (name: string) =>
    region.getByRole("listitem").filter({ hasText: name });
  await expect(region.getByRole("listitem")).toHaveCount(7);
  await expect(count).toHaveText("7");
  await expect(count).toHaveAccessibleName("7 nicht bestätigt");
  // A lesson that starts in 20 minutes is listed: the API takes it as held from 30 minutes before its start.
  await expect(row("Ben Schulz")).toHaveCount(1);
  await expect(row("Lea Becker")).toContainText("Mo., 07.12.");
  await expect(row("Lea Becker")).toContainText("16:00–17:30");
  await expect(row("Elif Yılmaz")).toContainText("Abgesagt");
  await expect(row("Tim Hoffmann")).toContainText("Nicht mehr im Kalender");
  await expect(row("Mia Wagner")).toContainText("Im Kalender geändert");
  // The controls never cover the name, at the two widths where a row used to break too late.
  for (const width of [1180, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const name = (await row("Lea Becker")
      .getByText("Lea Becker")
      .boundingBox())!;
    const controls = (await row("Lea Becker").locator("form").boundingBox())!;
    expect(
      name.x + name.width <= controls.x || name.y + name.height <= controls.y,
    ).toBe(true);
  }

  // "Gehalten" with 45 minutes instead of the planned 90: the row leaves once the API confirmed.
  const lea = row("Lea Becker");
  await lea.getByRole("radio", { name: "45", exact: true }).click();
  await expect(
    lea.getByRole("radio", { name: "45", exact: true }),
  ).toBeChecked();
  await lea.getByRole("button", { name: "Gehalten" }).click();
  await expect(lea).toHaveCount(0);
  await expect(count).toHaveText("6");
  // How it ended stays above the list, whose row is gone.
  await expect(page.getByRole("main")).toContainText(
    "Gespeichert: Lea Becker, Mo., 07.12., 16:00–17:30 – Gehalten",
  );
  // Focus moves to the row now in its place, not to a button that writes.
  await expect(row("Mia Wagner")).toBeFocused();

  await row("Jonas Becker")
    .getByRole("button", { name: "Ausgefallen" })
    .click();
  await expect(row("Jonas Becker")).toHaveCount(0);

  // The imported cancellation, recorded as a family's late one.
  await row("Elif Yılmaz")
    .getByRole("button", { name: "Absage < 24 h" })
    .click();
  await expect(row("Elif Yılmaz")).toHaveCount(0);
  await expect(count).toHaveText("4");

  // The API refuses: its message shows on the row, which stays.
  const noah = row("Noah Klein");
  const [write] = await Promise.all([
    page.waitForRequest((sent) => sent.method() === "POST"),
    noah.getByRole("button", { name: "Gehalten" }).click(),
  ]);
  await expect(noah.getByRole("alert")).toHaveText(
    "Dieser Termin steht schon auf einer Rechnung und lässt sich nicht mehr ändern.",
  );
  await expect(noah).toHaveCount(1);
  await expect(count).toHaveText("4");

  // What the API stored: the minutes chosen, the outcomes pressed, a late family cancellation without a time.
  const stored = await storedLessons(request);
  const last = (name: string) =>
    stored.findLast((lesson) => lesson.id === idOf(name));
  expect(last("Lea Becker")).toMatchObject({ status: "held", minutes: 45 });
  expect(last("Jonas Becker")).toMatchObject({ status: "not_held" });
  expect(last("Elif Yılmaz")).toMatchObject({
    status: "cancelled",
    billable: true,
    cancellation: { kind: "family", cancelled_at: null },
  });
  expect(last("Noah Klein")).toBeUndefined();
  expect(problems).toEqual([]);

  // The proxy lets a server action's call through without a cookie: the action itself answers with the login.
  await context.clearCookies();
  const withoutSession = await context.request.post("/admin/abrechnen", {
    headers: {
      "next-action": write.headers()["next-action"]!,
      origin: baseURL!,
    },
    data: "[{}, {}]",
  });
  expect(withoutSession.headers()["x-action-redirect"]).toMatch(/^\/login/);
});

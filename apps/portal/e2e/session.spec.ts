import { expect, test } from "@playwright/test";

import {
  adminAccount,
  scopedTutorAccount,
  stubClient,
} from "@knotum/api-client/stub/fixtures";

import { collectProblems, logIn, submitLogin } from "./helpers";

/** The production cookie (docs/specs/admin-app.md, Session); the e2e run is a production build. */
const COOKIE = "__Host-knotum-portal";
/** What the stub's tokens start with, and its client secret: none of them may reach the browser. */
const SECRETS = /stub_at_|stub_rt_|stub-secret-not-real/;

test("no cookie and a forged cookie both land on /login", async ({
  page,
  context,
  baseURL,
}) => {
  await page.goto("/");
  await expect(page).toHaveURL("/login");

  // A `__Host-` cookie is host-only, secure and on `/`, like the one the server sets.
  await context.addCookies([
    {
      name: COOKIE,
      value: "A".repeat(43),
      domain: new URL(baseURL!).hostname,
      path: "/",
      secure: true,
      httpOnly: true,
      sameSite: "Lax",
    },
  ]);
  await page.goto("/");
  await expect(page).toHaveURL("/login");
});

test("login, the admin's pages with their navigation and logout: no token reaches the browser, no CSP violation", async ({
  page,
  context,
}) => {
  const problems = await collectProblems(page);
  // Every body the browser receives: documents, RSC payloads of the actions and navigations, static assets.
  const bodies: Promise<string>[] = [];
  page.on("response", (response) => {
    bodies.push(response.text().catch(() => ""));
  });

  await logIn(page, adminAccount);
  const session = (await context.cookies()).find(({ name }) => name === COOKIE);
  expect(session).toMatchObject({
    httpOnly: true,
    secure: true,
    sameSite: "Lax",
    path: "/",
  });
  // A cookie added the way the forged one is reaches the server: the session's own opens `/`, which sends the
  // admin on to A2.
  await context.clearCookies();
  await context.addCookies([session!]);
  await page.goto("/");
  await expect(page).toHaveURL("/admin/abrechnen");

  // One navigation landmark and one main; of the seven entries only goal 1's are in the DOM.
  const navigation = page.getByRole("navigation", { name: "Hauptnavigation" });
  await expect(page.getByRole("main")).toHaveCount(1);
  await expect(navigation.getByRole("link")).toHaveText([
    "Abrechnen",
    "Rechnungen",
  ]);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Abrechnen");
  await expect(
    navigation.getByRole("link", { name: "Abrechnen" }),
  ).toHaveAttribute("aria-current", "page");
  await expect(
    navigation.getByRole("link", { name: "Rechnungen" }),
  ).not.toHaveAttribute("aria-current", "page");
  // The last calendar import, in Berlin time (the stub's fixture).
  await expect(navigation).toContainText("Abgeglichen 15:04");

  // A client-side move marks the new page, though the layout does not render again.
  await navigation.getByRole("link", { name: "Rechnungen" }).click();
  await expect(page).toHaveURL("/admin/rechnungen");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Rechnungen",
  );
  await expect(
    navigation.getByRole("link", { name: "Rechnungen" }),
  ).toHaveAttribute("aria-current", "page");
  await expect(
    navigation.getByRole("link", { name: "Abrechnen" }),
  ).not.toHaveAttribute("aria-current", "page");

  await navigation.getByRole("button", { name: "Abmelden" }).click();
  await expect(page).toHaveURL("/login");
  // The session is gone on the server: its old cookie opens nothing.
  await context.addCookies([session!]);
  await page.goto("/");
  await expect(page).toHaveURL("/login");

  for (const body of await Promise.all(bodies)) {
    expect(body).not.toMatch(SECRETS);
  }
  expect(stubClient.clientSecret).toMatch(SECRETS);
  expect(problems, "console errors and CSP violations").toEqual([]);
});

test("a wrong password and an account without the admin role show the same message", async ({
  page,
}) => {
  await submitLogin(page, { ...adminAccount, password: "falsch" });
  const message = await page.locator("form").getByRole("alert").textContent();
  expect(message).toBeTruthy();

  await submitLogin(page, scopedTutorAccount);
  await expect(page.locator("form").getByRole("alert")).toHaveText(message!);
  await expect(page).toHaveURL("/login");
});

import { expect, test } from "@playwright/test";

import { adminAccount, stubClient } from "@knotum/api-client/stub/fixtures";

import { collectProblems, logIn } from "./helpers";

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

  // The proxy lets a server action's request through without a cookie: its header, forged, opens nothing.
  await context.clearCookies();
  const forged = await context.request.post("/", {
    headers: { "next-action": "0".repeat(42), origin: baseURL! },
    maxRedirects: 0,
  });
  expect(await forged.text()).not.toContain("Abmelden");
});

test("login, landing page with a dialog and logout: no token reaches the browser, no CSP violation", async ({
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
  // A cookie added the way the forged one is reaches the server: the session's own still opens `/`.
  await context.clearCookies();
  await context.addCookies([session!]);
  await page.goto("/");
  await expect(page).toHaveURL("/");
  // The cookie expired while the page was open: the action itself answers with the login. The proxy's own
  // redirect (307) would reach the page as a lost answer.
  await context.clearCookies();
  const [answer] = await Promise.all([
    page.waitForResponse((response) => response.request().method() === "POST"),
    page.getByRole("button", { name: "Abmelden" }).click(),
  ]);
  expect(answer.headers()["x-action-redirect"]).toMatch(/^\/login/);
  await expect(page).toHaveURL("/login");
  await context.addCookies([session!]);
  await page.goto("/");
  await expect(page).toHaveURL("/");

  // The login refreshed the root layout: a dialog's injected style still carries the document's nonce.
  await page.getByRole("button", { name: "Stand anzeigen" }).click();
  const dialog = page.getByRole("dialog", { name: "Im Aufbau" });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Schließen" }).click();
  await expect(dialog).toBeHidden();

  await page.getByRole("button", { name: "Abmelden" }).click();
  await expect(page).toHaveURL("/login");
  // The session is gone on the server: its old cookie opens nothing.
  await context.addCookies([session!]);
  await page.goto("/");
  await expect(page).toHaveURL("/login");

  const received = await Promise.all(bodies);
  // The scan read the logged-in page itself, not only bodies the browser had dropped.
  expect(received.some((body) => body.includes("Abmelden"))).toBe(true);
  for (const body of received) expect(body).not.toMatch(SECRETS);
  expect(stubClient.clientSecret).toMatch(SECRETS);
  expect(problems, "console errors and CSP violations").toEqual([]);
});

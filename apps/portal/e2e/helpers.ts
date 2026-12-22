import { randomUUID } from "node:crypto";

import { expect, type APIRequestContext, type Page } from "@playwright/test";

import type { components } from "@knotum/api-client";
import type { StubAccount } from "@knotum/api-client/stub/fixtures";

/** The port of the stub API Playwright starts beside the portal (`playwright.config.ts`). */
export const STUB_PORT = 3102;

/**
 * Collect console errors, uncaught exceptions and CSP violations of a page. A violation is read from the
 * `securitypolicyviolation` event, so a blocked script or style fails here even where the browser logs nothing.
 */
export async function collectProblems(page: Page) {
  const problems: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") problems.push(message.text());
  });
  page.on("pageerror", (error) => problems.push(error.message));
  await page.exposeFunction("reportCspViolation", (violation: string) =>
    problems.push(`CSP violation: ${violation}`),
  );
  await page.addInitScript(() => {
    document.addEventListener("securitypolicyviolation", (event) => {
      (
        window as unknown as { reportCspViolation: (v: string) => void }
      ).reportCspViolation(`${event.effectiveDirective} ${event.blockedURI}`);
    });
  });
  return problems;
}

/** A random /64 of the IPv6 documentation prefix: the throttle's key for one visitor. */
const visitorAddress = () => {
  const group = () => Math.floor(Math.random() * 0x10000).toString(16);
  return `2001:db8:${group()}:${group()}::1`;
};

/**
 * Fill in and send the login form, as a visitor of its own: the login throttle counts per client key, and the
 * suite logs in more often than it allows within a minute.
 */
export async function submitLogin(
  page: Page,
  { username, password }: Pick<StubAccount, "username" | "password">,
) {
  await page.setExtraHTTPHeaders({ "cf-connecting-ip": visitorAddress() });
  await page.goto("/login");
  await page.getByLabel("E-Mail").fill(username);
  await page.getByLabel("Passwort").fill(password);
  await page.getByRole("button", { name: "Anmelden" }).click();
}

/**
 * Log in and wait for the landing page: `/` sends the admin to A2. Its regions load on their own, and one that comes
 * late moves the rows below it, with a popover open on one of them, out of the window: a spec starts once the regions
 * that stand above others are there. Each login gets a name of its own, a tag on the account's
 * (`admin+<tag>@example.test`), and returns it: the stub answers for this login alone under it, however many tests
 * run beside it.
 */
export async function logIn(page: Page, account: StubAccount): Promise<string> {
  const username = account.username.replace("@", `+${randomUUID()}@`);
  await submitLogin(page, { ...account, username });
  await expect(page).toHaveURL("/admin/abrechnen");
  for (const name of ["Aus dem Kalender", "Noch nicht bestätigt", "Bereit"]) {
    await expect(page.getByRole("region", { name, exact: true })).toBeVisible();
  }
  return username;
}

/** The lessons as the writes of the login `username` stored them, in order (a stub-only route, not the contract). */
export async function storedLessons(
  request: APIRequestContext,
  username: string,
): Promise<components["schemas"]["LessonResponse"][]> {
  const response = await request.get(
    `http://127.0.0.1:${STUB_PORT}/__stub/stored-lessons`,
    { params: { login: username } },
  );
  expect(response.status()).toBe(200);
  return response.json();
}

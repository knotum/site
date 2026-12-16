import { expect, type APIRequestContext, type Page } from "@playwright/test";

import type { StubAccount } from "@knotum/api-client/stub/fixtures";

/** The stub API of @knotum/api-client (AD-20): the portal under test never talks to a real one. */
export const stubPort = 3102;

/** Restores the stub's fixtures: a test that writes starts from them, also when the suite repeats. */
export async function resetStub(request: APIRequestContext) {
  const response = await request.post(
    `http://127.0.0.1:${stubPort}/__stub/reset`,
  );
  expect(response.status()).toBe(204);
}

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

/** Log in and wait for the landing page: `/` sends the admin to A2. */
export async function logIn(page: Page, account: StubAccount) {
  await submitLogin(page, account);
  await expect(page).toHaveURL("/admin/abrechnen");
}

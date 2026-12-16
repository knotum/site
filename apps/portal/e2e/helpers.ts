import { expect, type Page } from "@playwright/test";

import type { StubAccount } from "@knotum/api-client/stub/fixtures";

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

/** Fill in and send the login form. */
export async function submitLogin(
  page: Page,
  { username, password }: Pick<StubAccount, "username" | "password">,
) {
  await page.goto("/login");
  await page.getByLabel("E-Mail").fill(username);
  await page.getByLabel("Passwort").fill(password);
  await page.getByRole("button", { name: "Anmelden" }).click();
}

/** Log in and wait for the landing page. */
export async function logIn(page: Page, account: StubAccount) {
  await submitLogin(page, account);
  await expect(page).toHaveURL("/");
}

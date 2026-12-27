import { expect, test, type Page } from "@playwright/test";

/**
 * Collect console errors, uncaught exceptions and CSP violations of a page. A violation is read from the
 * `securitypolicyviolation` event, so a blocked script or style fails here even where the browser logs nothing.
 */
async function collectProblems(page: Page) {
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

/** The spec's production policy (docs/specs/admin-app.md, Session, CSP), written out: the build must send exactly this. */
const productionPolicy = (nonce: string) =>
  [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'`,
    `style-src 'self' 'nonce-${nonce}'`,
    "style-src-attr 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self'",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");

/** The nonce of a Content-Security-Policy, or undefined. */
const nonceOf = (policy: string | undefined) =>
  policy?.match(/'nonce-([^']+)'/)?.[1];

test("every portal response is noindex, not frameable and carries the CSP with a fresh nonce", async ({
  request,
}) => {
  const html = await (await request.get("/")).text();
  const script = html.match(/src="(\/_next\/static\/[^"]+\.js)"/)?.[1];
  expect(script, "a script of the build").toBeDefined();

  const paths = [
    "/",
    "/health",
    "/robots.txt",
    "/favicon.ico",
    "/gibt-es-nicht",
    script!,
  ];
  const nonces = new Set<string | undefined>();
  for (const path of paths) {
    const headers = (await request.get(path)).headers();
    expect(headers["x-robots-tag"], path).toBe("noindex, nofollow");
    expect(headers["x-frame-options"], path).toBe("DENY");
    const policy = headers["content-security-policy"];
    const nonce = nonceOf(policy);
    expect(policy, path).toBe(productionPolicy(nonce ?? "missing"));
    nonces.add(nonce);
  }
  expect(nonces.size, "a new nonce per response").toBe(paths.length);
});

for (const path of ["/", "/gibt-es-nicht"]) {
  test(`${path} renders without errors or CSP violations`, async ({ page }) => {
    const problems = await collectProblems(page);
    const response = await page.goto(path);
    expect(response?.status()).toBe(path === "/" ? 200 : 404);
    await page.waitForLoadState("networkidle");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    // The browser logs its own line for a 404 document; anything else is a real problem.
    expect(
      problems.filter(
        (problem) => !/Failed to load resource: .* 404/.test(problem),
      ),
      "console errors and CSP violations",
    ).toEqual([]);
  });
}

test("a dialog opens and closes without CSP violations", async ({ page }) => {
  const problems = await collectProblems(page);
  await page.goto("/");
  await page.getByRole("button", { name: "Stand anzeigen" }).click();
  const dialog = page.getByRole("dialog", { name: "Im Aufbau" });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Schließen" }).click();
  await expect(dialog).toBeHidden();
  expect(problems, "console errors and CSP violations").toEqual([]);
});

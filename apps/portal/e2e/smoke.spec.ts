import { expect, test } from "@playwright/test";

import { adminAccount } from "@knotum/api-client/stub/fixtures";

import { collectProblems, logIn } from "./helpers";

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
  const html = await (await request.get("/login")).text();
  const script = html.match(/src="(\/_next\/static\/[^"]+\.js)"/)?.[1];
  expect(script, "a script of the build").toBeDefined();

  // Without a session, `/` and an unknown path redirect to `/login`: the redirect carries the headers too.
  const paths = [
    "/",
    "/login",
    "/health",
    "/robots.txt",
    "/favicon.ico",
    "/gibt-es-nicht",
    script!,
  ];
  const nonces = new Set<string | undefined>();
  for (const path of paths) {
    const headers = (await request.get(path, { maxRedirects: 0 })).headers();
    expect(headers["x-robots-tag"], path).toBe("noindex, nofollow");
    expect(headers["x-frame-options"], path).toBe("DENY");
    const policy = headers["content-security-policy"];
    const nonce = nonceOf(policy);
    expect(policy, path).toBe(productionPolicy(nonce ?? "missing"));
    nonces.add(nonce);
  }
  expect(nonces.size, "a new nonce per response").toBe(paths.length);
});

test("/login renders without errors or CSP violations", async ({ page }) => {
  const problems = await collectProblems(page);
  const response = await page.goto("/login");
  expect(response?.status()).toBe(200);
  await page.waitForLoadState("networkidle");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  expect(problems, "console errors and CSP violations").toEqual([]);
});

test("the 404 page renders without errors or CSP violations", async ({
  page,
}) => {
  const problems = await collectProblems(page);
  await logIn(page, adminAccount);
  const response = await page.goto("/gibt-es-nicht");
  expect(response?.status()).toBe(404);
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

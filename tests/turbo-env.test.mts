/**
 * Turbo runs tasks in strict env mode and drops every variable turbo.json does not declare. `CAL_API_KEY= just dev`
 * (also `build`, `smoke`) must reach Next as an empty value: Next never overrides a variable that is set, so the
 * booking reports `unconfigured` instead of loading the real key from `apps/marketing/.env`.
 *
 * Behind a proxy (an agent sandbox reaches the network only through one), `next/font` and the Storybook build fetch
 * Google Fonts with Node's `fetch`, which uses the proxy only when NODE_USE_ENV_PROXY and the proxy variables reach
 * the task. Pass-through variables do not enter the cache hash; where they are unset, nothing changes.
 *
 * TMPDIR: without it a task's `os.tmpdir()` falls back to `/tmp`, where a sandbox may not let Playwright write its
 * transform cache, so `smoke` and `widgets` stop before the browser starts.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "vitest";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const turbo = JSON.parse(
  readFileSync(path.join(root, "turbo.json"), "utf8"),
) as {
  envMode?: string;
  globalPassThroughEnv?: string[];
};

test("turbo passes CAL_API_KEY through to every task", () => {
  assert.ok(
    turbo.envMode === "loose" ||
      turbo.globalPassThroughEnv?.includes("CAL_API_KEY"),
    "turbo.json must list CAL_API_KEY in globalPassThroughEnv",
  );
});

// The same for the withdrawal mail: `WITHDRAWAL_MAILBOX= just dev` keeps the function unconfigured, so no
// agent session sends a real e-mail through Microsoft Graph even when an env file holds the credentials.
test.each([
  "GRAPH_TENANT_ID",
  "GRAPH_CLIENT_ID",
  "GRAPH_CLIENT_SECRET",
  "WITHDRAWAL_MAILBOX",
])("turbo passes %s through to every task", (name) => {
  assert.ok(
    turbo.envMode === "loose" || turbo.globalPassThroughEnv?.includes(name),
    `turbo.json must list ${name} in globalPassThroughEnv`,
  );
});

const proxyVariables = [
  "NODE_USE_ENV_PROXY",
  "HTTP_PROXY",
  "HTTPS_PROXY",
  "NO_PROXY",
  "http_proxy",
  "https_proxy",
  "no_proxy",
];

test.each(proxyVariables)(
  "turbo passes %s through, so font fetches at build time can use a proxy",
  (name) => {
    assert.ok(
      turbo.envMode === "loose" || turbo.globalPassThroughEnv?.includes(name),
      `turbo.json must list ${name} in globalPassThroughEnv`,
    );
  },
);

test("turbo passes TMPDIR through, so tasks write temp files where the environment allows", () => {
  assert.ok(
    turbo.envMode === "loose" || turbo.globalPassThroughEnv?.includes("TMPDIR"),
    "turbo.json must list TMPDIR in globalPassThroughEnv",
  );
});

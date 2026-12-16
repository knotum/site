import { defineConfig, devices } from "@playwright/test";

import { stubClient } from "@knotum/api-client/stub/fixtures";

import { STUB_PORT } from "./e2e/helpers";

const port = 3101;
/** The stub API of @knotum/api-client (AD-20): the portal under test never talks to a real one. */
const stubPort = STUB_PORT;

export default defineConfig({
  testDir: "e2e",
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: process.env.CI ? "github" : "list",
  use: { baseURL: `http://127.0.0.1:${port}` },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  // Runs the production build the way the Docker image does: the standalone server, after the copy step of the
  // Dockerfile's runner stage (scripts/prepare-standalone.mjs).
  webServer: [
    {
      command: `node ../../packages/api-client/stub/server.ts --port ${stubPort}`,
      // The stub has no health route: an unauthenticated `/auth/me` answers 401, which counts as up.
      url: `http://127.0.0.1:${stubPort}/api/v1/auth/me`,
      reuseExistingServer: false,
    },
    {
      command:
        "node ../../scripts/prepare-standalone.mjs && node .next/standalone/apps/portal/server.js",
      env: {
        PORT: String(port),
        // Set explicitly: the server binds to HOSTNAME, which a shell may hold as the machine name.
        HOSTNAME: "127.0.0.1",
        // The knotum API is the stub, set here so no env file decides it.
        KNOTUM_API_URL: `http://127.0.0.1:${stubPort}`,
        KNOTUM_API_CLIENT_ID: stubClient.clientId,
        KNOTUM_API_CLIENT_SECRET: stubClient.clientSecret,
      },
      url: `http://127.0.0.1:${port}/health`,
      // Never reuse a server already listening on the port: it could belong to another
      // worktree's build and would give a false green against the wrong code.
      reuseExistingServer: false,
    },
  ],
});

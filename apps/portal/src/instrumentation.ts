/**
 * Runs once when a server starts (`next start`, `next dev`), before it serves a
 * request. A malformed variable stops the server here, with an `[env]` line
 * naming the variable and its rule; without the API secret, the portal runs
 * "not configured" (`lib/env.ts`).
 */
export async function register() {
  // The env module is Node-only; this branch is dropped from the Edge build.
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { EnvError, parseServerEnv } = await import("@/lib/env");
    try {
      parseServerEnv();
    } catch (error) {
      if (!(error instanceof EnvError)) throw error;
      console.error(`[env] ${error.message}`);
      // A throwing register() only fails the requests: Next keeps the server
      // up and answers 500. Exit instead, so it never runs misconfigured.
      process.exit(1);
    }
  }
}

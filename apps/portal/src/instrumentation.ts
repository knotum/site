/**
 * Runs once when a server starts (`next start`, `next dev`), before it serves a
 * request. A malformed variable stops the server here, with an `[env]` line
 * naming the variable and its rule; without the API secret, the portal runs
 * "not configured" (`lib/env.ts`). A production build without React's taint
 * API stops it too, with an `[auth]` line: the session's tokens are tainted as
 * a second guard (docs/specs/admin-app.md, Rules of the arc), and the guard
 * fails closed rather than silently doing nothing.
 */
export async function register() {
  // The env module is Node-only; this branch is dropped from the Edge build.
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { EnvError, isProduction, parseServerEnv } =
      await import("@/lib/env");
    try {
      parseServerEnv();
    } catch (error) {
      if (!(error instanceof EnvError)) throw error;
      console.error(`[env] ${error.message}`);
      // A throwing register() only fails the requests: Next keeps the server
      // up and answers 500. Exit instead, so it never runs misconfigured.
      process.exit(1);
    }

    const react: Record<string, unknown> = await import("react");
    if (
      isProduction() &&
      typeof react.experimental_taintUniqueValue !== "function"
    ) {
      console.error(
        "[auth] React's taint API is missing (experimental.taint in next.config.ts): the server does not start without it.",
      );
      process.exit(1);
    }
  }
}

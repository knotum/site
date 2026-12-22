/**
 * An app reads its environment in one place: `src/lib/env.ts` parses and types it, `src/instrumentation.ts` checks
 * it at server start. `next.config.ts` and the Playwright configs sit outside `src/` on purpose: they run in plain
 * Node, where `lib/env.ts`'s `server-only` import throws, and read tooling variables, not the app's runtime
 * environment. Add this config after the `next.mjs` preset, in the app's own `eslint.config.mjs`.
 */
export function envAccess() {
  return {
    name: "knotum-site/env-access",
    files: ["src/**/*.{js,jsx,mjs,ts,tsx,mts,cts}"],
    ignores: [
      "src/lib/env.ts",
      "src/instrumentation.ts",
      "src/**/*.test.{ts,tsx,mts}",
    ],
    rules: {
      "no-restricted-properties": [
        "error",
        {
          object: "process",
          property: "env",
          message: "Read the environment through `@/lib/env`.",
        },
      ],
    },
  };
}

import { fileURLToPath } from "node:url";

import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    // Resolve the `@/` alias of tsconfig.json, like the Next build does.
    tsconfigPaths: true,
    alias: {
      "server-only": fileURLToPath(
        new URL("./vitest.server-only.ts", import.meta.url),
      ),
    },
  },
  test: {
    projects: [
      {
        extends: true,
        test: {
          name: "unit",
          include: ["src/**/*.test.ts"],
          exclude: [...configDefaults.exclude, "e2e/**"],
          environment: "node",
        },
      },
      {
        // What a row offers and sends, in the DOM (docs/testing.md, Component layer).
        extends: true,
        test: {
          name: "components",
          include: ["src/**/*.test.tsx"],
          environment: "jsdom",
        },
      },
    ],
    restoreMocks: true,
  },
});

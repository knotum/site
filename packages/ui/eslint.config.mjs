import { defineConfig } from "eslint/config";

import { packageBoundaries } from "@knotum/config/eslint/boundaries.mjs";
import config from "@knotum/config/eslint/next.mjs";

export default defineConfig([
  ...config,
  {
    rules: {
      // Library package: there is no app router/pages directory to link into.
      "@next/next/no-html-link-for-pages": "off",
    },
  },
  packageBoundaries(import.meta.dirname),
]);

import { defineConfig } from "eslint/config";

import { moduleBoundaries } from "@knotum/config/eslint/boundaries.mjs";
import { envAccess } from "@knotum/config/eslint/env-access.mjs";
import config from "@knotum/config/eslint/next.mjs";

export default defineConfig([
  ...config,
  moduleBoundaries(import.meta.dirname),
  envAccess(),
]);

import "server-only";

import { createLogger } from "@knotum/server/log";

/**
 * The billing reads' lines (docs/specs/admin-app.md, Error codes): a code the API sent on a block that has no label
 * here, with the field it came in and the code only; no name or amount.
 */
export const logBlocks = createLogger<"unknown_code">("admin", {
  unknown_code: "warn",
});

import "server-only";

import { createLogger } from "@knotum/server/log";

/**
 * The invoice reads' lines (docs/specs/admin-app.md, Error codes): a state or kind the API sent that has no label
 * here, with the field it came in and the code only; no name, number or amount.
 */
export const logInvoices = createLogger<"unknown_code">("admin", {
  unknown_code: "warn",
});

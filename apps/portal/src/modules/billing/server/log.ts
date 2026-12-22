import "server-only";

import { createLogger } from "@knotum/server/log";

/**
 * The billing reads' lines (docs/specs/admin-app.md, Error codes): a code the API sent on a block that has no label
 * here, with the field it came in and the code only; no name or amount.
 */
export const logBlocks = createLogger<"unknown_code">("admin", {
  unknown_code: "warn",
});

/** A line of the check: what happened to a preview, a create or a "Neu ermitteln". */
type CheckLine =
  | `invoice_preview ${"ready" | "blocked" | "refused" | "uncertain" | "invalid_input"}`
  | `invoice_create ${"created" | "unknown" | "failed" | "dry_run" | "outdated" | "refused" | "uncertain" | "no_check" | "not_ready" | "not_checked"}`
  | `resolve_payer ${"confirmed" | "refused" | "uncertain" | "no_check"}`
  | "invoice_run_list uncertain";

/**
 * The check's lines (docs/specs/admin-app.md, Rules of the arc, and L5): one `[admin]` line per preview, per
 * create and per "Neu ermitteln" call, with the lesson ids, the invoice's id and state, the API's status and codes,
 * or the failure's cause and request id; no name, text or amount. "Alle erstellen" (L8) logs each block's preview
 * and create the same way, and a failed read of its ready blocks with the cause only.
 */
export const logCheck = createLogger<CheckLine>("admin", {
  "invoice_preview ready": "info",
  "invoice_preview blocked": "info",
  "invoice_preview refused": "warn",
  "invoice_preview uncertain": "error",
  "invoice_preview invalid_input": "warn",
  "invoice_create created": "info",
  "invoice_create dry_run": "info",
  "invoice_create unknown": "error",
  "invoice_create failed": "error",
  "invoice_create outdated": "warn",
  "invoice_create refused": "warn",
  "invoice_create uncertain": "error",
  "invoice_create no_check": "warn",
  "invoice_create not_ready": "warn",
  "invoice_create not_checked": "error",
  "resolve_payer confirmed": "info",
  "resolve_payer refused": "warn",
  "resolve_payer uncertain": "error",
  "resolve_payer no_check": "warn",
  "invoice_run_list uncertain": "error",
});

/** A line of L7: a deferral put or released, or an input refused before any call. */
type DeferralLine =
  `${"deferral_put" | "deferral_delete"} ${"confirmed" | "refused" | "uncertain" | "invalid_input"}`;

/**
 * L7's lines (Rules of the arc): one `[admin]` line per "Zurückstellen" and per "Jetzt abrechnen", with the party's
 * id, the API's status and code, or the failure's cause and request id; no name, day or amount.
 */
export const logDeferral = createLogger<DeferralLine>("admin", {
  "deferral_put confirmed": "info",
  "deferral_put refused": "warn",
  "deferral_put uncertain": "error",
  "deferral_put invalid_input": "warn",
  "deferral_delete confirmed": "info",
  "deferral_delete refused": "warn",
  "deferral_delete uncertain": "error",
  "deferral_delete invalid_input": "warn",
});

/** A line of L11's settle: confirmed, refused, uncertain, or an input refused before any call. */
type SettleLine =
  `prepaid_settle ${"confirmed" | "refused" | "uncertain" | "invalid_input"}`;

/**
 * L11's lines (Rules of the arc): one `[admin]` line per "Mit Vorkasse verrechnen", with the account's id and the
 * lessons the API charged, the API's status and code, or the failure's cause and request id; no name or amount.
 */
export const logSettle = createLogger<SettleLine>("admin", {
  "prepaid_settle confirmed": "info",
  "prepaid_settle refused": "warn",
  "prepaid_settle uncertain": "error",
  "prepaid_settle invalid_input": "warn",
});

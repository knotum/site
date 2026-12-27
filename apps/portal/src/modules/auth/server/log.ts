import "server-only";

import { createLogger } from "@knotum/server/log";

import type { LoginFailure } from "./login";

/**
 * The auth log: one `[auth] <outcome>` line per login attempt, and one per logout or failed revoke. Ids only
 * (docs/specs/admin-app.md, Rules of the arc): no e-mail, name, password or token, no client address.
 */
export type AuthOutcome =
  | "signed_in"
  | LoginFailure
  | "not_configured"
  | "rate_limited"
  | "logged_out"
  /** 24 hours idle, or the API session's end. */
  | "session_expired"
  /** A refresh the API refused or that failed, or a lost role. */
  | "session_ended"
  | "revoke_failed";

export const logAuth = createLogger<AuthOutcome>("auth", {
  signed_in: "info",
  invalid_grant: "info",
  invalid_scope: "warn",
  invalid_request: "warn",
  not_admin: "warn",
  invalid_client: "error",
  unauthorized_client: "error",
  unavailable: "error",
  timeout: "error",
  api_error: "error",
  me_failed: "error",
  not_configured: "warn",
  rate_limited: "warn",
  logged_out: "info",
  session_expired: "info",
  session_ended: "warn",
  revoke_failed: "warn",
});

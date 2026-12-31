import "server-only";

import { createLogger } from "@knotum/server/log";

export type Operation = "subject_link" | "subject_unlink";
/** `ok`: the API answered 2xx; `refused`: it changed nothing; `failed`: no answer, or a 5xx (re-read); `invalid`: never sent. */
type Outcome = "ok" | "refused" | "failed" | "invalid";

/**
 * The links' log: one `[admin] <operation> <outcome>` line per write (docs/specs/admin-app.md, Rules of the arc). Ids,
 * status and error code only.
 */
export const logAdmin = createLogger<`${Operation} ${Outcome}`>("admin", {
  "subject_link ok": "info",
  "subject_link refused": "warn",
  "subject_link failed": "error",
  "subject_link invalid": "warn",
  "subject_unlink ok": "info",
  "subject_unlink refused": "warn",
  "subject_unlink failed": "error",
  "subject_unlink invalid": "warn",
});

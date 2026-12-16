import "server-only";

import { createLogger } from "@knotum/server/log";

type Operation = "calendar_assign" | "calendar_dismiss";
/** `ok`: the API answered 2xx; `refused`: a 4xx; `failed`: no answer, or a 5xx (re-read); `invalid`: never sent. */
type Outcome = "ok" | "refused" | "failed" | "invalid";

/**
 * The calendar writes' log: one `[admin] <operation> <outcome>` line per write (docs/specs/admin-app.md, Rules
 * of the arc). Ids, status and error code only: never the alias, a name or the subject.
 */
export const logAdmin = createLogger<`${Operation} ${Outcome}`>("admin", {
  "calendar_assign ok": "info",
  "calendar_assign refused": "warn",
  "calendar_assign failed": "error",
  "calendar_assign invalid": "warn",
  "calendar_dismiss ok": "info",
  "calendar_dismiss refused": "warn",
  "calendar_dismiss failed": "error",
  "calendar_dismiss invalid": "warn",
});

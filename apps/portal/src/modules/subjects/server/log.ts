import "server-only";

import { createLogger } from "@knotum/server/log";

export type Operation = "subject_link" | "subject_unlink";
/** `ok`: the API answered 2xx; `refused`: it changed nothing; `failed`: no answer, or a 5xx (re-read); `invalid`: never sent. */
type Outcome = "ok" | "refused" | "failed" | "invalid";

/** The parts could not be read: the subjects show without them. */
type FailedRead = "subject_parts_read failed";

/**
 * The links' log: one `[admin] <operation> <outcome>` line per write (docs/specs/admin-app.md, Rules of the arc), and one
 * per failed read of sevDesk's parts. Ids, status and error code only.
 */
export const logAdmin = createLogger<`${Operation} ${Outcome}` | FailedRead>(
  "admin",
  {
    "subject_parts_read failed": "warn",
    "subject_link ok": "info",
    "subject_link refused": "warn",
    "subject_link failed": "error",
    "subject_link invalid": "warn",
    "subject_unlink ok": "info",
    "subject_unlink refused": "warn",
    "subject_unlink failed": "error",
    "subject_unlink invalid": "warn",
  },
);

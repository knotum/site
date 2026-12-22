import "server-only";

import { createLogger, type LogLevel } from "@knotum/server/log";

import { LESSON_OUTCOMES, type LessonOutcome } from "../model/not-confirmed";

/** How a write ended: the API confirmed it, refused it, or gave no sure answer (the list is read again). */
export type WriteResult = "confirmed" | "refused" | "uncertain";

const LEVELS: Record<WriteResult, LogLevel> = {
  confirmed: "info",
  refused: "warn",
  uncertain: "error",
};

/** The module's writes: a not-confirmed row's three outcomes (L1) and A4's create (L3). */
const OPERATIONS = [...LESSON_OUTCOMES, "lesson_create"] as const;
type Operation = LessonOutcome | "lesson_create";

type LessonWriteLine =
  | `${Operation} ${WriteResult}`
  | "invalid_input"
  | "lesson_create invalid_input"
  | "lesson_options failed";

/**
 * One `[admin] <operation> <outcome>` line per lesson write (docs/specs/admin-app.md, Rules of the arc): the
 * lesson's id, the API's code or the failure's cause and the request id only; no name, note or amount. Also the
 * failed read of what A4 offers, which the dialog survives and so never throws.
 */
export const logLessonWrite = createLogger<LessonWriteLine>("admin", {
  ...(Object.fromEntries(
    OPERATIONS.flatMap((operation) =>
      Object.entries(LEVELS).map(([result, level]) => [
        `${operation} ${result}`,
        level,
      ]),
    ),
  ) as Record<`${Operation} ${WriteResult}`, LogLevel>),
  invalid_input: "warn",
  "lesson_create invalid_input": "warn",
  "lesson_options failed": "error",
});

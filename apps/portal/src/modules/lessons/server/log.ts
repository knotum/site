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

type LessonWriteLine = `${LessonOutcome} ${WriteResult}` | "invalid_input";

/**
 * One `[admin] <operation> <outcome>` line per lesson write (docs/specs/admin-app.md, Rules of the arc): the
 * lesson's id, the API's code or the failure's cause and the request id only; no name, note or amount.
 */
export const logLessonWrite = createLogger<LessonWriteLine>("admin", {
  ...(Object.fromEntries(
    LESSON_OUTCOMES.flatMap((outcome) =>
      Object.entries(LEVELS).map(([result, level]) => [
        `${outcome} ${result}`,
        level,
      ]),
    ),
  ) as Record<`${LessonOutcome} ${WriteResult}`, LogLevel>),
  invalid_input: "warn",
});

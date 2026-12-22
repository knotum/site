import "server-only";

import { createLogger, type LogLevel } from "@knotum/server/log";

import { LESSON_OUTCOMES } from "../model/not-confirmed";

/**
 * How a write ended: the API confirmed it, refused it, or gave no sure answer (the list is read again); or it was not
 * sent, as the lesson was confirmed or changed meanwhile (`outdated`, its `cause` says what) or could not be read
 * before (`unchecked`).
 */
export type WriteResult =
  "confirmed" | "refused" | "uncertain" | "outdated" | "unchecked";

const LEVELS: Record<WriteResult, LogLevel> = {
  confirmed: "info",
  refused: "warn",
  uncertain: "error",
  outdated: "warn",
  unchecked: "error",
};

/**
 * The module's writes: a not-confirmed row's three outcomes (L1), A4's create (L3), the popover's update and
 * "Neu ermitteln" (L2), and B4's cancellation (L6).
 */
const OPERATIONS = [
  ...LESSON_OUTCOMES,
  "lesson_create",
  "lesson_update",
  "lesson_resolve_payer",
  "lesson_cancellation",
] as const;
type Operation = (typeof OPERATIONS)[number];

type LessonWriteLine =
  | `${Operation} ${WriteResult}`
  | "invalid_input"
  | "lesson_create invalid_input"
  | "lesson_update invalid_input"
  | "lesson_resolve_payer invalid_input"
  | "lesson_cancellation invalid_input"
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
  "lesson_update invalid_input": "warn",
  "lesson_resolve_payer invalid_input": "warn",
  "lesson_cancellation invalid_input": "warn",
  "lesson_options failed": "error",
});

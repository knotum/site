import "server-only";

import { createLogger, type LogLevel } from "@knotum/server/log";

/**
 * The invoice reads' lines (docs/specs/admin-app.md, Error codes): a state or kind the API sent that has no label
 * here, with the field it came in and the code only; no name, number or amount.
 */
export const logInvoices = createLogger<"unknown_code">("admin", {
  unknown_code: "warn",
});

/** The recordings' operations as their log lines name them (I3). */
export const RECORDING_OPERATIONS = {
  refresh: "invoice_refresh",
  discard: "invoice_discard",
  markCancelled: "invoice_mark_cancelled",
  reconcile: "invoice_reconcile",
  acceptSevdeskAmount: "invoice_accept_sevdesk_amount",
} as const;
type Operation =
  (typeof RECORDING_OPERATIONS)[keyof typeof RECORDING_OPERATIONS];

/**
 * How a recording ended: the API took it, refused it (nothing changed), gave no sure answer (the page is read
 * again), or it was never sent (`invalid`).
 */
const LEVELS = {
  confirmed: "info",
  refused: "warn",
  uncertain: "error",
} as const satisfies Record<string, LogLevel>;
type Outcome = keyof typeof LEVELS;

/**
 * One `[admin] <operation> <outcome>` line per recording (docs/specs/admin-app.md, Rules of the arc): the invoice's
 * id, the API's status and code, the state it left or the failure's cause and request id; no name, number or
 * amount.
 */
export const logRecording = createLogger<
  `${Operation} ${Outcome}` | "invoice_recording invalid"
>("admin", {
  ...(Object.fromEntries(
    Object.values(RECORDING_OPERATIONS).flatMap((operation) =>
      Object.entries(LEVELS).map(([outcome, level]) => [
        `${operation} ${outcome}`,
        level,
      ]),
    ),
  ) as Record<`${Operation} ${Outcome}`, LogLevel>),
  "invoice_recording invalid": "warn",
});

import type { paths } from "./schema.ts";

/** The HTTP methods the client offers. */
export type Method = "GET" | "PUT" | "POST" | "DELETE" | "PATCH";

/** One operation of the contract, as `"POST /api/v1/auth/token"`. */
export type OperationKey = {
  [P in keyof paths]: {
    [M in Method]: paths[P][Lowercase<M>] extends undefined
      ? never
      : `${M} ${P & string}`;
  }[Method];
}[keyof paths];

/**
 * Reads and writes that work on the API's stored data (docs/specs/admin-app.md,
 * "API client", Timeouts).
 */
export const DEFAULT_TIMEOUT_MS = 10_000;

/** Operations that call sevDesk or Microsoft Graph while the request waits. */
const UPSTREAM_TIMEOUT_MS = 120_000;

/**
 * The timeout of every operation that does not take the default. Keyed by the
 * contract's operations, so a sync that removes or renames one fails the
 * typecheck here. A screen slice adds its operation when it needs more than
 * the default: the API's transport bounds each upstream phase at 30 s.
 */
export const OPERATION_TIMEOUTS_MS: Partial<Record<OperationKey, number>> = {
  // Reads the lesson calendar from Microsoft Graph (502 when it fails).
  "POST /api/v1/billing/calendar/import": UPSTREAM_TIMEOUT_MS,
  // Reads the invoice's payment state from sevDesk (502 when it fails).
  "GET /api/v1/billing/payment-requests/{invoice_number}": UPSTREAM_TIMEOUT_MS,
  // Reads sevDesk's parts for the planned invoice (502 when it fails).
  "POST /api/v1/billing/invoices/preview": UPSTREAM_TIMEOUT_MS,
  // Reads sevDesk's parts before it stores a subject's link (L12). The list of the parts itself keeps the default,
  // as the screen shows its subjects without it.
  "PUT /api/v1/billing/subject-parts/{subject_id}": UPSTREAM_TIMEOUT_MS,
  // Sends the draft to sevDesk and reads it back.
  "POST /api/v1/billing/invoices": UPSTREAM_TIMEOUT_MS,
  // A3's recordings (I3): each reads the invoice, or the contact's invoices, from sevDesk first (502 when it
  // fails); "Betrag übernehmen" up to three requests.
  "POST /api/v1/billing/invoices/{invoice_id}/refresh": UPSTREAM_TIMEOUT_MS,
  "POST /api/v1/billing/invoices/{invoice_id}/discard": UPSTREAM_TIMEOUT_MS,
  "POST /api/v1/billing/invoices/{invoice_id}/mark-cancelled":
    UPSTREAM_TIMEOUT_MS,
  "POST /api/v1/billing/invoices/{invoice_id}/reconcile": UPSTREAM_TIMEOUT_MS,
  "POST /api/v1/billing/invoices/{invoice_id}/accept-sevdesk-amount":
    UPSTREAM_TIMEOUT_MS,
};

/** How long one call of an operation may take, its response body included. */
export function timeoutFor(method: Method, path: string): number {
  return (
    (OPERATION_TIMEOUTS_MS as Partial<Record<string, number>>)[
      `${method} ${path}`
    ] ?? DEFAULT_TIMEOUT_MS
  );
}

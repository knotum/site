/**
 * The check before a draft (docs/specs/admin-app.md, AD-14, A2 "The check" and L5), client-safe: what a ready block
 * hands the check, the API's preview as the check shows it, and each outcome of the create. Every amount is the
 * API's, in cents (AD-03). The lessons and the fingerprint a create sends never reach the browser: the server keeps
 * them under `checkId` (AD-15).
 */
import type { BlockerCode, Mark, WarningCode } from "./blocks";

/** What a ready block hands the check: its lessons and the sum its button shows. */
export type CheckTarget = Readonly<{
  lessonIds: readonly string[];
  /** The API's `total_cents` of the block. */
  totalCents: number;
}>;

/** One lesson's position as the API would send it to sevDesk. */
export type PlannedPosition = Readonly<{
  lessonId: string;
  partName: string;
  description: string;
  minutes: number;
  rateCentsPerHour: number;
  amountCents: number;
}>;

/**
 * The invoice the create would send, its dates as "Di., 08.12.", its texts as plain text with a readable text for
 * each of sevDesk's placeholders.
 */
export type PlannedInvoice = Readonly<{
  header: string;
  invoiceDate: string;
  deliveryFrom: string;
  /** null when every lesson falls on `deliveryFrom`. */
  deliveryUntil: string | null;
  headText: string;
  footText: string;
  taxText: string;
  timeToPayDays: number;
  positions: readonly PlannedPosition[];
  /** The API's `total_cents`, never the positions added up. */
  totalCents: number;
}>;

/** A preview's warnings; `payer_changed` offers "Neu ermitteln". */
export type CheckWarnings = readonly Mark<WarningCode>[];

/** The API's preview as the check shows it. */
export type CheckView =
  | Readonly<{
      status: "ready";
      /** The server's handle of the previewed lessons and fingerprint, for the create. */
      checkId: string;
      payerName: string | null;
      invoice: PlannedInvoice;
      warnings: CheckWarnings;
    }>
  | Readonly<{
      status: "blocked";
      checkId: string;
      payerName: string | null;
      blockers: readonly Mark<BlockerCode>[];
      warnings: CheckWarnings;
    }>
  | Readonly<{
      status: "failed";
      message: string;
      /** A read failed on the way (a timeout, a server error): loading again is harmless. */
      retry: boolean;
    }>;

/**
 * How a create ended. `created` is the only one with a draft in sevDesk; `unknown` is the API's open outcome, which
 * its reconcile settles and the check never retries; `open` is one the site could not read (a timeout, a server
 * error, an answer off the contract), so the page was read again and nothing is retried; `outdated` reloads the
 * check and sends nothing.
 */
export type CreateView =
  | Readonly<{ status: "created"; invoiceId: string; drift: boolean }>
  | Readonly<{ status: "unknown"; invoiceId: string }>
  | Readonly<{ status: "failed" }>
  | Readonly<{ status: "dryRun"; invoice: PlannedInvoice }>
  | Readonly<{ status: "outdated" }>
  | Readonly<{ status: "refused"; message: string }>
  /** `stale`: the page could not be read again either. */
  | Readonly<{ status: "open"; stale?: true }>;

/** How "Neu ermitteln" ended; the check reloads after each. `stale`: the check was gone, nothing was sent. */
export type ResolveView =
  | Readonly<{ status: "resolved" }>
  | Readonly<{ status: "stale" }>
  | Readonly<{ status: "refused"; message: string }>
  | Readonly<{ status: "open" }>;

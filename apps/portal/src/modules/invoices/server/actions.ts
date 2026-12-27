"use server";

import { refresh } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import * as z from "zod/mini";

import { KnotumApiError, type KnotumApiClient } from "@knotum/api-client";
import { loggable } from "@knotum/server/log";
import { invoices } from "@/content/invoices";
import { formatBerlinDay, formatBerlinTime } from "@/lib/format";
import { apiFor, requireSession } from "@/modules/auth/server";

import {
  consequenceOf,
  RECORDINGS,
  type Candidate,
  type Recording,
  type RecordingState,
} from "../model/recordings";
import { logRecording, RECORDING_OPERATIONS } from "./log";

const copy = invoices.recordings;

/** The contract's form of an invoice id. */
const INVOICE_ID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Answer = { data?: unknown; error?: unknown; response: Response };

const invoice = (invoiceId: string) => ({
  params: { path: { invoice_id: invoiceId } },
});

/** The one API operation of each recording (A3, Actions per state); none carries a body. */
const OPERATIONS: Record<
  Recording,
  (api: KnotumApiClient, invoiceId: string) => Promise<Answer>
> = {
  refresh: (api, id) =>
    api.POST("/api/v1/billing/invoices/{invoice_id}/refresh", invoice(id)),
  discard: (api, id) =>
    api.POST("/api/v1/billing/invoices/{invoice_id}/discard", invoice(id)),
  markCancelled: (api, id) =>
    api.POST(
      "/api/v1/billing/invoices/{invoice_id}/mark-cancelled",
      invoice(id),
    ),
  reconcile: (api, id) =>
    api.POST("/api/v1/billing/invoices/{invoice_id}/reconcile", invoice(id)),
  acceptSevdeskAmount: (api, id) =>
    api.POST(
      "/api/v1/billing/invoices/{invoice_id}/accept-sevdesk-amount",
      invoice(id),
    ),
};

/** The invoice a recording answers, as far as the aside reads it: the screen re-reads the rest. */
const Invoice = z.object({
  id: z.string(),
  kind: z.string(),
});

/** Only a state the operation can actually return proves the recording (API v1.0.0, invoice_actions.py). */
const Recorded = {
  discard: z.extend(Invoice, { state: z.literal("discarded") }),
  markCancelled: z.extend(Invoice, { state: z.literal("cancelled") }),
  acceptSevdeskAmount: z.extend(Invoice, {
    state: z.literal("issued"),
    kind: z.literal("topup"),
  }),
};

const Refreshed = z.object({
  invoice: z.extend(Invoice, {
    state: z.enum(["created", "issued"]),
    sevdesk_missing: z.boolean(),
  }),
  differences: z.array(z.enum(["sum", "positions"])),
});

const Reconciled = z.object({
  invoice: z.extend(Invoice, {
    state: z.enum(["created", "failed", "pending", "unknown"]),
  }),
  candidates: z.array(
    z.object({
      sevdesk_invoice_id: z.string(),
      sevdesk_number: z.nullable(z.string()),
      sevdesk_total_cents: z.nullable(z.int()),
      sevdesk_created_at: z.nullable(z.iso.datetime({ offset: true })),
    }),
  ),
});

/**
 * Refusals the API answers with a 502 after a sevDesk read failed or was refused: the contract says each changes
 * nothing, so they are refusals with their message, not an open outcome.
 */
const SEVDESK_REFUSALS = new Set(["sevdesk_unavailable", "sevdesk_refused"]);

const messageFor = (code: string): string =>
  Object.hasOwn(copy.errors, code)
    ? copy.errors[code as keyof typeof copy.errors]
    : copy.failed;

/** What the aside shows of an answer the API confirmed, or null when the answer is off the contract. */
function answered(
  invoiceId: string,
  recording: Recording,
  data: unknown,
): { state: RecordingState; invoiceState: string } | null {
  if (recording === "reconcile") {
    const parsed = Reconciled.safeParse(data);
    if (!parsed.success || parsed.data.invoice.id !== invoiceId) return null;
    const { invoice: after, candidates } = parsed.data;
    return {
      invoiceState: after.state,
      state: {
        status: "reconciled",
        outcome:
          after.state === "created" || after.state === "failed"
            ? after.state
            : "undecided",
        candidates: candidates.map((candidate): Candidate => ({
          sevdeskId: candidate.sevdesk_invoice_id,
          number: candidate.sevdesk_number,
          totalCents: candidate.sevdesk_total_cents,
          createdAt:
            candidate.sevdesk_created_at === null
              ? null
              : `${formatBerlinDay(candidate.sevdesk_created_at)}, ${formatBerlinTime(candidate.sevdesk_created_at)}`,
        })),
        consequence: consequenceOf(after),
      },
    };
  }
  if (recording === "refresh") {
    const parsed = Refreshed.safeParse(data);
    if (!parsed.success || parsed.data.invoice.id !== invoiceId) return null;
    return {
      invoiceState: parsed.data.invoice.state,
      state: parsed.data.invoice.sevdesk_missing
        ? { status: "missing" }
        : {
            status: "done",
            recording,
            differences: parsed.data.differences,
          },
    };
  }
  const parsed = Recorded[recording].safeParse(data);
  if (!parsed.success || parsed.data.id !== invoiceId) return null;
  return {
    invoiceState: parsed.data.state,
    state: {
      status: "done",
      recording,
      differences: [],
      consequence: consequenceOf(parsed.data),
    },
  };
}

/**
 * A recording of A3's aside (docs/specs/admin-app.md, A3, Actions per state; I3), after its confirmation: one API
 * operation, no body. The API decides whether the invoice's state allows it. When it took the recording, the page
 * is read again and the aside shows the API's answer (a refresh's differences, a reconcile's outcome and candidates,
 * what the invoice's end means for its lessons or credit). A refusal, by its code, changes nothing; `invoice_state`
 * may come from a page that is out of date, so it reads the page again, and any other keeps the screen as it is. An
 * answer that leaves it open whether it happened (a timeout, a server error, an answer off the contract) reads the
 * page again and is never retried (Rules of the arc).
 */
export async function recordInvoice(
  invoiceId: string,
  recording: Recording,
): Promise<RecordingState> {
  const session = await requireSession({ role: "admin" });
  if (
    !INVOICE_ID.test(invoiceId) ||
    typeof recording !== "string" ||
    !Object.hasOwn(RECORDINGS, recording)
  ) {
    // The client's text stays out of the log: only an id of the contract's form.
    logRecording("invoice_recording invalid", {
      invoiceId: INVOICE_ID.test(invoiceId) ? invoiceId : undefined,
    });
    return {
      status: "refused",
      code: "validation_error",
      message: copy.failed,
    };
  }
  const operation = RECORDING_OPERATIONS[recording];

  let answer: Answer;
  try {
    answer = await OPERATIONS[recording](apiFor(session), invoiceId);
  } catch (error) {
    // The session ended: nothing was sent, and the login follows.
    unstable_rethrow(error);
    logRecording(
      `${operation} uncertain`,
      error instanceof KnotumApiError
        ? { invoiceId, cause: error.reason, requestId: error.requestId }
        : {
            invoiceId,
            cause: "unexpected",
            // The name only: a message may carry data.
            error: error instanceof Error ? error.name : typeof error,
          },
    );
    refresh();
    return { status: "uncertain", message: copy.uncertain };
  }

  const { status } = answer.response;
  if (answer.response.ok) {
    const shown =
      status === 200 ? answered(invoiceId, recording, answer.data) : null;
    refresh();
    if (shown === null) {
      logRecording(`${operation} uncertain`, {
        invoiceId,
        status,
        cause: "off_contract",
      });
      return { status: "uncertain", message: copy.uncertain };
    }
    logRecording(`${operation} confirmed`, {
      invoiceId,
      state: loggable(shown.invoiceState),
    });
    return shown.state;
  }

  // The client checked the envelope: an error without one throws above.
  const code = loggable((answer.error as { code: unknown }).code) ?? "";
  if (status >= 500 && !SEVDESK_REFUSALS.has(code)) {
    logRecording(`${operation} uncertain`, { invoiceId, status, code });
    refresh();
    return { status: "uncertain", message: copy.uncertain };
  }
  logRecording(`${operation} refused`, { invoiceId, status, code });
  if (code === "invoice_state") refresh();
  return { status: "refused", code, message: messageFor(code) };
}

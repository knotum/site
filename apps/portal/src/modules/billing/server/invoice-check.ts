import "server-only";

import * as z from "zod/mini";

import { KnotumApiError, type KnotumApiClient } from "@knotum/api-client";
import { loggable } from "@knotum/server/log";
import { billing } from "@/content/billing";
import { formatCalendarDay } from "@/lib/format";

import type {
  CheckView,
  CreateView,
  PlannedInvoice,
  ResolveView,
} from "../model/check";
import { BLOCKERS, marksOf, WARNINGS } from "./blocks";
import { keepCheck } from "./check-store";

const copy = billing.check;

const day = z.iso.date();
/** A blocker or warning of the preview, with the lessons it concerns. */
const Coded = z.object({ code: z.string(), lesson_ids: z.array(z.string()) });

/** The fields the check shows of the API's `PlannedInvoiceResponse`. */
const Planned = z.object({
  invoice_date: day,
  delivery_from: day,
  delivery_until: z.nullable(day),
  header: z.string(),
  head_text: z.string(),
  foot_text: z.string(),
  tax_text: z.string(),
  time_to_pay_days: z.int(),
  positions: z.array(
    z.object({
      lesson_id: z.string(),
      part_name: z.string(),
      description: z.string(),
      minutes: z.int(),
      rate_cents_per_hour: z.int(),
      amount_cents: z.int(),
    }),
  ),
  total_cents: z.int(),
});

/** The API's `InvoicePreviewResponse`, as far as the check reads it. */
const Preview = z.object({
  lesson_ids: z.array(z.string()).check(z.minLength(1)),
  payer_name: z.nullable(z.string()),
  blockers: z.array(Coded),
  warnings: z.array(Coded),
  invoice: z.nullable(Planned),
  // The create takes 64 hex characters only.
  fingerprint: z.nullable(z.string().check(z.regex(/^[0-9a-f]{64}$/))),
});

/** The fields of a stored invoice (`201`) the outcome needs. */
const Stored = z.object({
  id: z.string(),
  state: z.string(),
  drift: z.boolean(),
});

/** The dry run's `PlannedDraftResponse` (`200`): the draft it would have created. */
const Draft = z.object({ invoice: Planned });

const ENTITIES: Readonly<Record<string, string>> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: "\u00a0",
};

/**
 * A text the API sends as HTML (`head_text`, `foot_text`), as plain text: a paragraph or a line break is a new
 * line, every other tag goes, entities are read. The page renders it as text, so no markup from the API reaches it.
 */
export function plainText(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|li|h[1-6])\s*>/gi, "\n")
    .replace(/<[^>]*>/g, "")
    .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (entity, name: string) => {
      if (name.startsWith("#")) {
        const point = Number.parseInt(
          name.slice(name[1] === "x" || name[1] === "X" ? 2 : 1),
          name[1] === "x" || name[1] === "X" ? 16 : 10,
        );
        return Number.isInteger(point) && point > 0 && point <= 0x10ffff
          ? String.fromCodePoint(point)
          : entity;
      }
      return ENTITIES[name.toLowerCase()] ?? entity;
    })
    .replace(/[ \t]*\n[\s]*/g, "\n")
    .trim();
}

/**
 * A text of the planned invoice as the check shows it: sevDesk fills its `[%...%]` placeholders only when it
 * renders, so each reads as what will stand there. Nothing is worked out for them, no number and no date (AD-03).
 */
const readable = (text: string) =>
  text.replace(/\[%([^[\]]*)%\]/g, (_, name: string) =>
    Object.hasOwn(copy.placeholders, name)
      ? copy.placeholders[name]!
      : copy.placeholder,
  );

const calendarDay = (value: string) => {
  const formatted = formatCalendarDay(value);
  if (formatted === undefined) throw new Error(`${value} is no day.`);
  return formatted;
};

function toInvoice(planned: z.infer<typeof Planned>): PlannedInvoice {
  return {
    header: readable(planned.header),
    invoiceDate: calendarDay(planned.invoice_date),
    deliveryFrom: calendarDay(planned.delivery_from),
    deliveryUntil:
      planned.delivery_until === null
        ? null
        : calendarDay(planned.delivery_until),
    headText: readable(plainText(planned.head_text)),
    footText: readable(plainText(planned.foot_text)),
    taxText: readable(planned.tax_text),
    timeToPayDays: planned.time_to_pay_days,
    positions: planned.positions.map((position) => ({
      lessonId: position.lesson_id,
      partName: readable(position.part_name),
      description: readable(position.description),
      minutes: position.minutes,
      rateCentsPerHour: position.rate_cents_per_hour,
      amountCents: position.amount_cents,
    })),
    totalCents: planned.total_cents,
  };
}

const sameSet = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length &&
  new Set(a).size === a.length &&
  a.every((id) => b.includes(id));

/**
 * One API answer: its status, its body and the error's code, or no answer the site can read. The code goes into
 * log lines, so it is bounded (`loggable`).
 */
export type Answer =
  | { answered: true; status: number; data: unknown; code?: string }
  | { answered: false; cause: string; requestId: string };

export async function ask(
  call: () => Promise<{ data?: unknown; error?: unknown; response: Response }>,
): Promise<Answer> {
  try {
    const { data, error, response } = await call();
    const code = loggable(
      z.safeParse(z.object({ code: z.string() }), error).data?.code,
    );
    return { answered: true, status: response.status, data, code };
  } catch (error) {
    if (!(error instanceof KnotumApiError)) throw error;
    return { answered: false, cause: error.reason, requestId: error.requestId };
  }
}

/** The message of a refusal by its code, never its `detail`; a code without one shows the generic message. */
const messageFor = (code: string | undefined) =>
  (code !== undefined && Object.hasOwn(copy.errors, code)
    ? copy.errors[code]
    : undefined) ?? copy.generic;

/** How a preview, create or "Neu ermitteln" ended, for its one `[admin]` line: ids, status and codes only. */
export type Logged<Outcome extends string> = Readonly<{
  outcome: Outcome;
  context: Record<string, unknown>;
}>;

export type PreviewOutcome = "ready" | "blocked" | "refused" | "uncertain";

/**
 * The API's preview of these lessons (`POST /billing/invoices/preview`, SF5-4): a read that stores nothing. A
 * preview the check can show is kept on the server under a new check id with its `lesson_ids` and fingerprint,
 * the only ones a create sends (AD-15). An answer for other lessons than asked, or a ready one whose positions are
 * not its lessons, is off the contract: the check shows nothing it could create from.
 */
export async function previewCheck(
  api: KnotumApiClient,
  userId: string,
  lessonIds: readonly string[],
): Promise<{ view: CheckView } & Logged<PreviewOutcome>> {
  const path = "/api/v1/billing/invoices/preview";
  const answer = await ask(() =>
    api.POST(path, { body: { lesson_ids: [...lessonIds] } }),
  );
  const context = { lessonIds };
  const failed = (retry: boolean, message: string = copy.previewFailed) =>
    ({ status: "failed", message, retry }) as const;

  if (!answer.answered) {
    const { cause, requestId } = answer;
    return {
      view: failed(true),
      outcome: "uncertain",
      context: { ...context, cause, requestId },
    };
  }
  const { status, code } = answer;
  if (status !== 200) {
    // A refusal by code; a server error or sevDesk out of reach may pass, so loading again is offered.
    const retry = status >= 500;
    return {
      view: failed(
        retry,
        code !== undefined && Object.hasOwn(copy.errors, code)
          ? copy.errors[code]
          : copy.previewFailed,
      ),
      outcome: retry ? "uncertain" : "refused",
      context: { ...context, status, code },
    };
  }

  const preview = Preview.safeParse(answer.data);
  const body = preview.data;
  const ready = body?.blockers.length === 0;
  const consistent =
    body !== undefined &&
    sameSet(body.lesson_ids, lessonIds) &&
    (!ready ||
      (body.invoice !== null &&
        body.fingerprint !== null &&
        sameSet(
          body.invoice.positions.map((position) => position.lesson_id),
          body.lesson_ids,
        )));
  let invoice: PlannedInvoice | undefined;
  try {
    invoice = ready && body?.invoice ? toInvoice(body.invoice) : undefined;
  } catch {
    invoice = undefined;
  }
  if (!body || !consistent || (ready && invoice === undefined)) {
    return {
      view: failed(true),
      outcome: "uncertain",
      context: { ...context, status, cause: "off_contract" },
    };
  }

  const warnings = marksOf(WARNINGS, "warning", body.warnings);
  const checkId = keepCheck({
    userId,
    lessonIds: body.lesson_ids,
    fingerprint: ready ? body.fingerprint : null,
    payerChanged: body.warnings
      .filter((warning) => warning.code === "payer_changed")
      .flatMap((warning) => warning.lesson_ids)
      .filter((id) => body.lesson_ids.includes(id)),
  });
  const codes = {
    blockers: body.blockers.map((blocker) => loggable(blocker.code)),
    warnings: body.warnings.map((warning) => loggable(warning.code)),
  };
  if (ready && invoice !== undefined) {
    return {
      view: {
        status: "ready",
        checkId,
        payerName: body.payer_name,
        invoice,
        warnings,
      },
      outcome: "ready",
      context: { ...context, warnings: codes.warnings },
    };
  }
  return {
    view: {
      status: "blocked",
      checkId,
      payerName: body.payer_name,
      blockers: marksOf(BLOCKERS, "blocker", body.blockers),
      warnings,
    },
    outcome: "blocked",
    context: { ...context, ...codes },
  };
}

export type CreateOutcome =
  | "created"
  | "unknown"
  | "failed"
  | "dry_run"
  | "outdated"
  | "refused"
  | "uncertain";

/** The 502 codes the API sends before it stores anything (SF6-1): a refusal, not an open outcome. */
const REFUSED_BEFORE_STORING = new Set([
  "sevdesk_unavailable",
  "sevdesk_refused",
]);

/** The refusals that mean the block changed since the page was read: a lesson gone, charged, or blocked. */
const STALE_BLOCK = new Set([
  "lesson_not_found",
  "lesson_charged",
  "mixed_payers",
  "invoice_blocked",
]);

/**
 * The draft of a check (`POST /billing/invoices`, SF6-1): exactly the lessons the preview listed, with its
 * fingerprint (AD-14, AD-15). Only `created` holds a draft in sevDesk. A timeout, a server error or an answer off
 * the contract leaves it open whether one exists: never retried, the page is read again (Rules of the arc).
 * `refresh` says whether something may have changed that the page shows.
 */
export async function createDraft(
  api: KnotumApiClient,
  check: Readonly<{ lessonIds: readonly string[]; fingerprint: string }>,
): Promise<{ view: CreateView; refresh: boolean } & Logged<CreateOutcome>> {
  const answer = await ask(() =>
    api.POST("/api/v1/billing/invoices", {
      body: {
        lesson_ids: [...check.lessonIds],
        fingerprint: check.fingerprint,
      },
    }),
  );
  const context = { lessonIds: check.lessonIds };
  const open = (extra: Record<string, unknown>) =>
    ({
      view: { status: "open" },
      refresh: true,
      outcome: "uncertain",
      context: { ...context, ...extra },
    }) as const;

  if (!answer.answered) {
    return open({ cause: answer.cause, requestId: answer.requestId });
  }
  const { status, code, data } = answer;

  if (status === 201) {
    const stored = Stored.safeParse(data).data;
    if (!stored) return open({ status, cause: "off_contract" });
    const invoice = {
      invoiceId: loggable(stored.id),
      state: loggable(stored.state),
    };
    switch (stored.state) {
      case "created":
        return {
          view: {
            status: "created",
            invoiceId: stored.id,
            drift: stored.drift,
          },
          refresh: true,
          outcome: "created",
          context: { ...context, ...invoice, drift: stored.drift },
        };
      case "unknown":
        return {
          view: { status: "unknown", invoiceId: stored.id },
          refresh: true,
          outcome: "unknown",
          context: { ...context, ...invoice },
        };
      case "failed":
        return {
          view: { status: "failed" },
          refresh: true,
          outcome: "failed",
          context: { ...context, ...invoice },
        };
      default:
        // A state the create never answers with: whether sevDesk holds a draft is not proven.
        return open({ status, ...invoice, cause: "off_contract" });
    }
  }
  if (status === 200) {
    // The API's dry run: the planned draft, nothing stored and nothing sent.
    const draft = Draft.safeParse(data).data;
    let invoice: PlannedInvoice | undefined;
    try {
      invoice = draft ? toInvoice(draft.invoice) : undefined;
    } catch {
      invoice = undefined;
    }
    if (!invoice) return open({ status, cause: "off_contract" });
    return {
      view: { status: "dryRun", invoice },
      refresh: false,
      outcome: "dry_run",
      context: { ...context, status },
    };
  }
  if (status === 409 && code === "preview_outdated") {
    return {
      view: { status: "outdated" },
      refresh: true,
      outcome: "outdated",
      context: { ...context, status, code },
    };
  }
  if (
    status >= 400 &&
    (status < 500 || (code !== undefined && REFUSED_BEFORE_STORING.has(code)))
  ) {
    return {
      view: { status: "refused", message: messageFor(code) },
      // A refusal that says the block on the page is out of date: it is read again.
      refresh: code !== undefined && STALE_BLOCK.has(code),
      outcome: "refused",
      context: { ...context, status, code },
    };
  }
  return open({ status, code });
}

export type ResolveOutcome = "confirmed" | "refused" | "uncertain";

/**
 * "Neu ermitteln" on a `payer_changed` warning: one `POST /billing/lessons/{id}/resolve-payer` per lesson the
 * warning names, in order, stopping at the first that does not confirm. `log` gets one line right after each write:
 * should the session end before the next one, what was sent is logged.
 */
export async function resolvePayers(
  api: KnotumApiClient,
  lessonIds: readonly string[],
  log: (line: Logged<ResolveOutcome>) => void,
): Promise<ResolveView> {
  for (const lessonId of lessonIds) {
    const answer = await ask(() =>
      api.POST("/api/v1/billing/lessons/{lesson_id}/resolve-payer", {
        params: { path: { lesson_id: lessonId } },
      }),
    );
    if (!answer.answered) {
      const { cause, requestId } = answer;
      log({ outcome: "uncertain", context: { lessonId, cause, requestId } });
      return { status: "open" };
    }
    const { status, code } = answer;
    if (status >= 200 && status < 300) {
      log({ outcome: "confirmed", context: { lessonId } });
      continue;
    }
    if (status >= 500) {
      log({ outcome: "uncertain", context: { lessonId, status, code } });
      return { status: "open" };
    }
    log({ outcome: "refused", context: { lessonId, status, code } });
    return { status: "refused", message: messageFor(code) };
  }
  return { status: "resolved" };
}

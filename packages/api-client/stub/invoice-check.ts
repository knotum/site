/**
 * The stub's invoice check and create (docs/specs/admin-app.md, L5; the API's SF5-4 and SF6-1): the preview of a
 * selection of open lessons, the create of its draft with the preview's fingerprint, and `resolve-payer`. Plain
 * functions over one login's `InvoiceCheckState`, which `server.ts` keeps per login: a create charges its lessons
 * for that login only, so its block leaves "Bereit" there and every other login still sees the fixtures.
 *
 * The outcomes that need sevDesk or a race (a blocker turning up, a failed or unknown draft, the dry run, an
 * outdated preview, a server error) are reached through `POST /__stub/invoice-outcome`, a stub-only switch that
 * answers the login's next preview or create with the outcome named. It takes the login's bearer token, or
 * `?login=<username>` for the check by hand; per login, copies of a test running in parallel never switch each
 * other's outcome. Synthetic data only.
 */
import { createHash, randomUUID } from "node:crypto";

import type { components } from "../src/schema.ts";
import {
  billableLessons,
  payerBlocks,
  payerBlockSummary,
  previewBlockers,
} from "./fixtures.ts";

type Schemas = components["schemas"];
type Lesson = Schemas["LessonResponse"];
type PayerBlock = Schemas["PayerBlockResponse"];
type Preview = Schemas["InvoicePreviewResponse"];
type PlannedInvoice = Schemas["PlannedInvoiceResponse"];
type Invoice = Schemas["InvoiceResponse"];
type PlannedDraft = Schemas["PlannedDraftResponse"];
type ErrorBody = Schemas["ErrorResponse"];
type BlockerItem = Schemas["PreviewBlockerItem"];

/** An answer for `server.ts` to send. */
export type StubAnswer = { status: number; body: unknown };

/**
 * What one login did to the open lessons: lessons a create charged, lessons whose payer was resolved anew; every
 * create it sent (`GET /__stub/invoice-creates`), and the outcome its next preview and create answer with.
 */
export interface InvoiceCheckState {
  charged: Set<string>;
  resolved: Set<string>;
  creates: unknown[];
  next: { preview?: PreviewOutcome; create?: CreateOutcome };
}

export const newInvoiceCheckState = (): InvoiceCheckState => ({
  charged: new Set(),
  resolved: new Set(),
  creates: [],
  next: {},
});

/** What the next preview answers instead of its plan (`POST /__stub/invoice-outcome`). */
export const PREVIEW_OUTCOMES = [
  /** A blocker turned up since the block was read: `subject_without_part` on every lesson. */
  "blocker",
  "mixed_payers",
  "sevdesk_unavailable",
] as const;

/** What the next create answers instead of a `created` draft. */
export const CREATE_OUTCOMES = [
  "failed",
  "unknown",
  "dry_run",
  "preview_outdated",
  "lesson_charged",
  "invoice_blocked",
  "mixed_payers",
  "sevdesk_refused",
  /** A 503 that stores nothing: for the site, an outcome left open. */
  "server_error",
] as const;

export type PreviewOutcome = (typeof PREVIEW_OUTCOMES)[number];
export type CreateOutcome = (typeof CREATE_OUTCOMES)[number];

/** The fixtures' today: the stub plans every invoice on this Berlin day. */
const INVOICE_DATE = "2026-12-08";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The closed list of blockers, in the order the API reports them. */
const BLOCKER_ORDER: readonly Schemas["PreviewBlocker"][] = [
  "lesson_not_open",
  "lesson_not_ended",
  "payer_ambiguous",
  "payer_missing",
  "no_sevdesk_contact",
  "manual_payer",
  "prepaid_payer",
  "subject_without_part",
];

const error = (status: number, code: string): StubAnswer => ({
  status,
  body: { code, detail: `stub: ${code}` } satisfies ErrorBody,
});

const byStart = (a: Lesson, b: Lesson) =>
  Date.parse(a.starts_at) - Date.parse(b.starts_at);

/** A block as one login sees it: without the lessons it charged, its payer warning gone once resolved. */
function listedBlock(
  block: PayerBlock,
  state: InvoiceCheckState,
): PayerBlock | undefined {
  const open = block.lesson_ids.filter((id) => !state.charged.has(id));
  if (open.length === 0) return undefined;
  return {
    ...block,
    lesson_ids: open,
    lesson_count: open.length,
    warnings: block.warnings.flatMap((warning) => {
      const ids = warning.lesson_ids.filter((id) => !state.resolved.has(id));
      return ids.length === 0 ? [] : [{ ...warning, lesson_ids: ids }];
    }),
  };
}

/** The blocks of `payerBlocks` one login still lists, in the fixtures' order. */
export function listedBlocks(state: InvoiceCheckState): PayerBlock[] {
  return Object.values(payerBlocks).flatMap((block) => {
    const listed = listedBlock(block, state);
    return listed ? [listed] : [];
  });
}

/** The open lessons one login still lists: a charged lesson is no longer open. */
export const openLessons = (state: InvoiceCheckState): Lesson[] =>
  billableLessons.filter((lesson) => !state.charged.has(lesson.id));

/**
 * `GET /billing/billable-payers/summary` for one login, from the blocks it lists: the fixture's numbers, less what
 * its creates charged and as its deferrals moved them.
 */
export function summaryFor(blocks: PayerBlock[]) {
  const of = (blockState: PayerBlock["state"]) =>
    blocks.filter((block) => block.state === blockState);
  const total = (list: PayerBlock[]) =>
    list.reduce((sum, block) => sum + block.total_cents, 0);
  return {
    ...payerBlockSummary,
    ready_count: of("ready").length,
    ready_total_cents: total(of("ready")),
    deferred_count: of("deferred").length,
    deferred_total_cents: total(of("deferred")),
    blocked_count: of("blocked").length,
  };
}

/** The lesson ids of a body, as the contract takes them (1 to 100, each once), or undefined. */
function lessonIdsOf(body: unknown): string[] | undefined {
  const ids = (body as { lesson_ids?: unknown } | null)?.lesson_ids;
  if (
    !Array.isArray(ids) ||
    ids.length < 1 ||
    ids.length > 100 ||
    !ids.every((id) => typeof id === "string" && UUID.test(id)) ||
    new Set(ids).size !== ids.length
  ) {
    return undefined;
  }
  return ids as string[];
}

const berlinDay = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Europe/Berlin",
});
const berlinWhen = new Intl.DateTimeFormat("de-DE", {
  timeZone: "Europe/Berlin",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

/** The position's text, as the API writes it: day and time, the child's first name when several children. */
function describe(lesson: Lesson, severalChildren: boolean): string {
  const when = berlinWhen.format(new Date(lesson.starts_at));
  const child = lesson.student_name.split(" ")[0];
  return severalChildren ? `${when} Uhr, ${child}` : `${when} Uhr`;
}

function plan(
  lessons: Lesson[],
  payerName: string,
  totalCents: number,
): PlannedInvoice {
  const severalChildren =
    new Set(lessons.map((lesson) => lesson.student_id)).size > 1;
  const days = lessons.map((lesson) =>
    berlinDay.format(new Date(lesson.starts_at)),
  );
  const last = days.at(-1)!;
  return {
    invoice_date: INVOICE_DATE,
    delivery_from: days[0]!,
    delivery_until: last === days[0] ? null : last,
    header: "Rechnung Nr. [%RECHNUNGSNUMMER%]",
    head_text: `<p>Hallo ${payerName},</p><p>vielen Dank für die Nachhilfe. Hier die Rechnung &amp; die Termine:</p>`,
    foot_text:
      "<p>Bitte überweise den Betrag bis zum [%ZAHLUNGSZIEL%] unter Angabe der Rechnungsnummer.</p>",
    tax_text: "Gemäß § 19 UStG wird keine Umsatzsteuer berechnet.",
    time_to_pay_days: 14,
    positions: lessons.map((lesson) => ({
      lesson_id: lesson.id,
      student_id: lesson.student_id,
      part_name: `Nachhilfe ${lesson.subject}`,
      description: describe(lesson, severalChildren),
      minutes: lesson.minutes,
      quantity: String(lesson.minutes / 60),
      rate_cents_per_hour: lesson.rate_cents_per_hour,
      rate_source: lesson.rate_source,
      amount_cents: lesson.amount_cents,
    })),
    total_cents: totalCents,
  };
}

/**
 * The preview of a selection (`POST /billing/invoices/preview`), or the API's refusal: an unknown id is
 * `lesson_not_found`, lessons of two stored payers `mixed_payers`. Blockers and warnings come from the blocks the
 * lessons belong to, and those only the preview finds (`previewBlockers`); a lesson this login charged is
 * `lesson_not_open`. The total of a selection that is exactly a block is the block's `total_cents`, which differs
 * from its positions on purpose for the Becker family, as in L4.
 */
function previewOf(
  state: InvoiceCheckState,
  ids: string[],
  forced?: PreviewOutcome,
): { preview: Preview; lessons: Lesson[] } | StubAnswer {
  if (forced === "mixed_payers") return error(422, "mixed_payers");
  if (forced === "sevdesk_unavailable") {
    return error(502, "sevdesk_unavailable");
  }
  const lessons: Lesson[] = [];
  for (const id of ids) {
    const lesson = billableLessons.find((open) => open.id === id);
    if (!lesson) return error(404, "lesson_not_found");
    lessons.push(lesson);
  }
  lessons.sort(byStart);
  const payers = new Set(
    lessons.flatMap((lesson) => (lesson.payer_id ? [lesson.payer_id] : [])),
  );
  if (payers.size > 1) return error(422, "mixed_payers");
  const payer = lessons.find((lesson) => lesson.payer_id !== null);
  const selected = (list: readonly string[]) =>
    lessons.map((lesson) => lesson.id).filter((id) => list.includes(id));

  const blockers = new Map<string, string[]>();
  const block = (code: string, list: string[]) => {
    if (list.length > 0) {
      blockers.set(code, [...(blockers.get(code) ?? []), ...list]);
    }
  };
  block("lesson_not_open", selected([...state.charged]));
  for (const blocker of [
    ...Object.values(payerBlocks).flatMap((fixture) => fixture.blockers),
    ...previewBlockers,
  ]) {
    block(blocker.code, selected(blocker.lesson_ids));
  }
  if (forced === "blocker") {
    block("subject_without_part", selected(ids));
  }
  const blockerItems: BlockerItem[] = BLOCKER_ORDER.flatMap((code) => {
    const list = blockers.get(code);
    return list ? [{ code, lesson_ids: [...new Set(list)] }] : [];
  });
  const warnings = Object.values(payerBlocks).flatMap((fixture) =>
    fixture.warnings.flatMap((warning) => {
      const list = selected(warning.lesson_ids).filter(
        (id) => !state.resolved.has(id),
      );
      return list.length === 0 ? [] : [{ ...warning, lesson_ids: list }];
    }),
  );

  const lessonIds = lessons.map((lesson) => lesson.id);
  const whole = Object.values(payerBlocks).find(
    (fixture) =>
      fixture.lesson_ids.length === lessonIds.length &&
      fixture.lesson_ids.every((id) => lessonIds.includes(id)),
  );
  const totalCents =
    whole?.total_cents ??
    lessons.reduce((sum, lesson) => sum + lesson.amount_cents, 0);
  const invoice =
    blockerItems.length === 0
      ? plan(lessons, payer?.payer_name ?? "", totalCents)
      : null;
  // Changes with the selection, its payer, the amounts and every payer resolved anew, as the API's does.
  const fingerprint =
    invoice === null
      ? null
      : createHash("sha256")
          .update(
            JSON.stringify({
              lessonIds,
              payer: payer?.payer_id,
              resolved: lessonIds.filter((id) => state.resolved.has(id)),
              invoice,
            }),
          )
          .digest("hex");
  return {
    lessons,
    preview: {
      lesson_ids: lessonIds,
      payer_id: payer?.payer_id ?? null,
      payer_name: payer?.payer_name ?? null,
      blockers: blockerItems,
      warnings,
      invoice,
      fingerprint,
    },
  };
}

/** `POST /billing/invoices/preview`: stores nothing. */
export function previewInvoice(
  state: InvoiceCheckState,
  body: unknown,
  forced?: PreviewOutcome,
): StubAnswer {
  const ids = lessonIdsOf(body);
  if (!ids) return error(422, "validation_error");
  const result = previewOf(state, ids, forced);
  return "status" in result ? result : { status: 200, body: result.preview };
}

/**
 * `POST /billing/invoices`: repeats the preview, refuses a blocker (`invoice_blocked`), a charged lesson
 * (`lesson_charged`) and a fingerprint that no longer matches (`preview_outdated`); otherwise the draft as stored,
 * `201`, its lessons charged for this login unless it `failed`. In the dry run, `200` with the planned draft and
 * nothing charged.
 */
export function createInvoice(
  state: InvoiceCheckState,
  body: unknown,
  forced?: CreateOutcome,
): StubAnswer {
  const ids = lessonIdsOf(body);
  const fingerprint = (body as { fingerprint?: unknown } | null)?.fingerprint;
  if (
    !ids ||
    typeof fingerprint !== "string" ||
    !/^[0-9a-f]{64}$/.test(fingerprint)
  ) {
    return error(422, "validation_error");
  }
  switch (forced) {
    case "preview_outdated":
    case "lesson_charged":
      return error(409, forced);
    case "invoice_blocked":
    case "mixed_payers":
      return error(422, forced);
    case "sevdesk_refused":
      return error(502, forced);
    case "server_error":
      return error(503, "service_unavailable");
  }
  const result = previewOf(state, ids);
  if ("status" in result) return result;
  const { preview, lessons } = result;
  if (preview.lesson_ids.some((id) => state.charged.has(id))) {
    return error(409, "lesson_charged");
  }
  if (preview.invoice === null || preview.fingerprint === null) {
    return error(422, "invoice_blocked");
  }
  if (preview.fingerprint !== fingerprint) {
    return error(409, "preview_outdated");
  }
  if (forced === "dry_run") {
    const draft: PlannedDraft = {
      lesson_ids: preview.lesson_ids,
      payer_id: preview.payer_id!,
      invoice: preview.invoice,
      fingerprint,
      request: {
        method: "POST",
        url: "https://sevdesk.invalid/api/v1/Invoice/Factory/saveInvoice",
        body: { invoice: { header: preview.invoice.header } },
      },
    };
    return { status: 200, body: draft };
  }

  const invoiceState =
    forced === "failed" || forced === "unknown" ? forced : "created";
  if (invoiceState !== "failed") {
    for (const id of preview.lesson_ids) state.charged.add(id);
  }
  const id = randomUUID();
  const invoice: Invoice = {
    id,
    state: invoiceState,
    payer_id: preview.payer_id!,
    payer_name: preview.payer_name!,
    sevdesk_invoice_id: invoiceState === "created" ? "9001" : null,
    sevdesk_number: null,
    kind: "lessons",
    prepaid_account_id: null,
    invoice_date: preview.invoice.invoice_date,
    delivery_from: preview.invoice.delivery_from,
    delivery_until: preview.invoice.delivery_until,
    lesson_count: lessons.length,
    topup_minutes: null,
    hours_total: null,
    total_cents: preview.invoice.total_cents,
    sevdesk_total_cents:
      invoiceState === "created" ? preview.invoice.total_cents : null,
    drift: false,
    sevdesk_amount_differs: false,
    unpaid_over_14_days: false,
    sevdesk_missing: false,
    display_state: invoiceState === "created" ? "draft" : invoiceState,
    paid_cents: null,
    open_cents: null,
    due_on: null,
    created_at: new Date().toISOString(),
  };
  return { status: 201, body: invoice };
}

/**
 * `POST /billing/lessons/{id}/resolve-payer`: the CRM's payer stored anew. The stub's payers stay who they are, so
 * it only clears the lesson's `payer_changed` and changes the fingerprint of every preview holding it.
 */
export function resolvePayer(
  state: InvoiceCheckState,
  lessonId: string,
): StubAnswer {
  const lesson = billableLessons.find((open) => open.id === lessonId);
  if (!lesson) return error(404, "lesson_not_found");
  state.resolved.add(lessonId);
  const answer: Schemas["LessonPayerResponse"] = {
    lesson_id: lesson.id,
    student_id: lesson.student_id,
    billable: lesson.billable,
    payer_id: lesson.payer_id,
  };
  return { status: 200, body: answer };
}

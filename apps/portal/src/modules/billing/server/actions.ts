"use server";

import { refresh } from "next/cache";
import * as z from "zod/mini";

import { KnotumApiError } from "@knotum/api-client";
import { loggable } from "@knotum/server/log";

import { billing } from "@/content/billing";
import { ReadFailed } from "@/lib/read-pages";
import { apiFor, requireSession, type Session } from "@/modules/auth/server";

import type { CheckView, CreateView, ResolveView } from "../model/check";
import type { RunBlock, RunCreateView, RunList } from "../model/create-all";
import type { DeferralView } from "../model/deferral";
import type { SettleView } from "../model/settle";
import { readReadyBlocks } from "./blocks";
import { takeCheck, type StoredCheck } from "./check-store";
import { deferralWrites, type DeferralOutcome } from "./deferral";
import { createDraft, previewCheck, resolvePayers } from "./invoice-check";
import { logCheck, logDeferral, logSettle } from "./log";
import { settleWrite } from "./settle";

const copy = billing.deferral;

/** A block's lessons as the preview takes them: 1 to 100 ids, each once. */
const LessonIds = z.array(z.guid()).check(
  z.minLength(1),
  z.maxLength(100),
  z.refine((ids) => new Set(ids).size === ids.length),
);

/**
 * The check of a ready block (docs/specs/admin-app.md, AD-14 and L5): the API's preview of the block's lessons, a
 * read that stores nothing, so no refresh. The server keeps the lessons the preview listed and its fingerprint for
 * the create; the browser gets only the check's id. A check the dialog reloads drops the one it showed before.
 */
export async function previewInvoice(
  lessonIds: unknown,
  previousCheckId?: unknown,
): Promise<CheckView> {
  const session = await requireSession({ role: "admin" });
  // Taken and dropped: this person's check only, and a create of it now finds none.
  if (previousCheckId !== undefined) takeCheck(previousCheckId, session.userId);
  const ids = LessonIds.safeParse(lessonIds);
  if (!ids.success) {
    logCheck("invoice_preview invalid_input", {});
    return {
      status: "failed",
      message: billing.check.previewFailed,
      retry: false,
    };
  }
  const { view, outcome, context } = await previewCheck(
    apiFor(session),
    session.userId,
    ids.data,
  );
  logCheck(`invoice_preview ${outcome}`, context);
  return view;
}

/**
 * "Entwurf erstellen" in the check (AD-14, AD-15, L5): one `POST /billing/invoices` with exactly the lessons the
 * preview listed and its fingerprint, both taken from the server's check, never from the browser. A check is taken
 * once: a second create of the same preview sends nothing and reloads the check, as does an outdated preview. The
 * page is read again whenever the create may have changed what it shows, so a created block leaves "Bereit"; an
 * open outcome is never retried.
 */
export async function createInvoice(checkId: unknown): Promise<CreateView> {
  const session = await requireSession({ role: "admin" });
  const check = takeCreatable(checkId, session);
  return check === null ? { status: "outdated" } : createFrom(session, check);
}

type CreatableCheck = Readonly<{
  lessonIds: StoredCheck["lessonIds"];
  fingerprint: string;
}>;

/** This person's check, taken for its one create; null when there is none, or its preview had a blocker. */
function takeCreatable(
  checkId: unknown,
  session: Session,
): CreatableCheck | null {
  const check = takeCheck(checkId, session.userId);
  if (check === undefined || check.fingerprint === null) {
    logCheck("invoice_create no_check", {});
    return null;
  }
  return { lessonIds: check.lessonIds, fingerprint: check.fingerprint };
}

async function createFrom(
  session: Session,
  check: CreatableCheck,
): Promise<CreateView> {
  const {
    view,
    refresh: changed,
    outcome,
    context,
  } = await createDraft(apiFor(session), check);
  logCheck(`invoice_create ${outcome}`, context);
  if (changed) refresh();
  return view;
}

/**
 * "Neu ermitteln" on the check's `payer_changed` (A2, "The check"): the CRM's payer stored anew on each lesson the
 * warning names, taken from the server's check; then the page is read again, and the browser reloads the check.
 */
export async function resolveCheckPayers(
  checkId: unknown,
): Promise<ResolveView> {
  const session = await requireSession({ role: "admin" });
  const check = takeCheck(checkId, session.userId);
  if (check === undefined || check.payerChanged.length === 0) {
    logCheck("resolve_payer no_check", {});
    return { status: "stale" };
  }
  const view = await resolvePayers(
    apiFor(session),
    check.payerChanged,
    ({ outcome, context }) => logCheck(`resolve_payer ${outcome}`, context),
  );
  refresh();
  return view;
}

/**
 * The context of a failed read of the ready blocks: the API's cause and request id; a refusal's operation, status
 * and code (`ReadFailed`, bounded); or an answer off the contract. Anything else is no read failure and throws.
 */
function readFailure(error: unknown): Record<string, unknown> {
  if (error instanceof KnotumApiError) {
    return { cause: error.reason, requestId: error.requestId };
  }
  if (error instanceof ReadFailed) {
    return { cause: "refused", read: loggable(error.message) };
  }
  if (error instanceof z.core.$ZodError) return { cause: "off_contract" };
  throw error;
}

/**
 * The start of "Alle erstellen" (docs/specs/admin-app.md, L8): every block in state `ready`, as the server reads
 * it now, never as the browser saw it; blocked and deferred blocks are not offered. The browser then asks each
 * block's own preview (`previewInvoice`) and creates each through its own check (`createReadyInvoice`), in order. A read
 * that stores nothing: no refresh. A failed read is logged with its cause only.
 */
export async function listReadyBlocks(): Promise<RunList> {
  const session = await requireSession({ role: "admin" });
  try {
    return {
      status: "listed",
      blocks: await readReadyBlocks(apiFor(session)),
    };
  } catch (error) {
    logCheck("invoice_run_list uncertain", readFailure(error));
    return { status: "failed" };
  }
}

/**
 * One create of "Alle erstellen" (L8): as `createInvoice`, but only while the check's lessons are still in a block in
 * state `ready`. The API's create takes the lessons of a deferred block too, and the admin confirms a whole list here,
 * so a block deferred since the list was read (in another tab) must drop out: the server reads the ready blocks once
 * more right before the create. When they cannot be read, nothing is created.
 */
export async function createReadyInvoice(
  checkId: unknown,
): Promise<RunCreateView> {
  const session = await requireSession({ role: "admin" });
  const check = takeCreatable(checkId, session);
  if (check === null) return { status: "outdated" };
  const { lessonIds } = check;
  let ready: RunBlock[];
  try {
    ready = await readReadyBlocks(apiFor(session));
  } catch (error) {
    logCheck("invoice_create not_checked", {
      lessonIds,
      ...readFailure(error),
    });
    return { status: "notChecked" };
  }
  if (
    !ready.some((block) =>
      lessonIds.every((id) => block.lessonIds.includes(id)),
    )
  ) {
    logCheck("invoice_create not_ready", { lessonIds });
    return { status: "notReady" };
  }
  return createFrom(session, check);
}

const PartyId = z.guid();
const Day = z.iso.date();

/**
 * The `[admin]` line of a deferral write: the party's id and the outcome's status, the API's code (bounded by
 * `loggable` where the answer is read), the failure's cause or request id.
 */
function logWrite(
  operation: "deferral_put" | "deferral_delete",
  partyId: string,
  { result, ...context }: DeferralOutcome,
) {
  logDeferral(`${operation} ${result}`, { partyId, ...context });
}

/** What the popover or the button shows after a write: by the API's code, never its `detail`. */
function viewOf(
  outcome: DeferralOutcome,
  messages: { open: string; failed: string },
): DeferralView {
  switch (outcome.result) {
    case "confirmed":
      return { status: "done" };
    case "uncertain":
      return { status: "open", message: messages.open };
    case "refused":
      return {
        status: "refused",
        message:
          (Object.hasOwn(copy.errors, outcome.code)
            ? copy.errors[outcome.code]
            : undefined) ?? messages.failed,
      };
  }
}

/**
 * "Zurückstellen" (docs/specs/admin-app.md, L7): one `PUT /billing/parties/{party_id}/deferral` with the day of
 * the choice the server offered, sent as it came: "Nächster Termin" is the block's `until_next_lesson`, the API's.
 * Once the API confirmed it the page is read again and the block moves to "Zurückgestellt"; a refusal keeps the
 * popover with its message and changes nothing, except that a day already reached reads the page again, so the
 * choices are those of the new day; an uncertain answer reads the page again and is never retried.
 */
export async function deferBlock(
  partyId: unknown,
  until: unknown,
): Promise<DeferralView> {
  const session = await requireSession({ role: "admin" });
  const party = PartyId.safeParse(partyId);
  const day = Day.safeParse(until);
  if (!party.success || !day.success) {
    logDeferral("deferral_put invalid_input", {});
    return { status: "refused", message: copy.failed };
  }
  const outcome = await deferralWrites.defer(
    apiFor(session),
    party.data,
    day.data,
  );
  logWrite("deferral_put", party.data, outcome);
  if (
    outcome.result !== "refused" ||
    outcome.code === "deferral_not_after_today"
  ) {
    refresh();
  }
  return viewOf(outcome, { open: copy.open, failed: copy.failed });
}

/**
 * "Jetzt abrechnen" on a deferred block (L7): one `DELETE /billing/parties/{party_id}/deferral`, then the page is
 * read again and the block is back in "Bereit". A refusal shows its message; an uncertain answer reads the page
 * again and is never retried.
 */
export async function releaseBlock(partyId: unknown): Promise<DeferralView> {
  const session = await requireSession({ role: "admin" });
  const party = PartyId.safeParse(partyId);
  if (!party.success) {
    logDeferral("deferral_delete invalid_input", {});
    return { status: "refused", message: copy.releaseFailed };
  }
  const outcome = await deferralWrites.release(apiFor(session), party.data);
  logWrite("deferral_delete", party.data, outcome);
  if (outcome.result !== "refused") refresh();
  return viewOf(outcome, {
    open: copy.releaseOpen,
    failed: copy.releaseFailed,
  });
}

const AccountId = z.guid();
const settleCopy = billing.settle;

/**
 * "Mit Vorkasse verrechnen" on a prepaid block (docs/specs/admin-app.md, Q12 and L11): one
 * `POST /billing/prepaid-accounts/{account_id}/settle` with the block's `prepaid_account_id` as the server offered
 * it, and nothing else; the API charges every open lesson in the account's window and may leave a negative balance.
 * Once the API confirmed it the page is read again and the block leaves "Bereit"; a settle that charged nothing
 * says so. A refusal keeps the dialog with its message and changes nothing; an uncertain answer reads the page
 * again and is never retried. Any admin may send any GUID-shaped account: acceptable, as the role check runs
 * first, Next checks the server action's origin, and the API's settle is idempotent and charges only what its own
 * rules assign to that account.
 */
export async function settlePrepaid(accountId: unknown): Promise<SettleView> {
  const session = await requireSession({ role: "admin" });
  const account = AccountId.safeParse(accountId);
  if (!account.success) {
    logSettle("prepaid_settle invalid_input", {});
    return { status: "refused", message: settleCopy.failed };
  }
  const outcome = await settleWrite(apiFor(session), account.data);
  const { result, ...context } = outcome;
  logSettle(`prepaid_settle ${result}`, {
    accountId: account.data,
    ...context,
  });
  switch (outcome.result) {
    case "confirmed":
      refresh();
      return outcome.lessonIds.length > 0
        ? { status: "done" }
        : { status: "nothing", message: settleCopy.nothing };
    case "uncertain":
      refresh();
      return { status: "open", message: settleCopy.open };
    case "refused":
      return {
        status: "refused",
        message:
          (Object.hasOwn(settleCopy.errors, outcome.code)
            ? settleCopy.errors[outcome.code]
            : undefined) ?? settleCopy.failed,
      };
  }
}

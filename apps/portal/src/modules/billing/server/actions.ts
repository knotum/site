"use server";

import { refresh } from "next/cache";
import * as z from "zod/mini";

import { billing } from "@/content/billing";
import { apiFor, requireSession } from "@/modules/auth/server";

import type { CheckView, CreateView, ResolveView } from "../model/check";
import { takeCheck } from "./check-store";
import { createDraft, previewCheck, resolvePayers } from "./invoice-check";
import { logCheck } from "./log";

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
  const check = takeCheck(checkId, session.userId);
  if (check === undefined || check.fingerprint === null) {
    logCheck("invoice_create no_check", {});
    return { status: "outdated" };
  }
  const {
    view,
    refresh: changed,
    outcome,
    context,
  } = await createDraft(apiFor(session), {
    lessonIds: check.lessonIds,
    fingerprint: check.fingerprint,
  });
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
  const { view, lines } = await resolvePayers(
    apiFor(session),
    check.payerChanged,
  );
  for (const { outcome, context } of lines) {
    logCheck(`resolve_payer ${outcome}`, context);
  }
  refresh();
  return view;
}

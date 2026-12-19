"use client";

import { X } from "lucide-react";
import {
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  useId,
  useRef,
  useState,
  type RefObject,
} from "react";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@knotum/ui/data/table";
import { Dialog } from "@knotum/ui/overlays/dialog";
import { Button } from "@knotum/ui/primitives/button";
import { IconButton } from "@knotum/ui/primitives/icon-button";
import { TextLink } from "@knotum/ui/primitives/link";
import { Tag } from "@knotum/ui/primitives/tag";
import { Heading } from "@knotum/ui/typography/heading";
import { Text } from "@knotum/ui/typography/text";
import { billing } from "@/content/billing";
import { formatCents } from "@/lib/format";
import { routes } from "@/lib/routes";

import type {
  CheckTarget,
  CheckView,
  CreateView,
  PlannedInvoice,
} from "../model/check";
import {
  createInvoice,
  previewInvoice,
  resolveCheckPayers,
} from "../server/actions";
import { labelOf } from "./payer-block";

const copy = billing.check;

/** A check the API previewed: one that can create, or one with blockers. */
type ShownView = Extract<CheckView, { status: "ready" | "blocked" }>;
type Outcome = Exclude<CreateView, { status: "outdated" }>;

/**
 * Where the check stands: the preview loading; the preview shown, or its failure; a create or "Neu ermitteln"
 * running on a shown check; a create's outcome. `note` says why a check was reloaded.
 */
type Phase =
  | Readonly<{ step: "loading"; note?: string }>
  | Readonly<{ step: "check"; view: CheckView; note?: string }>
  | Readonly<{ step: "busy"; view: ShownView; action: "create" | "resolve" }>
  | Readonly<{ step: "done"; outcome: Outcome }>;

/** The address of an invoice's detail in A3 (docs/specs/admin-app.md, A3: `?rechnung=<id>`). */
const invoiceHref = (id: string) =>
  `${routes.admin.invoices}?${new URLSearchParams({ rechnung: id })}`;

/** The planned invoice: its dates, texts, positions and the API's total, never the positions added up. */
function PlannedInvoiceView({ invoice }: { invoice: PlannedInvoice }) {
  const delivery =
    invoice.deliveryUntil === null
      ? invoice.deliveryFrom
      : `${invoice.deliveryFrom} – ${invoice.deliveryUntil}`;
  return (
    <div className="flex flex-col gap-3">
      <Text size="small" className="font-semibold">
        {invoice.header}
      </Text>
      <dl className="flex flex-wrap gap-x-6 gap-y-1 text-small">
        {(
          [
            [copy.invoiceDate, invoice.invoiceDate],
            [copy.delivery, delivery],
            [copy.timeToPay, copy.days(invoice.timeToPayDays)],
          ] as const
        ).map(([term, value]) => (
          <div key={term} className="flex gap-2">
            <dt className="text-ink-soft">{term}</dt>
            <dd className="tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      <Text size="small" className="whitespace-pre-line">
        {invoice.headText}
      </Text>
      <Table
        label={copy.positions}
        columns={["xl", "fill", "sm", "md", "md"]}
        className="border-y border-line"
      >
        <TableHead>
          <TableRow>
            <TableHeader>{copy.columns.part}</TableHeader>
            <TableHeader>{copy.columns.description}</TableHeader>
            <TableHeader>{copy.columns.minutes}</TableHeader>
            <TableHeader align="end">{copy.columns.rate}</TableHeader>
            <TableHeader align="end">{copy.columns.amount}</TableHeader>
          </TableRow>
        </TableHead>
        <TableBody>
          {invoice.positions.map((position) => (
            <TableRow key={position.lessonId}>
              <TableCell truncate title={position.partName}>
                {position.partName}
              </TableCell>
              <TableCell truncate title={position.description}>
                {position.description}
              </TableCell>
              <TableCell numeric>
                {billing.minutes.replace("{minutes}", String(position.minutes))}
              </TableCell>
              <TableCell numeric align="end">
                {copy.rate.replace(
                  "{rate}",
                  formatCents(position.rateCentsPerHour),
                )}
              </TableCell>
              <TableCell numeric align="end">
                {formatCents(position.amountCents)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <Text
        size="small"
        className="flex justify-end gap-4 font-semibold tabular-nums"
      >
        <span>{copy.total}</span>
        <span>{formatCents(invoice.totalCents)}</span>
      </Text>
      <Text size="caption" tone="muted">
        {invoice.taxText}
      </Text>
      <Text size="small" className="whitespace-pre-line">
        {invoice.footText}
      </Text>
    </div>
  );
}

/** The check's marks: the blockers, which stop the create, and the warnings, which do not. */
function CheckMarks({
  view,
  resolve,
}: {
  view: ShownView;
  resolve?: React.ReactNode;
}) {
  return (
    <>
      {view.status === "blocked" ? (
        <ul aria-label={copy.blockers} className="flex flex-wrap gap-1.5">
          {view.blockers.map((code) => (
            <li key={code}>
              <Tag tone="critical">{labelOf(billing.blockers, code)}</Tag>
            </li>
          ))}
        </ul>
      ) : null}
      {view.warnings.length > 0 ? (
        <div className="flex flex-wrap items-center gap-3">
          <ul aria-label={copy.warnings} className="flex flex-wrap gap-1.5">
            {view.warnings.map((code) => (
              <li key={code}>
                <Tag tone="caution">{labelOf(billing.warnings, code)}</Tag>
              </li>
            ))}
          </ul>
          {resolve}
        </div>
      ) : null}
    </>
  );
}

/** A message the check announces: `alert` for what went wrong, `status` for the rest. */
function Message({
  tone,
  children,
}: {
  tone: "alert" | "status";
  children: React.ReactNode;
}) {
  return (
    <Text
      role={tone}
      size="small"
      tone="inherit"
      className={
        tone === "alert"
          ? "font-semibold text-on-status-critical"
          : "font-semibold"
      }
    >
      {children}
    </Text>
  );
}

/** What a create ended with, in its own words; only `created` says a draft exists. */
function OutcomeView({ outcome }: { outcome: Outcome }) {
  switch (outcome.status) {
    case "created":
      return (
        <>
          <Message tone="status">{copy.created}</Message>
          {outcome.drift ? <Message tone="alert">{copy.drift}</Message> : null}
          <TextLink href={invoiceHref(outcome.invoiceId)}>
            {copy.toInvoices}
          </TextLink>
        </>
      );
    case "unknown":
      return (
        <>
          <Message tone="status">{copy.unknown}</Message>
          <TextLink href={invoiceHref(outcome.invoiceId)}>
            {copy.toInvoices}
          </TextLink>
        </>
      );
    case "failed":
      return <Message tone="alert">{copy.failed}</Message>;
    case "dryRun":
      return (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <Tag tone="info">{copy.dryRunMark}</Tag>
            <Message tone="status">{copy.dryRun}</Message>
          </div>
          <PlannedInvoiceView invoice={outcome.invoice} />
        </>
      );
    case "refused":
      return <Message tone="alert">{outcome.message}</Message>;
    case "open":
      return <Message tone="alert">{copy.open}</Message>;
  }
}

/**
 * The check of one ready block (docs/specs/admin-app.md, AD-14 and L5): the API's preview of its lessons, then one
 * create per click. While a create or "Neu ermitteln" runs, a further click is ignored and the button says so
 * (`aria-disabled`, still focusable), and the dialog does not close. An outdated preview reloads the check and
 * sends nothing; no outcome is ever retried from here.
 */
function InvoiceCheck({
  target,
  onClose,
  onBusyChange,
}: {
  target: CheckTarget;
  onClose: () => void;
  onBusyChange: (busy: boolean) => void;
}) {
  const [phase, setPhase] = useState<Phase>({ step: "loading" });
  const [loads, setLoads] = useState(0);
  /**
   * Set from a create's or a resolve's click until its answer. The phase turns `busy` only on React's next render;
   * the ref also drops a click that arrives before it. A second create would be a second invoice.
   */
  const inFlight = useRef(false);
  const outcomeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let current = true;
    previewInvoice(target.lessonIds).then(
      (view) =>
        current &&
        setPhase((previous) => ({
          step: "check",
          view,
          note: previous.step === "loading" ? previous.note : undefined,
        })),
      () =>
        current &&
        setPhase({
          step: "check",
          view: { status: "failed", message: copy.previewFailed, retry: true },
        }),
    );
    return () => {
      current = false;
    };
  }, [target.lessonIds, loads]);

  // An outcome replaces the buttons that were focused: focus moves to it, so it is read and Escape still works.
  useEffect(() => {
    if (phase.step === "done") outcomeRef.current?.focus();
  }, [phase.step]);

  const reload = (note?: string) => {
    setPhase({ step: "loading", note });
    setLoads((count) => count + 1);
  };

  async function run(
    view: ShownView,
    action: "create" | "resolve",
    work: () => Promise<void>,
  ) {
    if (inFlight.current) return;
    inFlight.current = true;
    onBusyChange(true);
    setPhase({ step: "busy", view, action });
    try {
      await work();
    } finally {
      inFlight.current = false;
      onBusyChange(false);
    }
  }

  const create = (view: ShownView) =>
    run(view, "create", async () => {
      let outcome: CreateView;
      try {
        outcome = await createInvoice(view.checkId);
      } catch {
        // The action's answer was lost on the way: a draft may exist.
        outcome = { status: "open" };
      }
      if (outcome.status === "outdated") reload(copy.outdated);
      else setPhase({ step: "done", outcome });
    });

  const resolve = (view: ShownView) =>
    run(view, "resolve", async () => {
      let note: string | undefined;
      try {
        const resolved = await resolveCheckPayers(view.checkId);
        if (resolved.status === "refused") note = resolved.message;
        if (resolved.status === "open") note = copy.resolveOpen;
      } catch {
        note = copy.resolveOpen;
      }
      reload(note);
    });

  if (phase.step === "loading") {
    return (
      <div className="flex flex-col gap-3">
        {phase.note ? <Message tone="status">{phase.note}</Message> : null}
        <Text role="status" size="small" tone="muted">
          {copy.loading}
        </Text>
      </div>
    );
  }

  if (phase.step === "done") {
    return (
      <div className="flex flex-col gap-4">
        <div
          ref={outcomeRef}
          tabIndex={-1}
          className="flex flex-col gap-3 outline-none"
        >
          <OutcomeView outcome={phase.outcome} />
        </div>
        <div className="flex justify-end">
          <Button type="button" variant="outline" size="sm" onClick={onClose}>
            {copy.close}
          </Button>
        </div>
      </div>
    );
  }

  const { view } = phase;
  if (view.status === "failed") {
    return (
      <div className="flex flex-col gap-4">
        <Message tone="alert">{view.message}</Message>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="ghost" size="sm" onClick={onClose}>
            {copy.close}
          </Button>
          {view.retry ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => reload()}
            >
              {copy.retry}
            </Button>
          ) : null}
        </div>
      </div>
    );
  }

  const busy = phase.step === "busy" ? phase.action : undefined;
  return (
    <div className="flex flex-col gap-4">
      {phase.step === "check" && phase.note ? (
        <Message tone="status">{phase.note}</Message>
      ) : null}
      {view.payerName === null ? null : (
        <Text size="small" className="font-semibold">
          {copy.payer.replace("{payer}", view.payerName)}
        </Text>
      )}
      <CheckMarks
        view={view}
        resolve={
          view.warnings.includes("payer_changed") ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              aria-disabled={busy !== undefined || undefined}
              className="aria-disabled:opacity-60"
              onClick={() => resolve(view)}
            >
              {copy.resolvePayer}
            </Button>
          ) : undefined
        }
      />
      {view.status === "ready" ? (
        <PlannedInvoiceView invoice={view.invoice} />
      ) : null}
      {busy === "create" ? (
        <Text role="status" size="small" tone="muted">
          {copy.creating}
        </Text>
      ) : null}
      <div className="flex flex-wrap justify-end gap-2">
        <Button type="button" variant="ghost" size="sm" onClick={onClose}>
          {view.status === "ready" ? copy.cancel : copy.close}
        </Button>
        {view.status === "ready" ? (
          <Button
            type="button"
            variant="secondary"
            size="sm"
            aria-disabled={busy !== undefined || undefined}
            className="aria-disabled:opacity-60"
            onClick={() => create(view)}
          >
            {copy.create.replace("{sum}", formatCents(view.invoice.totalCents))}
          </Button>
        ) : null}
      </div>
    </div>
  );
}

type OpenCheck = (target: CheckTarget, trigger: HTMLElement) => void;

const CheckOpener = createContext<OpenCheck | null>(null);

/**
 * Holds the check's dialog for the ready blocks below it, so the dialog and a create's outcome stay when the page
 * is read again and the created block leaves "Bereit". Focus moves into the dialog when it opens and back to the
 * block's button when it closes, by "Abbrechen", "Schließen" or Escape; when the block has left, to the element
 * `fallbackFocusId` names. While a create runs, the dialog does not close.
 */
export function InvoiceCheckProvider({
  fallbackFocusId,
  children,
}: {
  fallbackFocusId: string;
  children: React.ReactNode;
}) {
  const [state, setState] = useState<{
    open: boolean;
    opening: number;
    target?: CheckTarget;
  }>({ open: false, opening: 0 });
  const trigger = useRef<HTMLElement | null>(null);
  const busy = useRef(false);
  const titleId = useId();

  const openCheck = useCallback<OpenCheck>((target, element) => {
    trigger.current = element;
    setState((previous) => ({
      open: true,
      opening: previous.opening + 1,
      target,
    }));
  }, []);
  const close = useCallback(() => {
    if (!busy.current) setState((previous) => ({ ...previous, open: false }));
  }, []);
  const trackBusy = useCallback((running: boolean) => {
    busy.current = running;
  }, []);
  const fallback = useMemo(
    () => ({
      get current() {
        return document.getElementById(fallbackFocusId);
      },
    }),
    [fallbackFocusId],
  );

  return (
    <CheckOpener value={openCheck}>
      {children}
      <Dialog
        open={state.open}
        onClose={close}
        labelledBy={titleId}
        returnFocusRef={trigger}
        fallbackFocusRef={fallback as RefObject<HTMLElement | null>}
        className="max-h-dvh max-w-3xl overflow-y-auto"
      >
        <div className="mb-4 flex items-center justify-between gap-3">
          <Heading as="h2" size="title" id={titleId}>
            {copy.title}
          </Heading>
          <IconButton size="sm" aria-label={copy.close} onClick={close}>
            <X aria-hidden className="size-4" />
          </IconButton>
        </div>
        {state.target === undefined ? null : (
          <InvoiceCheck
            key={state.opening}
            target={state.target}
            onClose={close}
            onBusyChange={trackBusy}
          />
        )}
      </Dialog>
    </CheckOpener>
  );
}

/** "Rechnung erstellen · sum" on a ready block (A2): opens the check; the sum is the block's, the API's. */
export function CreateInvoiceButton({ target }: { target: CheckTarget }) {
  const openCheck = use(CheckOpener);
  if (openCheck === null) {
    throw new Error("CreateInvoiceButton needs an InvoiceCheckProvider.");
  }
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      aria-haspopup="dialog"
      onClick={(event) => openCheck(target, event.currentTarget)}
    >
      {copy.button.replace("{sum}", formatCents(target.totalCents))}
    </Button>
  );
}

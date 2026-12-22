"use client";

import { X } from "lucide-react";
import {
  createContext,
  use,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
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
import {
  useCloseOnceSeen,
  useFallbackFocus,
  useFreshOutcome,
  useHoldOnClose,
} from "@/lib/list-change";
import { routes } from "@/lib/routes";
import { uncertainWhenLost } from "@/lib/submit-form";

import type {
  CheckTarget,
  CheckView,
  CreateView,
  PlannedInvoice,
  ResolveView,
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
/** A create's outcome the check shows; `outdated` reloads the check instead. */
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

/** The writes; an answer that never reached the browser counts as open: a draft may exist, a payer be stored. */
export const createOrOpen = uncertainWhenLost(
  createInvoice,
  (reread): CreateView =>
    reread ? { status: "open" } : { status: "open", stale: true },
);
const resolveOrOpen = uncertainWhenLost(
  resolveCheckPayers,
  (): ResolveView => ({ status: "open" }),
);

/** The address of an invoice's detail in A3 (docs/specs/admin-app.md, A3: `?rechnung=<id>`). */
const invoiceHref = (id: string) =>
  `${routes.admin.invoices}?${new URLSearchParams({ rechnung: id })}`;

/**
 * The planned invoice: its dates, texts, positions and the API's total, never the positions added up. `compact`
 * leaves out the header and the texts, which "Alle erstellen" (L8) would repeat for every block.
 */
export function PlannedInvoiceView({
  invoice,
  compact = false,
}: {
  invoice: PlannedInvoice;
  compact?: boolean;
}) {
  const delivery =
    invoice.deliveryUntil === null
      ? invoice.deliveryFrom
      : `${invoice.deliveryFrom} – ${invoice.deliveryUntil}`;
  return (
    <div className="flex flex-col gap-3">
      {compact ? null : (
        <Text size="small" className="font-semibold">
          {invoice.header}
        </Text>
      )}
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
      {compact ? null : (
        <Text size="small" className="whitespace-pre-line">
          {invoice.headText}
        </Text>
      )}
      <Table
        label={copy.positions}
        columns={["fill", "fill", "sm", "md", "md"]}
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
              <TableCell>{position.partName}</TableCell>
              <TableCell>{position.description}</TableCell>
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
      {compact ? null : (
        <>
          <Text size="caption" tone="muted">
            {invoice.taxText}
          </Text>
          <Text size="small" className="whitespace-pre-line">
            {invoice.footText}
          </Text>
        </>
      )}
    </div>
  );
}

/** The check's marks: the blockers, which stop the create, and the warnings, which do not. */
export function CheckMarks({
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

/**
 * A message the check announces: `alert` for what went wrong, `status` for the rest. `live` false shows it in the
 * same words without a live region of its own, where one region already announces (L8's run).
 */
export function Message({
  tone,
  live = true,
  children,
}: {
  tone: "alert" | "status";
  live?: boolean;
  children: React.ReactNode;
}) {
  return (
    <Text
      role={live ? tone : undefined}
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

/** An outcome nobody knows yet, marked as such: neither a draft nor a failure. */
function OpenOutcome({
  live,
  href,
  children,
}: {
  live: boolean;
  href: string;
  children: React.ReactNode;
}) {
  return (
    <>
      <Tag tone="caution" className="self-start">
        {copy.openMark}
      </Tag>
      <Message tone="alert" live={live}>
        {children}
      </Message>
      <TextLink href={href}>{copy.toInvoices}</TextLink>
    </>
  );
}

/**
 * What a create ended with, in its own words; only `created` says a draft exists, and the dry run shows the draft
 * it planned. An outcome that is still open carries its own mark, so it never reads like a failure, and leads to A3,
 * where it is settled. `live` as for `Message`.
 */
export function OutcomeView({
  outcome,
  live = true,
}: {
  outcome: Outcome;
  live?: boolean;
}) {
  switch (outcome.status) {
    case "created":
      return (
        <>
          <Message tone="status" live={live}>
            {copy.created}
          </Message>
          {outcome.drift ? (
            <Message tone="alert" live={live}>
              {copy.drift}
            </Message>
          ) : null}
          <TextLink href={invoiceHref(outcome.invoiceId)}>
            {copy.toInvoices}
          </TextLink>
        </>
      );
    case "unknown":
      return (
        <OpenOutcome live={live} href={invoiceHref(outcome.invoiceId)}>
          {copy.unknown}
        </OpenOutcome>
      );
    case "failed":
      return (
        <Message tone="alert" live={live}>
          {copy.failed}
        </Message>
      );
    case "dryRun":
      return (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <Tag tone="info">{copy.dryRunMark}</Tag>
            <Message tone="status" live={live}>
              {copy.dryRun}
            </Message>
          </div>
          <PlannedInvoiceView invoice={outcome.invoice} />
        </>
      );
    case "refused":
      return (
        <Message tone="alert" live={live}>
          {outcome.message}
        </Message>
      );
    case "open":
      return (
        <OpenOutcome live={live} href={routes.admin.invoices}>
          {outcome.stale ? copy.openStale : copy.open}
        </OpenOutcome>
      );
  }
}

/**
 * The check of one ready block (docs/specs/admin-app.md, AD-14 and L5): the API's preview of its lessons, then one
 * create per click. While a create or "Neu ermitteln" runs, a further click is ignored and the buttons say so
 * (`aria-disabled`, still focusable), and the dialog does not close. An outdated preview reloads the check and
 * sends nothing; no outcome is ever retried from here. What the check says while it loads, creates or reloads goes
 * into one live region that stays mounted, so it is announced; when a reload takes the focused button away, focus
 * moves to the element `anchorId` names. An outcome or a note takes the place of the button just pressed: for a moment
 * after it shows, the dialog neither closes nor sends, so a double click does not take it away. The preview opens under
 * the pointer as well: for the same moment it sends nothing, so the second click never creates an invoice unread.
 */
function InvoiceCheck({
  target,
  anchorId,
  onClose,
  onBusyChange,
}: {
  target: CheckTarget;
  anchorId: string;
  onClose: () => void;
  onBusyChange: (busy: boolean) => void;
}) {
  const [phase, setPhase] = useState<Phase>({ step: "loading" });
  const [loads, setLoads] = useState(0);
  /**
   * Set from a create's or a resolve's click until its answer is on screen. The phase turns `busy`, and later shows
   * the answer, only on React's next render; the ref also drops a click that arrives before it. A second create would
   * be a second invoice, or say of the first one that nothing was created.
   */
  const inFlight = useRef(false);
  useLayoutEffect(() => {
    if (phase.step !== "busy") inFlight.current = false;
  }, [phase.step]);
  /** The check the dialog shows: a reload drops it on the server. */
  const shownCheck = useRef<string | undefined>(undefined);
  const root = useRef<HTMLDivElement>(null);
  const outcomeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let current = true;
    previewInvoice(target.lessonIds, shownCheck.current).then(
      (view) => {
        if (!current) return;
        shownCheck.current = "checkId" in view ? view.checkId : undefined;
        setPhase((previous) => ({
          step: "check",
          view,
          note: previous.step === "loading" ? previous.note : undefined,
        }));
      },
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

  const note =
    phase.step === "loading" || phase.step === "check" ? phase.note : undefined;
  const fresh = useFreshOutcome(phase.step === "done" || note !== undefined);
  const busy = phase.step === "busy" || fresh;
  const unread = useFreshOutcome(phase.step === "check");
  // A layout effect: the dialog knows before the next click.
  useLayoutEffect(() => onBusyChange(busy), [busy, onBusyChange]);

  const reload = (note?: string) => {
    // The focused button leaves with the check: focus stays in the dialog, on its title.
    if (root.current?.contains(document.activeElement)) {
      document.getElementById(anchorId)?.focus();
    }
    setPhase({ step: "loading", note });
    setLoads((count) => count + 1);
  };

  async function run(
    view: ShownView,
    action: "create" | "resolve",
    work: () => Promise<void>,
  ) {
    if (inFlight.current || fresh || unread) return;
    inFlight.current = true;
    setPhase({ step: "busy", view, action });
    await work();
  }

  const create = (view: ShownView) =>
    run(view, "create", async () => {
      const outcome = await createOrOpen(view.checkId);
      if (outcome.status === "outdated") reload(copy.outdated);
      else setPhase({ step: "done", outcome });
    });

  const resolve = (view: ShownView) =>
    run(view, "resolve", async () => {
      const resolved = await resolveOrOpen(view.checkId);
      switch (resolved.status) {
        case "resolved":
          return reload();
        case "refused":
          return reload(resolved.message);
        case "open":
          return reload(copy.resolveOpen);
        case "stale":
          return reload(copy.resolveStale);
      }
    });

  const progress =
    phase.step === "loading"
      ? copy.loading
      : phase.step === "busy" && phase.action === "create"
        ? copy.creating
        : undefined;

  return (
    <div ref={root}>
      <div role="status">
        {note ? (
          <Text size="small" tone="inherit" className="mb-3 font-semibold">
            {note}
          </Text>
        ) : null}
        {progress ? (
          <Text size="small" tone="muted" className="mb-3">
            {progress}
          </Text>
        ) : null}
      </div>
      <CheckBody
        phase={phase}
        busy={busy}
        unread={unread}
        outcomeRef={outcomeRef}
        onClose={onClose}
        onRetry={() => reload()}
        onCreate={create}
        onResolve={resolve}
      />
    </div>
  );
}

/** What the check shows below its live region. While `busy`, its buttons neither close nor send; `unread`, none sends. */
function CheckBody({
  phase,
  busy: isBusy,
  unread,
  outcomeRef,
  onClose,
  onRetry,
  onCreate,
  onResolve,
}: {
  phase: Phase;
  busy: boolean;
  unread: boolean;
  outcomeRef: RefObject<HTMLDivElement | null>;
  onClose: () => void;
  onRetry: () => void;
  onCreate: (view: ShownView) => void;
  onResolve: (view: ShownView) => void;
}) {
  if (phase.step === "loading") return null;
  const busy = isBusy || undefined;
  const held = isBusy || unread || undefined;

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
          <Button
            type="button"
            variant="outline"
            size="sm"
            aria-disabled={busy}
            className="aria-disabled:opacity-60"
            onClick={onClose}
          >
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
            <Button type="button" variant="outline" size="sm" onClick={onRetry}>
              {copy.retry}
            </Button>
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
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
              aria-disabled={held}
              className="aria-disabled:opacity-60"
              onClick={() => onResolve(view)}
            >
              {copy.resolvePayer}
            </Button>
          ) : undefined
        }
      />
      {view.status === "ready" ? (
        <PlannedInvoiceView invoice={view.invoice} />
      ) : null}
      <div className="flex flex-wrap justify-end gap-2">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          aria-disabled={busy}
          className="aria-disabled:opacity-60"
          onClick={onClose}
        >
          {view.status === "ready" ? copy.cancel : copy.close}
        </Button>
        {view.status === "ready" ? (
          <Button
            type="button"
            variant="secondary"
            size="sm"
            aria-disabled={held}
            className="aria-disabled:opacity-60"
            onClick={() => onCreate(view)}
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
 * `fallbackFocusId` names, or to `<main>`. While a create runs, the dialog does not close.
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
  useHoldOnClose(state.open);
  const trigger = useRef<HTMLElement | null>(null);
  /** The ref closes nothing while a create runs, at once; the state marks the X as busy. */
  const busy = useRef(false);
  const [running, setRunning] = useState(false);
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
  const dismiss = useCloseOnceSeen(state.open, close);
  const trackBusy = useCallback((now: boolean) => {
    busy.current = now;
    setRunning(now);
  }, []);
  const fallback = useFallbackFocus(fallbackFocusId);

  return (
    <CheckOpener value={openCheck}>
      {children}
      <Dialog
        open={state.open}
        onClose={dismiss}
        labelledBy={titleId}
        returnFocusRef={trigger}
        fallbackFocusRef={fallback}
        className="max-h-dvh max-w-4xl overflow-y-auto"
      >
        <div className="mb-4 flex items-center justify-between gap-3">
          <Heading
            as="h2"
            size="title"
            id={titleId}
            tabIndex={-1}
            className="outline-none"
          >
            {copy.title}
          </Heading>
          <IconButton
            size="sm"
            aria-label={copy.close}
            aria-disabled={running || undefined}
            className="aria-disabled:opacity-60"
            onClick={dismiss}
          >
            <X aria-hidden className="size-4" />
          </IconButton>
        </div>
        {state.target === undefined ? null : (
          <InvoiceCheck
            key={state.opening}
            target={state.target}
            anchorId={titleId}
            onClose={dismiss}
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

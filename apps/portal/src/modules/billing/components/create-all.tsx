"use client";

import { X } from "lucide-react";
import { unstable_rethrow, useRouter } from "next/navigation";
import {
  createContext,
  use,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

import { Dialog } from "@knotum/ui/overlays/dialog";
import { Button } from "@knotum/ui/primitives/button";
import { Card } from "@knotum/ui/primitives/card";
import { IconButton } from "@knotum/ui/primitives/icon-button";
import { Tag } from "@knotum/ui/primitives/tag";
import { Heading } from "@knotum/ui/typography/heading";
import { Text } from "@knotum/ui/typography/text";
import { billing } from "@/content/billing";
import {
  useCloseOnceSeen,
  useFallbackFocus,
  useFreshOutcome,
  useHoldOnClose,
} from "@/lib/list-change";
import { uncertainWhenLost } from "@/lib/submit-form";

import type { CheckView } from "../model/check";
import {
  createInOrder,
  stopsRun,
  type RunBlock,
  type RunCreateView,
  type RunList,
  type RunResult,
} from "../model/create-all";
import {
  createReadyInvoice,
  listReadyBlocks,
  previewInvoice,
} from "../server/actions";
import {
  CheckMarks,
  Message,
  OutcomeView,
  PlannedInvoiceView,
} from "./invoice-check";

const copy = billing.createAll;

/** The run's creates; an answer that never reached the browser counts as open: a draft may exist. */
const createOrOpen = uncertainWhenLost(
  createReadyInvoice,
  (reread): RunCreateView =>
    reread ? { status: "open" } : { status: "open", stale: true },
);

/** One block of the run: its preview once loaded, its outcome once the run reached it, a reloaded check. */
type Entry = Readonly<{
  block: RunBlock;
  check?: CheckView;
  result?: RunResult;
  /** The check reloaded after `preview_outdated`: shown, never created in this run. */
  reloaded?: CheckView;
}>;

/**
 * Where the run stands: the ready blocks being read, or their read failed; the previews loading one by one; every
 * preview shown; the creates running one by one, or an outdated block's check reloading between them; the run
 * over: all settled, an open outcome on its last block, stopped at one before others, or at an unreadable list.
 */
type Phase =
  | Readonly<{ step: "listing" }>
  | Readonly<{ step: "listFailed" }>
  | Readonly<{ step: "previewing"; count: number; total: number }>
  | Readonly<{ step: "check" }>
  | Readonly<{ step: "running"; count: number; total: number }>
  | Readonly<{ step: "reloading" }>
  | Readonly<{ step: "done"; ended: keyof typeof copy.ended }>;

/** What the dialog's title says. */
type Stage = keyof typeof copy.titles;

/** A block the run named "Übersprungen": its preview turned up a blocker or failed, or it was no longer ready. */
const wasSkipped = ({ check, result }: Entry) =>
  check?.status !== "ready" || result?.status === "notReady";

/**
 * `created` only for a run that went through and left a draft; `open` when its last block's outcome is open and no
 * block was left out; any other open outcome or a failed read stopped it.
 */
function stageOf(phase: Phase, entries: readonly Entry[]): Stage {
  if (phase.step === "running" || phase.step === "reloading") return "running";
  if (phase.step !== "done") return "check";
  if (phase.ended === "open" && !entries.some(wasSkipped)) return "open";
  if (phase.ended !== "settled") return "stopped";
  return entries.some(({ result }) => result?.status === "created")
    ? "created"
    : "none";
}

/** The entries with `change` on the block `key`. */
const changed =
  (key: string, change: Partial<Entry>) => (entries: readonly Entry[]) =>
    entries.map((entry) =>
      entry.block.key === key ? { ...entry, ...change } : entry,
    );

/** A block's preview; a lost answer is a failed one, which loading again may mend. */
async function previewOf(lessonIds: readonly string[]): Promise<CheckView> {
  try {
    return await previewInvoice(lessonIds);
  } catch (error) {
    unstable_rethrow(error);
    return {
      status: "failed",
      message: billing.check.previewFailed,
      retry: true,
    };
  }
}

/** A check the run shows for a block: its plan and warnings, or why the block is skipped. */
function EntryCheck({ check }: { check: CheckView }) {
  if (check.status === "failed") {
    return (
      <Message tone="alert" live={false}>
        {`${copy.skipped}: ${check.message}`}
      </Message>
    );
  }
  return (
    <>
      {check.status === "blocked" ? (
        <Tag tone="critical" className="self-start">
          {copy.skipped}
        </Tag>
      ) : null}
      {/* The listing's name may differ from the payer the API invoices. */}
      {check.payerName === null ? null : (
        <Text size="small" className="font-semibold">
          {billing.check.payer.replace("{payer}", check.payerName)}
        </Text>
      )}
      <CheckMarks view={check} />
      {check.status === "ready" ? (
        <PlannedInvoiceView invoice={check.invoice} compact />
      ) : null}
    </>
  );
}

/** One block of the run: its title, then its outcome once it has one, else its preview. */
function EntryView({ entry }: { entry: Entry }) {
  const { block, check, result, reloaded } = entry;
  const headingId = useId();
  return (
    <Card asChild surface="flat">
      <section aria-labelledby={headingId} className="flex flex-col gap-3 p-4">
        <Heading as="h3" size="card-title-sm" id={headingId}>
          {block.title}
        </Heading>
        {result === undefined ? (
          check === undefined ? (
            <Text size="small" tone="muted">
              {copy.waiting}
            </Text>
          ) : (
            <EntryCheck check={check} />
          )
        ) : result.status === "notRun" ||
          result.status === "notReady" ||
          result.status === "notChecked" ? (
          <Message
            tone={result.status === "notRun" ? "status" : "alert"}
            live={false}
          >
            {copy[result.status]}
          </Message>
        ) : result.status === "outdated" ? (
          <>
            <Message tone="alert" live={false}>
              {copy.outdated}
            </Message>
            {reloaded === undefined ? null : <EntryCheck check={reloaded} />}
          </>
        ) : (
          <OutcomeView outcome={result} live={false} />
        )}
      </section>
    </Card>
  );
}

/**
 * The run of "Alle erstellen" (docs/specs/admin-app.md, L8): the server reads every block in state `ready`, then
 * each block's own preview loads in turn; a block whose preview shows a blocker or fails is named and skipped.
 * Confirming creates each previewed block once, in order, through its own check, and shows each outcome in the
 * check's words. A block that is no longer ready by then (deferred in another tab, say) is skipped, and the run stops
 * when the server cannot check that. An outdated preview reloads that block's check and creates nothing for it; an `unknown` or open
 * outcome stops the run. While it runs, a further click is ignored and the dialog does not close; afterwards the
 * page is read again. Should the dialog leave the page meanwhile (back, a swipe), no further create is sent. Progress
 * goes into one live region that stays mounted, the blocks' messages into none of their own; when the run ends,
 * focus moves to its result, as the buttons that held it leave.
 */
function CreateAllCheck({
  onClose,
  onBusyChange,
  onStageChange,
}: {
  onClose: () => void;
  onBusyChange: (busy: boolean) => void;
  /** Tells the dialog's title where the run stands. */
  onStageChange: (stage: Stage) => void;
}) {
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>({ step: "listing" });
  const [entries, setEntries] = useState<readonly Entry[]>([]);
  const [loads, setLoads] = useState(0);
  /**
   * Set from the confirming click on: one opening runs once. The phase turns `running`, and later `done`, only on
   * React's next render; the ref also drops a click that arrives before it. A second run would send each create again.
   */
  const started = useRef(false);
  /** False once the dialog left the page: the run sends no further create. */
  const alive = useRef(true);
  const resultRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  useEffect(() => {
    let current = true;
    void (async () => {
      let list: RunList;
      try {
        list = await listReadyBlocks();
      } catch (error) {
        unstable_rethrow(error);
        list = { status: "failed" };
      }
      if (!current) return;
      if (list.status === "failed") {
        setPhase({ step: "listFailed" });
        return;
      }
      const { blocks } = list;
      setEntries(blocks.map((block) => ({ block })));
      for (const [index, block] of blocks.entries()) {
        setPhase({
          step: "previewing",
          count: index + 1,
          total: blocks.length,
        });
        const check = await previewOf(block.lessonIds);
        if (!current) return;
        setEntries(changed(block.key, { check }));
      }
      setPhase({ step: "check" });
    })();
    return () => {
      current = false;
    };
  }, [loads]);

  // The result takes the place of the button just pressed: a double click does not close the dialog on it.
  const fresh = useFreshOutcome(phase.step === "done");
  // The question may open under the pointer: that double click does not confirm it unread either.
  const unread = useFreshOutcome(phase.step === "check");
  const running = phase.step === "running" || phase.step === "reloading";
  const busy = running || fresh;
  // Closing the tab mid-run would hide which drafts exist: the browser asks first.
  useEffect(() => {
    if (!running) return;
    const ask = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", ask);
    return () => window.removeEventListener("beforeunload", ask);
  }, [running]);
  useLayoutEffect(() => onBusyChange(busy), [busy, onBusyChange]);
  const stage = stageOf(phase, entries);
  useLayoutEffect(() => onStageChange(stage), [stage, onStageChange]);

  useEffect(() => {
    if (phase.step === "done") resultRef.current?.focus();
  }, [phase.step]);

  async function run() {
    if (started.current || unread) return;
    started.current = true;
    const ready = entries.flatMap(({ block, check }) =>
      check?.status === "ready"
        ? [{ key: block.key, checkId: check.checkId, block }]
        : [],
    );
    let open = false;
    let notRun = false;
    let notChecked = false;
    let count = 0;
    setPhase({ step: "running", count: 1, total: ready.length });
    for await (const { key, result } of createInOrder(
      ready,
      createOrOpen,
      () => alive.current,
    )) {
      count += 1;
      if (result.status === "notRun") notRun = true;
      else if (result.status === "notChecked") notChecked = true;
      else if (stopsRun(result)) open = true;
      setEntries(changed(key, { result }));
      if (result.status === "outdated" && alive.current) {
        setPhase({ step: "reloading" });
        const block = ready.find((entry) => entry.key === key)!.block;
        const reloaded = await previewOf(block.lessonIds);
        setEntries(changed(key, { reloaded }));
      }
      if (count < ready.length) {
        setPhase({ step: "running", count: count + 1, total: ready.length });
      }
    }
    // Not reached when the session ended meanwhile: the login follows, and nothing says that the run is over.
    setPhase({
      step: "done",
      ended: notChecked
        ? "notChecked"
        : open
          ? notRun
            ? "stopped"
            : "open"
          : "settled",
    });
    if (alive.current) router.refresh();
  }

  const progress =
    phase.step === "listing"
      ? copy.listing
      : phase.step === "previewing"
        ? copy.previewing(phase.count, phase.total)
        : phase.step === "running"
          ? copy.creating(phase.count, phase.total)
          : phase.step === "reloading"
            ? billing.check.loading
            : undefined;
  const canCreate =
    phase.step !== "done" &&
    entries.some(({ check }) => check?.status === "ready");
  const confirmable = phase.step === "check" || running;

  return (
    <div className="flex flex-col gap-4">
      <div role="status">
        {progress ? (
          <Text size="small" tone="muted">
            {progress}
          </Text>
        ) : null}
      </div>
      {phase.step === "done" ? (
        <div ref={resultRef} tabIndex={-1} className="outline-none">
          <Message
            tone={phase.ended === "settled" ? "status" : "alert"}
            live={false}
          >
            {copy.ended[phase.ended]}
          </Message>
        </div>
      ) : null}
      {phase.step === "listFailed" ? (
        <Message tone="alert">{copy.listFailed}</Message>
      ) : null}
      {phase.step === "check" && entries.length === 0 ? (
        <Text size="small" tone="muted">
          {copy.empty}
        </Text>
      ) : null}
      {entries.length > 0 ? (
        <ol aria-label={copy.blocks} className="flex flex-col gap-3">
          {entries.map((entry) => (
            <li key={entry.block.key}>
              <EntryView entry={entry} />
            </li>
          ))}
        </ol>
      ) : null}
      <div className="flex flex-wrap justify-end gap-2">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          aria-disabled={busy || undefined}
          className="aria-disabled:opacity-60"
          onClick={onClose}
        >
          {phase.step === "check" && canCreate
            ? billing.check.cancel
            : billing.check.close}
        </Button>
        {phase.step === "listFailed" ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              setPhase({ step: "listing" });
              setLoads((value) => value + 1);
            }}
          >
            {billing.check.retry}
          </Button>
        ) : null}
        {confirmable && canCreate ? (
          <Button
            type="button"
            variant="secondary"
            size="sm"
            aria-disabled={busy || unread || undefined}
            className="aria-disabled:opacity-60"
            onClick={() => void run()}
          >
            {copy.confirm}
          </Button>
        ) : null}
      </div>
    </div>
  );
}

type OpenRun = (trigger: HTMLElement) => void;

const RunOpener = createContext<OpenRun | null>(null);

/**
 * Holds the dialog of "Alle erstellen" above the aside's error boundary, so the run and its outcomes stay when the
 * page is read again and the created blocks leave "Bereit". Focus moves into the dialog when it opens and back to
 * the button when it closes, by "Schließen", "Abbrechen" or Escape; when the button has left (nothing is ready
 * any more), to the element `fallbackFocusId` names. While the run creates, the dialog does not close, and while
 * it is open a second run cannot start.
 */
export function CreateAllProvider({
  fallbackFocusId,
  children,
}: {
  fallbackFocusId: string;
  children: React.ReactNode;
}) {
  const [state, setState] = useState<{ open: boolean; opening: number }>({
    open: false,
    opening: 0,
  });
  useHoldOnClose(state.open);
  const trigger = useRef<HTMLElement | null>(null);
  /** Set at once on opening: a second click before the dialog renders starts no second run. */
  const isOpen = useRef(false);
  /** The ref closes nothing while the run creates, at once; the state marks the X as busy. */
  const busy = useRef(false);
  const [running, setRunning] = useState(false);
  const [stage, setStage] = useState<Stage>("check");
  const titleId = useId();

  const openRun = useCallback<OpenRun>((element) => {
    if (isOpen.current) return;
    isOpen.current = true;
    trigger.current = element;
    setState((previous) => ({ open: true, opening: previous.opening + 1 }));
  }, []);
  const close = useCallback(() => {
    if (busy.current) return;
    isOpen.current = false;
    setState((previous) => ({ ...previous, open: false }));
  }, []);
  const dismiss = useCloseOnceSeen(state.open, close);
  const trackBusy = useCallback((now: boolean) => {
    busy.current = now;
    setRunning(now);
  }, []);
  const fallback = useFallbackFocus(fallbackFocusId);

  return (
    <RunOpener value={openRun}>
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
            {copy.titles[stage]}
          </Heading>
          <IconButton
            size="sm"
            aria-label={billing.check.close}
            aria-disabled={running || undefined}
            className="aria-disabled:opacity-60"
            onClick={dismiss}
          >
            <X aria-hidden className="size-4" />
          </IconButton>
        </div>
        {state.opening === 0 ? null : (
          <CreateAllCheck
            key={state.opening}
            onClose={dismiss}
            onBusyChange={trackBusy}
            onStageChange={setStage}
          />
        )}
      </Dialog>
    </RunOpener>
  );
}

/**
 * "Alle erstellen" in the aside (A2): opens the run. It creates drafts only and says so, like L5's check; the label
 * after the API's `sending_enabled` (AD-04) comes with the send itself (I4).
 */
export function CreateAllButton() {
  const openRun = use(RunOpener);
  if (openRun === null) {
    throw new Error("CreateAllButton needs a CreateAllProvider.");
  }
  return (
    <Button
      type="button"
      variant="primary"
      size="sm"
      aria-haspopup="dialog"
      className="mt-3"
      onClick={(event) => openRun(event.currentTarget)}
    >
      {copy.button}
    </Button>
  );
}

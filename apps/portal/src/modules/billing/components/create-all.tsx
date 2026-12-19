"use client";

import { X } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  createContext,
  use,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type RefObject,
} from "react";

import { Dialog } from "@knotum/ui/overlays/dialog";
import { Button } from "@knotum/ui/primitives/button";
import { Card } from "@knotum/ui/primitives/card";
import { IconButton } from "@knotum/ui/primitives/icon-button";
import { Tag } from "@knotum/ui/primitives/tag";
import { Heading } from "@knotum/ui/typography/heading";
import { Text } from "@knotum/ui/typography/text";
import { billing } from "@/content/billing";

import type { CheckView, CreateView } from "../model/check";
import {
  createInOrder,
  stopsRun,
  type RunBlock,
  type RunList,
  type RunResult,
} from "../model/create-all";
import {
  createInvoice,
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
 * preview shown; the creates running one by one; the run over, or stopped at an open outcome.
 */
type Phase =
  | Readonly<{ step: "listing" }>
  | Readonly<{ step: "listFailed" }>
  | Readonly<{ step: "previewing"; count: number; total: number }>
  | Readonly<{ step: "check" }>
  | Readonly<{ step: "running"; count: number; total: number }>
  | Readonly<{ step: "done"; stopped: boolean }>;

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
  } catch {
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
      <Message tone="alert">{`${copy.skipped}: ${check.message}`}</Message>
    );
  }
  return (
    <>
      {check.status === "blocked" ? (
        <Tag tone="critical" className="self-start">
          {copy.skipped}
        </Tag>
      ) : null}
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
        ) : result.status === "notRun" ? (
          <Message tone="status">{copy.notRun}</Message>
        ) : result.status === "outdated" ? (
          <>
            <Message tone="alert">{copy.outdated}</Message>
            {reloaded === undefined ? null : <EntryCheck check={reloaded} />}
          </>
        ) : (
          <OutcomeView outcome={result} plan={false} />
        )}
      </section>
    </Card>
  );
}

/**
 * The run of "Alle erstellen" (docs/specs/admin-app.md, L8): the server reads every block in state `ready`, then
 * each block's own preview loads in turn; a block whose preview shows a blocker or fails is named and skipped.
 * Confirming creates each previewed block once, in order, through its own check, and shows each outcome in the
 * check's words. An outdated preview reloads that block's check and creates nothing for it; an `unknown` or open
 * outcome stops the run. While it runs, a further click is ignored and the dialog does not close; afterwards the
 * page is read again. Progress goes into one live region that stays mounted; when the run ends, focus moves to its
 * result, as the buttons that held it leave.
 */
function CreateAllCheck({
  sending,
  onClose,
  onBusyChange,
}: {
  sending: boolean;
  onClose: () => void;
  onBusyChange: (busy: boolean) => void;
}) {
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>({ step: "listing" });
  const [entries, setEntries] = useState<readonly Entry[]>([]);
  const [loads, setLoads] = useState(0);
  /**
   * Set from the confirming click until the run ends. The phase turns `running` only on React's next render; the
   * ref also drops a click that arrives before it. A second run would send each create again.
   */
  const inFlight = useRef(false);
  const resultRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let current = true;
    void (async () => {
      let list: RunList;
      try {
        list = await listReadyBlocks();
      } catch {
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

  useEffect(() => {
    if (phase.step === "done") resultRef.current?.focus();
  }, [phase.step]);

  /** One create; a lost answer leaves it open whether a draft exists: the page is read again, nothing retried. */
  const createOne = async (checkId: string): Promise<CreateView> => {
    try {
      return await createInvoice(checkId);
    } catch {
      router.refresh();
      return { status: "open" };
    }
  };

  async function run() {
    if (inFlight.current) return;
    inFlight.current = true;
    onBusyChange(true);
    const ready = entries.flatMap(({ block, check }) =>
      check?.status === "ready"
        ? [{ key: block.key, checkId: check.checkId, block }]
        : [],
    );
    let stopped = false;
    let count = 0;
    setPhase({ step: "running", count: 1, total: ready.length });
    try {
      for await (const { key, result } of createInOrder(ready, createOne)) {
        count += 1;
        if (result.status !== "notRun" && stopsRun(result)) stopped = true;
        setEntries(changed(key, { result }));
        if (result.status === "outdated") {
          const block = ready.find((entry) => entry.key === key)!.block;
          const reloaded = await previewOf(block.lessonIds);
          setEntries(changed(key, { reloaded }));
        }
        if (count < ready.length) {
          setPhase({ step: "running", count: count + 1, total: ready.length });
        }
      }
    } finally {
      inFlight.current = false;
      onBusyChange(false);
      setPhase({ step: "done", stopped });
      router.refresh();
    }
  }

  const progress =
    phase.step === "listing"
      ? copy.listing
      : phase.step === "previewing"
        ? copy.previewing(phase.count, phase.total)
        : phase.step === "running"
          ? copy.creating(phase.count, phase.total)
          : undefined;
  const canCreate =
    phase.step !== "done" &&
    entries.some(({ check }) => check?.status === "ready");
  const busy = phase.step === "running" || undefined;
  const confirmable = phase.step === "check" || phase.step === "running";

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
          <Message tone={phase.stopped ? "alert" : "status"}>
            {phase.stopped ? copy.stopped : copy.done}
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
          aria-disabled={busy}
          className="aria-disabled:opacity-60"
          onClick={onClose}
        >
          {confirmable && canCreate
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
            aria-disabled={busy}
            className="aria-disabled:opacity-60"
            onClick={() => void run()}
          >
            {sending ? copy.confirmSending : copy.confirm}
          </Button>
        ) : null}
      </div>
    </div>
  );
}

type OpenRun = (sending: boolean, trigger: HTMLElement) => void;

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
  const [state, setState] = useState<{
    open: boolean;
    opening: number;
    sending: boolean;
  }>({ open: false, opening: 0, sending: false });
  const trigger = useRef<HTMLElement | null>(null);
  /** Set at once on opening: a second click before the dialog renders starts no second run. */
  const isOpen = useRef(false);
  /** The ref closes nothing while the run creates, at once; the state marks the X as busy. */
  const busy = useRef(false);
  const [running, setRunning] = useState(false);
  const titleId = useId();

  const openRun = useCallback<OpenRun>((sending, element) => {
    if (isOpen.current) return;
    isOpen.current = true;
    trigger.current = element;
    setState((previous) => ({
      open: true,
      opening: previous.opening + 1,
      sending,
    }));
  }, []);
  const close = useCallback(() => {
    if (busy.current) return;
    isOpen.current = false;
    setState((previous) => ({ ...previous, open: false }));
  }, []);
  const trackBusy = useCallback((now: boolean) => {
    busy.current = now;
    setRunning(now);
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
    <RunOpener value={openRun}>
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
            aria-label={billing.check.close}
            aria-disabled={running || undefined}
            className="aria-disabled:opacity-60"
            onClick={close}
          >
            <X aria-hidden className="size-4" />
          </IconButton>
        </div>
        {state.opening === 0 ? null : (
          <CreateAllCheck
            key={state.opening}
            sending={state.sending}
            onClose={close}
            onBusyChange={trackBusy}
          />
        )}
      </Dialog>
    </RunOpener>
  );
}

/** "Alle erstellen" in the aside (A2): opens the run; labelled after the API's `sending_enabled` (AD-04). */
export function CreateAllButton({ sending }: { sending: boolean }) {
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
      onClick={(event) => openRun(sending, event.currentTarget)}
    >
      {sending ? copy.buttonSending : copy.button}
    </Button>
  );
}

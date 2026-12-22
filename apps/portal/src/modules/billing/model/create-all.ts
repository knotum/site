/**
 * "Alle erstellen" (docs/specs/admin-app.md, L8), client-safe: the ready blocks one check lists, and the order and
 * stop rule of the creates that follow. Each block is previewed and created through L5's check (`check.ts`), so
 * its lessons and fingerprint stay on the server under the block's own check id.
 */
import type { CreateView } from "./check";

/** One block the server read in state `ready`, as the run lists it; its first lesson keys it. */
export type RunBlock = Readonly<{
  key: string;
  /** The payer, or for a block without one its students. */
  title: string;
  /** What the block's own preview is asked for, as L5's check of the block. */
  lessonIds: readonly string[];
}>;

/** The ready blocks at the start of a run, or a read that failed (loading again is harmless). */
export type RunList =
  | Readonly<{ status: "listed"; blocks: readonly RunBlock[] }>
  | Readonly<{ status: "failed" }>;

/**
 * How a create of the run ended: as the check's own, or nothing was sent, because the block is no longer `ready`
 * (deferred in another tab, say) or the ready blocks could not be read again (`notChecked`).
 */
export type RunCreateView =
  | CreateView
  | Readonly<{ status: "notReady" }>
  | Readonly<{ status: "notChecked" }>;

/** How one block of a run ended: its create's outcome, or `notRun` once the run stopped before it. */
export type RunResult = RunCreateView | Readonly<{ status: "notRun" }>;

/**
 * An outcome that stops the run: whether sevDesk holds the draft is open (`unknown`, or an answer the site could
 * not read), so sevDesk may be slow or down, and the next create would meet it too. A refusal, a `failed` draft,
 * the dry run, an outdated preview and a block no longer ready are settled, and the run goes on. Ready blocks that
 * could not be read again stop it too: every later block needs that read.
 */
export const stopsRun = (result: RunCreateView) =>
  result.status === "unknown" ||
  result.status === "open" ||
  result.status === "notChecked";

/**
 * The creates of a run, one per block in the order given and each at most once, never retried: `create` sends the
 * block's check. After an outcome that stops the run, every later block is `notRun` and sends nothing; so is every
 * block once `shouldContinue` says no (the run's dialog left the page, so nobody would see its outcome).
 */
export async function* createInOrder(
  checks: readonly Readonly<{ key: string; checkId: string }>[],
  create: (checkId: string) => Promise<RunCreateView>,
  shouldContinue: () => boolean = () => true,
): AsyncGenerator<Readonly<{ key: string; result: RunResult }>> {
  const sent = new Set<string>();
  let stopped = false;
  for (const { key, checkId } of checks) {
    if (sent.has(key)) continue;
    sent.add(key);
    if (stopped || !shouldContinue()) {
      yield { key, result: { status: "notRun" } };
      continue;
    }
    const result = await create(checkId);
    stopped = stopsRun(result);
    yield { key, result };
  }
}

/**
 * A2's payer blocks as the screen shows them (docs/specs/admin-app.md, A2 and L4). Client-safe: the server fills
 * them from the API's reads; every amount, sum and count is the API's, in cents, and nothing here adds one up
 * (AD-03).
 */
import type { billing } from "@/content/billing";
import type { EditableLesson } from "@/modules/lessons";

/** A code the API sent without a label here (an API ahead of the vendored contract): the generic mark. */
export const UNKNOWN_CODE = "unknown";
export type Mark<Code extends string> = Code | typeof UNKNOWN_CODE;

/** How a block is billed: a key of the route labels in `content/`, which the server checks against the contract. */
export type BlockRoute = Mark<keyof typeof billing.routes>;
/** A blocker of the API's invoice preview, as a block carries it. */
export type BlockerCode = keyof typeof billing.blockers;
/** A warning of the API's invoice preview; it blocks nothing. */
export type WarningCode = keyof typeof billing.warnings;

export type BlockState = "ready" | "deferred" | "blocked";

/** The cancellation chip of a row, from the lesson's `cancellation.kind` and `status`. */
export type RowCancellation = "late" | "noShow";

/** One open lesson of a block. */
export type BlockRow = Readonly<{
  id: string;
  /** "Mo., 07.12." in Berlin */
  day: string;
  /** "16:00–17:30" in Berlin, from the API's start and end */
  time: string;
  studentName: string;
  subject: string;
  minutes: number;
  /** The appointment's minutes when they differ from the billed ones, else null. */
  plannedMinutes: number | null;
  cancellation: RowCancellation | null;
  /** The API's `amount_cents`. */
  amountCents: number;
  /** The lesson as its popover edits it (L2). */
  edit: EditableLesson;
}>;

/** One block: one payer's open lessons on one route, or the lessons of one student without a stored payer. */
export type PayerBlock = Readonly<{
  /** The payer, for the deferral (L7); null on a block without a payer. */
  payerId: string | null;
  payerName: string | null;
  route: BlockRoute;
  state: BlockState;
  /** The students' full names. */
  students: readonly string[];
  /** The lessons the check previews and creates (L5), by start; the first one keys the block. */
  lessonIds: readonly string[];
  lessonCount: number;
  /** The API's `total_cents`: the block's sum as shown, never the rows added up. */
  totalCents: number;
  /** The payer's deferral, as "Do., 31.12."; null without one. */
  deferredUntil: string | null;
  /**
   * The API's `until_next_lesson` ("2026-12-10"): the day "Nächster Termin" defers to, sent as is (L7, A-B20);
   * null without a next lesson or a payer.
   */
  untilNextLesson: string | null;
  /**
   * The API's `prepaid_account_id`: the open credit account a `prepaid` block is settled to (L11), sent as is;
   * null on every other route.
   */
  prepaidAccountId: string | null;
  blockers: readonly Mark<BlockerCode>[];
  warnings: readonly Mark<WarningCode>[];
  /** The rows of `lessonIds` the API still lists as open; a deferred block reads none. */
  rows: readonly BlockRow[];
}>;

/** One page of blocks in one state, as the API paged them. */
export type BlockPage = Readonly<{
  /** The API's `total`: blocks in this state across all pages. */
  total: number;
  /** The page shown, counted from 1. */
  page: number;
  blocks: readonly PayerBlock[];
}>;

/** The numbers of the header and the aside (`GET /billing/billable-payers/summary`). */
export type BlockSummary = Readonly<{
  readyCount: number;
  readyTotalCents: number;
  deferredCount: number;
}>;

/** The heading of "Bereit", where the focus goes once the row or block that held it left. */
export const READY_HEADING_ID = "ready-blocks-heading";

/** Blocks a page holds; the API's default and the spec's page size (L4). */
export const BLOCKS_PER_PAGE = 50;

/** The search parameter of each list's page in A2's address. */
export const PAGE_PARAMS = {
  ready: "bereit",
  blocked: "gesperrt",
  deferred: "zurueckgestellt",
} as const satisfies Record<BlockState, string>;

/** The last page whose `offset` the API takes (at most 2^31 - 1). */
const MAX_PAGE = Math.floor((2 ** 31 - 1) / BLOCKS_PER_PAGE) + 1;

/**
 * The page a search parameter names: a whole number from 1, else the first page. A page beyond what the API can
 * be asked for is the highest it can, which the read treats like any page past the last.
 */
export function pageFromParam(value: string | string[] | undefined): number {
  const page = Number(Array.isArray(value) ? value[0] : value);
  if (!Number.isSafeInteger(page) || page < 1) return 1;
  return Math.min(page, MAX_PAGE);
}

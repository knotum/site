import "server-only";

import * as z from "zod/mini";

import type { components, KnotumApiClient } from "@knotum/api-client";
import { loggable } from "@knotum/server/log";
import { billing } from "@/content/billing";
import {
  formatBerlinDay,
  formatBerlinTimeRange,
  formatCalendarDay,
} from "@/lib/format";

import {
  BLOCKS_PER_PAGE,
  UNKNOWN_CODE,
  type BlockerCode,
  type Mark,
  type BlockPage,
  type BlockRoute,
  type BlockRow,
  type BlockState,
  type BlockSummary,
  type PayerBlock,
  type WarningCode,
} from "../model/blocks";
import { logBlocks } from "./log";

type Schemas = components["schemas"];

/**
 * The codes a block may carry are the keys of their labels in `content/`, and they must be exactly the contract's:
 * a code the contract gains fails the typecheck here until it has its label, and one it drops does too. At run time
 * an API ahead of the vendored contract may still send a code without a label: it shows the generic mark and is
 * logged (docs/specs/admin-app.md, Error codes), while the block's `state` stays the API's.
 */
function codesOf<Code extends string>(labels: Record<Code, unknown>) {
  return Object.keys(labels) as [Code, ...Code[]];
}
const ROUTES = codesOf(
  billing.routes satisfies Record<Schemas["LessonRoute"], unknown>,
) satisfies Schemas["LessonRoute"][];
const BLOCKERS = codesOf(
  billing.blockers satisfies Record<Schemas["PreviewBlocker"], unknown>,
) satisfies Schemas["PreviewBlocker"][];
const WARNINGS = codesOf(
  billing.warnings satisfies Record<Schemas["PreviewWarning"], unknown>,
) satisfies Schemas["PreviewWarning"][];
const STATES = [
  "ready",
  "deferred",
  "blocked",
] as const satisfies readonly Schemas["BlockState"][];

/** Codes already logged as unknown: one line per code and process, not one per render. */
const loggedUnknown = new Set<string>();

/** `code` when it has a label, else `"unknown"`, logged once with the field it came in. */
function known<Code extends string>(
  codes: readonly Code[],
  field: "route" | "blocker" | "warning",
  code: string,
): Code | typeof UNKNOWN_CODE {
  if ((codes as readonly string[]).includes(code)) return code as Code;
  if (!loggedUnknown.has(`${field}:${code}`)) {
    loggedUnknown.add(`${field}:${code}`);
    logBlocks("unknown_code", { field, code: loggable(code) });
  }
  return UNKNOWN_CODE;
}

/** The labelled codes of a block's blockers or warnings, each once; every unknown one shares the generic mark. */
function marksOf<Code extends string>(
  codes: readonly Code[],
  field: "blocker" | "warning",
  items: readonly { code: string }[],
) {
  return [...new Set(items.map(({ code }) => known(codes, field, code)))];
}

const day = z.iso.date();

/** The fields the screen reads of the API's `PayerBlockResponse`. */
const Block = z.object({
  payer_id: z.nullable(z.string()),
  payer_name: z.nullable(z.string()),
  route: z.string(),
  students: z.array(z.object({ id: z.string(), name: z.string() })),
  lesson_ids: z.array(z.string()).check(z.minLength(1)),
  lesson_count: z.int(),
  total_cents: z.int(),
  deferred_until: z.nullable(day),
  state: z.enum(STATES),
  blockers: z.array(z.object({ code: z.string() })),
  warnings: z.array(z.object({ code: z.string() })),
});
const BlockList = z.object({ items: z.array(Block), total: z.int() });
type Block = z.infer<typeof Block>;

const Summary = z.object({
  ready_count: z.int(),
  ready_total_cents: z.int(),
  deferred_count: z.int(),
});

/** The fields a row reads of the API's `LessonResponse`. */
const Lesson = z.object({
  id: z.string(),
  student_name: z.string(),
  subject: z.string(),
  starts_at: z.iso.datetime({ offset: true }),
  ends_at: z.iso.datetime({ offset: true }),
  minutes: z.int(),
  planned_minutes: z.nullable(z.int()),
  status: z.enum(["planned", "held", "cancelled", "not_held"]),
  cancellation: z.nullable(
    z.object({ kind: z.enum(["family", "maintainer", "no_show"]) }),
  ),
  amount_cents: z.int(),
});
const LessonList = z.object({ items: z.array(Lesson) });
type Lesson = z.infer<typeof Lesson>;

/** The most `lesson_id`s one read of the rows takes (A-B19); more are a `422`. */
export const LESSON_IDS_PER_READ = 100;

function failed(operation: string, status: number, code: string): Error {
  return new Error(`GET ${operation} answered ${status} ${code}.`);
}

/**
 * The numbers of the header and the aside (`GET /billing/billable-payers/summary`): counts of blocks, and the
 * ready blocks' sum, as the API sent them.
 */
export async function readBlockSummary(
  api: KnotumApiClient,
): Promise<BlockSummary> {
  const path = "/api/v1/billing/billable-payers/summary";
  const { data, error, response } = await api.GET(path);
  if (error) throw failed(path, response.status, error.code);
  const summary = Summary.parse(data);
  return {
    readyCount: summary.ready_count,
    readyTotalCents: summary.ready_total_cents,
    deferredCount: summary.deferred_count,
  };
}

/** The chip from the cancellation's kind and the status (A2), never from times. */
function cancellationOf(lesson: Lesson): BlockRow["cancellation"] {
  if (lesson.cancellation?.kind === "no_show") return "noShow";
  if (lesson.cancellation?.kind === "family" && lesson.status === "cancelled") {
    return "late";
  }
  return null;
}

function toRow(lesson: Lesson): BlockRow {
  const rowDay = formatBerlinDay(lesson.starts_at);
  const time = formatBerlinTimeRange(lesson.starts_at, lesson.ends_at);
  if (rowDay === undefined || time === undefined) {
    throw new Error(`Lesson ${lesson.id} has no readable time.`);
  }
  return {
    id: lesson.id,
    day: rowDay,
    time,
    studentName: lesson.student_name,
    subject: lesson.subject,
    minutes: lesson.minutes,
    plannedMinutes:
      lesson.planned_minutes !== null &&
      lesson.planned_minutes !== lesson.minutes
        ? lesson.planned_minutes
        : null,
    cancellation: cancellationOf(lesson),
    amountCents: lesson.amount_cents,
  };
}

/**
 * The rows of these lessons (`GET /billing/billable-lessons`): the ids as the repeated `lesson_id`, at most 100 a
 * call, with `limit` set to their number so no page cuts one off (A-B19). A lesson charged meanwhile is not listed.
 */
async function readRows(
  api: KnotumApiClient,
  lessonIds: readonly string[],
): Promise<Map<string, BlockRow>> {
  const batches: string[][] = [];
  for (let start = 0; start < lessonIds.length; start += LESSON_IDS_PER_READ) {
    batches.push(lessonIds.slice(start, start + LESSON_IDS_PER_READ));
  }
  const path = "/api/v1/billing/billable-lessons";
  const lists = await Promise.all(
    batches.map(async (ids) => {
      const { data, error, response } = await api.GET(path, {
        params: { query: { lesson_id: ids, limit: ids.length } },
      });
      if (error) throw failed(path, response.status, error.code);
      return LessonList.parse(data).items;
    }),
  );
  return new Map(
    lists.flat().map((lesson) => [lesson.id, toRow(lesson)] as const),
  );
}

function toBlock(block: Block, rows: Map<string, BlockRow>): PayerBlock {
  const deferredUntil =
    block.deferred_until === null
      ? null
      : formatCalendarDay(block.deferred_until);
  if (deferredUntil === undefined) {
    throw new Error(`A block's deferral ${block.deferred_until} is no day.`);
  }
  return {
    payerId: block.payer_id,
    payerName: block.payer_name,
    route: known(ROUTES, "route", block.route) satisfies BlockRoute,
    state: block.state,
    students: block.students.map((student) => student.name),
    lessonIds: block.lesson_ids,
    lessonCount: block.lesson_count,
    totalCents: block.total_cents,
    deferredUntil,
    blockers: marksOf(
      BLOCKERS,
      "blocker",
      block.blockers,
    ) satisfies Mark<BlockerCode>[],
    warnings: marksOf(
      WARNINGS,
      "warning",
      block.warnings,
    ) satisfies Mark<WarningCode>[],
    rows: block.lesson_ids.flatMap((id) => {
      const row = rows.get(id);
      return row ? [row] : [];
    }),
  };
}

/** One page of the blocks in `state`, as the API lists them. */
async function readBlockList(
  api: KnotumApiClient,
  state: BlockState,
  page: number,
) {
  const path = "/api/v1/billing/billable-payers";
  const { data, error, response } = await api.GET(path, {
    params: {
      query: {
        state,
        limit: BLOCKS_PER_PAGE,
        offset: (page - 1) * BLOCKS_PER_PAGE,
      },
    },
  });
  if (error) throw failed(path, response.status, error.code);
  return BlockList.parse(data);
}

/**
 * One page of the blocks in `state` (`GET /billing/billable-payers`, 50 a page, in the API's order), each with its
 * rows: the page's lesson ids are read by id, so a block without a payer and a payer's two blocks hold exactly
 * their own lessons. A page past the last one (an old address, a list that shrank) shows the last one. A deferred
 * block shows no rows (A2), so `withRows` is false for it. A refusal or an answer off the contract throws, and the
 * region shows its error state, never a default.
 */
export async function readBlocks(
  api: KnotumApiClient,
  state: BlockState,
  requested: number,
  { withRows }: { withRows: boolean },
): Promise<BlockPage> {
  let page = requested;
  let list = await readBlockList(api, state, page);
  if (list.items.length === 0 && list.total > 0 && page > 1) {
    page = Math.ceil(list.total / BLOCKS_PER_PAGE);
    list = await readBlockList(api, state, page);
  }
  const rows = withRows
    ? await readRows(
        api,
        list.items.flatMap((block) => block.lesson_ids),
      )
    : new Map<string, BlockRow>();
  return {
    total: list.total,
    page,
    blocks: list.items.map((block) => toBlock(block, rows)),
  };
}

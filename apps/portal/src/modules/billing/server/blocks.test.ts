import { expect, test, vi } from "vitest";

import { createKnotumApiClient } from "@knotum/api-client";
import {
  billableLessons,
  payerBlocks,
  payerBlockSummary,
} from "@knotum/api-client/stub/fixtures";

import { readBlocks, readBlockSummary, readReadyBlocks } from "./blocks";

type Block = (typeof payerBlocks)[keyof typeof payerBlocks];

/** The open lessons the API knows: the fixtures', and the copies a test adds. */
const lessons = [...billableLessons];

/** The requests the API received, as path and query. */
const asked: string[] = [];

const json = (body: unknown) =>
  new Response(JSON.stringify(body), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });

/** An API that answers a page of blocks with `blocks` and each rows read with the lessons it names. */
const apiWith = (blocks: readonly Block[], total = blocks.length) =>
  createKnotumApiClient({
    baseUrl: "http://api.test",
    fetch: async (request) => {
      const url = new URL(request.url);
      asked.push(decodeURIComponent(url.pathname + url.search));
      if (url.pathname.endsWith("/summary")) return json(payerBlockSummary);
      if (url.pathname.endsWith("/billable-payers")) {
        const offset = Number(url.searchParams.get("offset"));
        // A page past the last one is empty, as in the API.
        const items = offset < total ? blocks : [];
        return json({ items, total, limit: 50, offset });
      }
      const ids = url.searchParams.getAll("lesson_id");
      const limit = Number(url.searchParams.get("limit") ?? 50);
      const items = lessons
        .filter((lesson) => ids.includes(lesson.id))
        .slice(0, limit);
      return json({ items, total: items.length, limit, offset: 0 });
    },
  });

/** A block like `base` whose `count` lessons are copies of its first one under fresh ids. */
function blockOf(base: Block, count: number, from: number) {
  const ids = Array.from(
    { length: count },
    (_, index) =>
      `00000000-0000-4000-8000-${String(from + index).padStart(12, "0")}`,
  );
  const lesson = lessons.find(({ id }) => id === base.lesson_ids[0])!;
  lessons.push(...ids.map((id) => ({ ...lesson, id })));
  return { ...base, lesson_ids: ids, lesson_count: count };
}

test("a page of blocks is read by state, 50 at a time, and each block shows the API's sum with exactly its own rows", async () => {
  asked.length = 0;
  // Their lessons interleave by date, and the family's payer has a second block for the same child (A-B19).
  const { noContact, family, familyManual, noPayer } = payerBlocks;
  const page = await readBlocks(
    apiWith([noContact, family, familyManual, noPayer], 52),
    "blocked",
    2,
    { withRows: true },
  );

  expect(asked[0]).toBe(
    "/api/v1/billing/billable-payers?state=blocked&limit=50&offset=50",
  );
  expect(page.total).toBe(52);
  const ids = (block: (typeof page.blocks)[number]) =>
    block.rows.map((row) => row.id.slice(-3));
  expect(page.blocks.map(ids)).toEqual([
    ["721"],
    ["711", "712"],
    ["713"],
    ["761"],
  ]);
  const [, becker, , nora] = page.blocks;
  // The family's rows come to 100,00 €; the API's sum is 105,00 € on purpose, and the block keeps it.
  expect(becker!.rows.map((row) => row.amountCents)).toEqual([4000, 6000]);
  expect(becker!.totalCents).toBe(10500);
  expect(nora).toMatchObject({
    payerName: null,
    students: ["Nora Klein"],
    blockers: ["payer_ambiguous", "payer_missing"],
    rows: [{ studentName: "Nora Klein", minutes: 90, plannedMinutes: 60 }],
  });
});

test("the header's and the aside's numbers are the summary's, as the API sent them", async () => {
  expect(await readBlockSummary(apiWith([]))).toEqual({
    readyCount: 3,
    readyTotalCents: 20500,
    deferredCount: 1,
  });
});

test("the rows are read by lesson id, at most 100 a call with the limit set to their number", async () => {
  asked.length = 0;
  const large = blockOf(payerBlocks.selfPaying, 130, 9000);
  const small = blockOf(payerBlocks.family, 20, 9200);
  const page = await readBlocks(apiWith([large, small]), "ready", 1, {
    withRows: true,
  });

  const rowReads = asked
    .slice(1)
    .map((path) => new URLSearchParams(path.split("?")[1]));
  expect(
    rowReads.map((query) => [
      query.getAll("lesson_id").length,
      query.get("limit"),
    ]),
  ).toEqual([
    [100, "100"],
    [50, "50"],
  ]);
  expect(page.blocks.map((block) => block.rows.length)).toEqual([130, 20]);
});

test("a code without a label shows the generic mark and is logged once, and the block keeps the API's state", async () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  const ahead = {
    ...payerBlocks.noContact,
    route: "something_new",
    blockers: [
      { code: "no_sevdesk_contact", lesson_ids: [] },
      { code: "something_new", lesson_ids: [] },
    ],
  } as unknown as Block;
  const api = apiWith([ahead]);
  await readBlocks(api, "blocked", 1, { withRows: true });
  const page = await readBlocks(api, "blocked", 1, { withRows: true });

  expect(page.blocks[0]).toMatchObject({
    state: "blocked",
    route: "unknown",
    blockers: ["no_sevdesk_contact", "unknown"],
  });
  expect(warn.mock.calls.map(([line]) => line)).toEqual([
    '[admin] unknown_code {"field":"route","code":"something_new"}',
    '[admin] unknown_code {"field":"blocker","code":"something_new"}',
  ]);
});

// L8: "Alle erstellen" offers what the server reads in state `ready` now, on every page, each block once. The list
// moved between the pages (the self-paying block again), and an API off its filter sends a blocked and a deferred one.
test("“Alle erstellen” offers every ready block on every page once, never a blocked or deferred one", async () => {
  asked.length = 0;
  const { family, selfPaying, noContact, deferred } = payerBlocks;
  const pages = [
    [family, selfPaying, noContact],
    [selfPaying, deferred],
  ];
  const api = createKnotumApiClient({
    baseUrl: "http://api.test",
    fetch: async (request) => {
      const url = new URL(request.url);
      asked.push(decodeURIComponent(url.pathname + url.search));
      const offset = Number(url.searchParams.get("offset"));
      const items = pages[offset === 0 ? 0 : offset === 3 ? 1 : 2] ?? [];
      return json({ items, total: 5, limit: 50, offset });
    },
  });

  expect(await readReadyBlocks(api)).toEqual([
    {
      key: family.lesson_ids[0],
      title: "Katrin Becker",
      lessonIds: family.lesson_ids,
    },
    {
      key: selfPaying.lesson_ids[0],
      title: "Elif Yılmaz",
      lessonIds: selfPaying.lesson_ids,
    },
  ]);
  expect(asked).toEqual([
    "/api/v1/billing/billable-payers?state=ready&limit=50&offset=0",
    "/api/v1/billing/billable-payers?state=ready&limit=50&offset=3",
  ]);
});

import { expect, test } from "vitest";

import { createKnotumApiClient } from "@knotum/api-client";
import { billableLessons, payerBlocks } from "@knotum/api-client/stub/fixtures";

import { readBlocks } from "./blocks";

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
  const { family, noPayer } = payerBlocks;
  const page = await readBlocks(apiWith([family, noPayer], 52), "blocked", 2, {
    withRows: true,
  });

  expect(asked[0]).toBe(
    "/api/v1/billing/billable-payers?state=blocked&limit=50&offset=50",
  );
  expect(page.total).toBe(52);
  const [becker, nora] = page.blocks;
  // The family's rows come to 100,00 €; the API's sum is 105,00 € on purpose, and the block keeps it.
  expect(becker!.rows.map((row) => row.amountCents)).toEqual([4000, 6000]);
  expect(becker!.totalCents).toBe(10500);
  expect(becker!.rows.map((row) => row.studentName)).toEqual([
    "Jonas Becker",
    "Lea Becker",
  ]);
  expect(nora).toMatchObject({
    payerName: null,
    students: ["Nora Klein"],
    blockers: ["payer_missing"],
    rows: [{ studentName: "Nora Klein", minutes: 90, plannedMinutes: 60 }],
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

test("a deferred block reads no rows, and a page past the last shows the last", async () => {
  asked.length = 0;
  const page = await readBlocks(
    apiWith([payerBlocks.deferred]),
    "deferred",
    3,
    {
      withRows: false,
    },
  );
  expect(asked).toEqual([
    "/api/v1/billing/billable-payers?state=deferred&limit=50&offset=100",
    "/api/v1/billing/billable-payers?state=deferred&limit=50&offset=0",
  ]);
  expect(page).toMatchObject({ page: 1, total: 1 });
  expect(page.blocks[0]!.rows).toEqual([]);
});

test("a block with a code off the contract is the region's error, never a block without its mark", async () => {
  const offContract = {
    ...payerBlocks.noContact,
    blockers: [{ code: "something_new", lesson_ids: [] }],
  } as unknown as Block;
  await expect(
    readBlocks(apiWith([offContract]), "blocked", 1, { withRows: true }),
  ).rejects.toThrow();
});

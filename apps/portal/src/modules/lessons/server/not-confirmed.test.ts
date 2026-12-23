import { expect, test } from "vitest";

import { createKnotumApiClient } from "@knotum/api-client";
import { notConfirmedLessons } from "@knotum/api-client/stub/fixtures";

import { readNotConfirmed } from "./not-confirmed";

/** The URLs the API was asked for. */
const asked: URL[] = [];

const read = (body: unknown) =>
  readNotConfirmed(
    createKnotumApiClient({
      baseUrl: "http://api.test",
      fetch: async (request) => {
        asked.push(new URL(request.url));
        return new Response(JSON.stringify(body), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      },
    }),
  );

test("the region asks for the lessons nobody confirmed that the API says can be held, and shows each row's Berlin day and time with the API's marks", async () => {
  const [, , cancelled, vanished] = notConfirmedLessons;
  const list = await read({
    items: [cancelled, vanished],
    total: 2,
    limit: 100,
    offset: 0,
  });

  expect(asked.map(({ pathname, search }) => pathname + search)).toEqual([
    "/api/v1/billing/lessons?holdable=true&confirmed=false&limit=100&offset=0",
  ]);
  expect(list.total).toBe(2);
  expect(list.lessons).toEqual([
    {
      id: cancelled!.id,
      day: "Fr., 04.12.",
      time: "10:00–10:45",
      studentName: "Elif Yılmaz",
      subject: "Python",
      minutes: 45,
      marks: ["cancelled"],
      // The popover's start: the Berlin day and time its inputs hold, no own rate, the API's amount.
      edit: {
        id: cancelled!.id,
        studentId: cancelled!.student_id,
        studentName: "Elif Yılmaz",
        planned: "Fr., 04.12. 10:00–10:45",
        date: "2026-12-04",
        time: "10:00",
        minutes: 45,
        rate: "",
        note: "",
        amountCents: cancelled!.amount_cents,
        charged: false,
        // B4's start: an import's "Abgesagt" records no cancellation, so B4 starts afresh.
        cancellation: {
          subject: "Python",
          day: "Fr., 04.12.",
          time: "10:00–10:45",
          shown: {
            status: "cancelled",
            calendarState: "in_calendar",
            startsAt: "2026-12-04T09:00:00+00:00",
            minutes: 45,
          },
          confirmed: false,
          stored: null,
        },
      },
    },
    expect.objectContaining({
      day: "Do., 03.12.",
      marks: ["vanished"],
      edit: expect.objectContaining({
        cancellation: expect.objectContaining({
          shown: {
            status: "planned",
            calendarState: "vanished",
            startsAt: "2026-12-03T13:00:00+00:00",
            minutes: 60,
          },
        }),
      }),
    }),
  ]);
});

test("an answer off the contract is the region's error, never an empty list", async () => {
  await expect(read({ items: [{ id: "x" }], total: 1 })).rejects.toThrow();
});

test("the region reads every page, so a lesson that starts now, after more than 100 older ones, is shown, and the count is the API's total", async () => {
  const [template] = notConfirmedLessons;
  const lesson = (n: number, startsAt: string) => ({
    ...template,
    id: `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`,
    starts_at: startsAt,
    ends_at: "2026-12-08T14:00:00+00:00",
  });
  const old = Array.from({ length: 100 }, (_, n) =>
    lesson(n, "2026-11-02T13:00:00+00:00"),
  );
  const now = [
    lesson(100, "2026-12-08T13:00:00+00:00"),
    lesson(101, "2026-12-08T13:30:00+00:00"),
  ];
  const all = [...old, ...now];
  const answer = (url: URL) => {
    const offset = Number(url.searchParams.get("offset"));
    return {
      items: all.slice(offset, offset + 100),
      total: all.length,
      limit: 100,
      offset,
    };
  };
  asked.length = 0;
  const list = await readNotConfirmed(
    createKnotumApiClient({
      baseUrl: "http://api.test",
      fetch: async (request) => {
        const url = new URL(request.url);
        asked.push(url);
        return new Response(JSON.stringify(answer(url)), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      },
    }),
  );

  expect(asked.map((url) => url.searchParams.get("offset"))).toEqual([
    "0",
    "100",
  ]);
  expect(asked.map((url) => url.searchParams.get("holdable"))).toEqual([
    "true",
    "true",
  ]);
  expect(list.total).toBe(102);
  expect(list.lessons.map(({ id }) => id).slice(-2)).toEqual(
    now.map(({ id }) => id),
  );
  expect(list.lessons).toHaveLength(102);
});

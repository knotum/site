import { afterEach, expect, test, vi } from "vitest";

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

afterEach(() => vi.useRealTimers());

test("the region asks for the lessons nobody confirmed from 30 minutes before their start, by this server's clock, counts the API's total, not its rows, and shows each row's Berlin day and time with the API's marks", async () => {
  const [, , cancelled, vanished] = notConfirmedLessons;
  vi.useFakeTimers({
    now: Date.parse("2026-12-08T13:10:00.250Z"),
    toFake: ["Date"],
  });
  const list = await read({
    items: [cancelled, vanished],
    total: 7,
    limit: 100,
    offset: 0,
  });

  expect(asked.map(({ pathname, search }) => pathname + search)).toEqual([
    "/api/v1/billing/lessons?starts_before=2026-12-08T13%3A40%3A00.250Z&confirmed=false&limit=100",
  ]);
  expect(list.total).toBe(7);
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
          started: true,
          stored: null,
        },
      },
    },
    expect.objectContaining({ day: "Do., 03.12.", marks: ["vanished"] }),
  ]);
});

test("an answer off the contract is the region's error, never an empty list", async () => {
  await expect(read({ items: [{ id: "x" }], total: 1 })).rejects.toThrow();
});

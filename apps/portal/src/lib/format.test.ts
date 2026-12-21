import { expect, test } from "vitest";

import {
  berlinTimestamp,
  formatCalendarDate,
  formatCalendarDay,
  formatCents,
} from "./format";

// A start the dialog sends is the Berlin wall time with the offset in force that day; one Berlin skips is none.
test.each([
  ["a winter day", "2026-12-08", "15:30", "2026-12-08T15:30:00+01:00"],
  ["a summer day", "2026-07-01", "09:00", "2026-07-01T09:00:00+02:00"],
  [
    "the last minute before the clocks go back",
    "2026-10-25",
    "01:59",
    "2026-10-25T01:59:00+02:00",
  ],
  ["a time in the spring gap", "2027-03-28", "02:30", undefined],
  ["a time the autumn clocks pass twice", "2026-10-25", "02:30", undefined],
  ["a day that does not exist", "2026-02-30", "10:00", undefined],
  ["a time that is no time", "2026-12-08", "25:00", undefined],
  ["an empty field", "", "15:30", undefined],
])("the Berlin start of %s", (_name, day, time, expected) => {
  expect(berlinTimestamp(day, time)).toBe(expected);
});

test("an amount in cents shows as euros, as the API sent it", () => {
  expect(formatCents(3125)).toBe("31,25\u00a0€");
});

// A day the API sent as a date shows as that day, whatever the time zone; given today, another year shows its year.
test.each([
  ["a day", "2026-12-31", undefined, "Do., 31.12."],
  ["a day of this year", "2026-12-31", "2026-12-08", "Do., 31.12."],
  ["a day of next year", "2027-01-12", "2026-12-08", "Di., 12.01.2027"],
  ["a day decades ahead", "2072-01-12", "2026-12-08", "Di., 12.01.2072"],
])("the calendar day of %s", (_name, day, today, expected) => {
  expect(formatCalendarDay(day, today)).toBe(expected);
});

test("a day the API sent as a date shows with its year, whatever the time zone", () => {
  expect(formatCalendarDate("2026-12-31")).toBe("31.12.2026");
});

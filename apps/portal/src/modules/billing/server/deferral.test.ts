import { expect, test } from "vitest";

import type { PayerBlock } from "../model/blocks";
import { berlinToday } from "@/lib/format";

import { deferralOffer } from "./deferral";

const PARTY = "00000000-0000-4000-8000-000000000602";
/** A day nothing on the site could compute: "Nächster Termin" must send it as the API sent it. */
const NEXT = "2027-01-04";

const block = (fields: Partial<PayerBlock> = {}): PayerBlock => ({
  payerId: PARTY,
  payerName: "Katrin Becker",
  route: "invoice",
  state: "ready",
  students: ["Jonas Becker"],
  lessonIds: ["l1"],
  lessonCount: 1,
  totalCents: 4000,
  deferredUntil: null,
  untilNextLesson: NEXT,
  prepaidAccountId: null,
  blockers: [],
  warnings: [],
  rows: [],
  ...fields,
});

/** The choices a block is offered at an instant of the server's clock, as `choice until`, and the date field's min. */
const offered = (instant: string, fields?: Partial<PayerBlock>) => {
  const offer = deferralOffer(block(fields), berlinToday(Date.parse(instant)));
  return (
    offer && {
      options: offer.options.map(({ choice, until }) => `${choice} ${until}`),
      earliest: offer.earliest,
    }
  );
};

// What "Zurückstellen" offers on a Berlin day (docs/specs/admin-app.md, L7): only days after today, as the API
// refuses any other; the instants sit where Berlin's day differs from UTC's, so a UTC clock offers the wrong ones.
test.each([
  [
    "the mockup's Tuesday",
    "2026-12-08T14:05:00Z",
    {},
    ["nextLesson 2027-01-04", "endOfWeek 2026-12-13", "endOfMonth 2026-12-31"],
    "2026-12-09",
  ],
  [
    "a Sunday: the week's end is today and not offered",
    "2026-12-13T09:00:00Z",
    {},
    ["nextLesson 2027-01-04", "endOfMonth 2026-12-31"],
    "2026-12-14",
  ],
  [
    "the year's last day: the month's end is today, the week ends next year",
    "2026-12-31T11:00:00Z",
    {},
    ["nextLesson 2027-01-04", "endOfWeek 2027-01-03"],
    "2027-01-01",
  ],
  [
    "New Year's first half hour in Berlin, still the old year in UTC",
    "2026-12-31T23:30:00Z",
    {},
    ["nextLesson 2027-01-04", "endOfWeek 2027-01-03", "endOfMonth 2027-01-31"],
    "2027-01-02",
  ],
  [
    "the night summer time starts: Sunday in Berlin, Saturday in UTC",
    "2026-03-28T23:30:00Z",
    {},
    ["nextLesson 2027-01-04", "endOfMonth 2026-03-31"],
    "2026-03-30",
  ],
  [
    "the night summer time ends: Sunday in Berlin, Saturday in UTC",
    "2026-10-24T22:30:00Z",
    {},
    ["nextLesson 2027-01-04", "endOfMonth 2026-10-31"],
    "2026-10-26",
  ],
  [
    "the month's last day on a Saturday",
    "2026-10-31T12:00:00Z",
    {},
    ["nextLesson 2027-01-04", "endOfWeek 2026-11-01"],
    "2026-11-01",
  ],
  [
    "a block without a next lesson: no “Nächster Termin”",
    "2026-12-08T14:05:00Z",
    { untilNextLesson: null },
    ["endOfWeek 2026-12-13", "endOfMonth 2026-12-31"],
    "2026-12-09",
  ],
])("on %s", (_name, instant, fields, options, earliest) => {
  expect(offered(instant, fields)).toEqual({ options, earliest });
});

// The deferral is the payer's and holds only its invoice block: no other block offers one.
test.each([
  ["without a payer", { payerId: null, untilNextLesson: null }],
  ["on route manual (BuT)", { route: "manual", state: "blocked" }],
  ["on route prepaid", { route: "prepaid", state: "blocked" }],
] as const)("a block %s offers no deferral", (_name, fields) => {
  expect(offered("2026-12-08T14:05:00Z", fields)).toBeNull();
});

test("a choice's day outside this year shows its year", () => {
  const offer = deferralOffer(
    block({ untilNextLesson: "2072-01-12" }),
    "2026-12-29",
  );
  expect(offer?.options.map(({ day }) => day)).toEqual([
    "Di., 12.01.2072",
    "So., 03.01.2027",
    "Do., 31.12.",
  ]);
});

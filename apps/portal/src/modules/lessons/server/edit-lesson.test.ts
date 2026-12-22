import { expect, test } from "vitest";

import type { components } from "@knotum/api-client";
import { billableLessons } from "@knotum/api-client/stub/fixtures";

import type { EditableLesson } from "../model/edit-lesson";
import { rateCents } from "./add-lesson";
import { toEditableLesson } from "./edit-lesson";

const lesson = billableLessons[0]!;

// The popover starts from the API's read as it is: the Berlin day and time its inputs hold, the own rate (never
// the resolved one) in euros that read back to the same cents, and read-only only for a charge on an invoice; B4
// starts from the recorded cancellation, its billing decision the stored `billable`.
test.each<
  [
    string,
    Partial<components["schemas"]["LessonResponse"]>,
    Partial<EditableLesson>,
  ]
>([
  [
    "a start just after midnight in Berlin: its Berlin day, not the UTC one",
    { starts_at: "2026-12-07T23:30:00Z", ends_at: "2026-12-08T00:30:00Z" },
    { date: "2026-12-08", time: "00:30" },
  ],
  [
    "an own rate with cents, beside a resolved rate",
    { own_rate_cents_per_hour: 4050, rate_cents_per_hour: 4050 },
    { rate: "40,50" },
  ],
  [
    "no own rate: the input stays empty, whatever the resolved rate",
    { own_rate_cents_per_hour: null, rate_cents_per_hour: 3000 },
    { rate: "" },
  ],
  [
    "a charge on an invoice: read-only",
    { invoice_id: "00000000-0000-4000-8000-000000000901" },
    { charged: true },
  ],
  [
    "a recorded late cancellation with “Kulanz”: B4 starts from it, its time in Berlin",
    {
      status: "cancelled",
      billable: false,
      cancellation: {
        kind: "family",
        cancelled_at: "2026-12-06T12:00:00Z",
        channel: "phone",
        reason: "emergency",
        minutes_before: 1260,
        notice: "late",
        suggest_billable: true,
      },
    },
    {
      cancellation: expect.objectContaining({
        status: "cancelled",
        confirmed: true,
        stored: {
          kind: "family",
          cancelledAt: "2026-12-06T13:00",
          channel: "phone",
          status: "cancelled",
          billing: "waive",
          reason: "emergency",
        },
      }) as EditableLesson["cancellation"],
    },
  ],
  [
    "a charge on a credit account: editable",
    { prepaid_account_id: "00000000-0000-4000-8000-000000000801" },
    { charged: false },
  ],
])("the popover starts from %s", (_name, fields, expected) => {
  const editable = toEditableLesson({ ...lesson, ...fields });
  expect(editable).toMatchObject(expected);
  expect(rateCents(editable.rate) ?? null).toBe(
    fields.own_rate_cents_per_hour ?? lesson.own_rate_cents_per_hour,
  );
});

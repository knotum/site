import { expect, test } from "vitest";

import type { components } from "@knotum/api-client";
import { billableLessons } from "@knotum/api-client/stub/fixtures";

import type { EditableLesson } from "../model/edit-lesson";
import { rateCents } from "./add-lesson";
import { toEditableLesson } from "./edit-lesson";

const lesson = billableLessons[0]!;

// The popover starts from the API's read as it is: the Berlin day and time its inputs hold, the own rate (never
// the resolved one) in euros that read back to the same cents, and read-only only for a charge on an invoice.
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
    "an appointment that ran longer than planned: the planned time",
    { planned_starts_at: lesson.starts_at, planned_minutes: 45 },
    { planned: "Do., 26.11. 14:00–14:45", minutes: 60 },
  ],
  [
    "a charge on an invoice: read-only",
    { invoice_id: "00000000-0000-4000-8000-000000000901" },
    { charged: true },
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

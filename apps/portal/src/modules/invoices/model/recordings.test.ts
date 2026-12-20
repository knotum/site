import { expect, test } from "vitest";

import { UNKNOWN_CODE } from "./invoices";
import { recordingsFor } from "./recordings";

// The aside offers exactly what A3's action table names for a state (docs/specs/admin-app.md, A3, Actions per
// state): the API would take a Storno on a paid invoice, so only this offer keeps it off one.
test.each([
  ["draft", [], ["refresh", "discard"]],
  ["open", [], ["refresh", "markCancelled"]],
  ["overdue", [], ["refresh", "markCancelled"]],
  ["partly_paid", [], ["refresh", "markCancelled"]],
  ["needs_check", [], ["refresh", "markCancelled"]],
  ["pending", [], ["reconcile"]],
  ["unknown", [], ["reconcile"]],
  ["paid", [], []],
  ["cancelled", [], []],
  ["failed", [], []],
  ["discarded", [], []],
  [UNKNOWN_CODE, [], []],
  ["paid", ["sevdeskAmountDiffers"], ["acceptSevdeskAmount"]],
  ["draft", ["drift", "sevdeskMissing"], ["refresh", "discard"]],
] as const)(
  "an invoice in state %s with the flags %j offers %j",
  (state, flags, offered) => {
    expect(recordingsFor({ state, flags })).toEqual(offered);
  },
);

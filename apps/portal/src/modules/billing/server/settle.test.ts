import { expect, test } from "vitest";

import type { PayerBlock } from "../model/blocks";

import { settleOffer } from "./settle";

const ACCOUNT = "00000000-0000-4000-8000-000000000801";

const block = (fields: Partial<PayerBlock> = {}): PayerBlock => ({
  payerId: "00000000-0000-4000-8000-000000000606",
  payerName: "Petra Schulz",
  route: "prepaid",
  state: "blocked",
  students: ["Ben Schulz"],
  lessonIds: ["l1"],
  lessonCount: 1,
  totalCents: 4000,
  deferredUntil: null,
  untilNextLesson: null,
  prepaidAccountId: ACCOUNT,
  blockers: ["prepaid_payer"],
  warnings: [],
  rows: [],
  ...fields,
});

// "Mit Vorkasse verrechnen" charges a credit account (L11): only a prepaid block that names its account offers it,
// and the offer carries the API's account as it came.
test.each([
  ["a prepaid block", {}, { accountId: ACCOUNT, payerName: "Petra Schulz" }],
  ["a prepaid block without its account", { prepaidAccountId: null }, null],
  ["a BuT block", { route: "manual", prepaidAccountId: null }, null],
  ["an invoice block", { route: "invoice", prepaidAccountId: null }, null],
  ["an invoice block naming an account", { route: "invoice" }, null],
] as const)("%s", (_name, fields, offer) => {
  expect(settleOffer(block(fields))).toEqual(offer);
});

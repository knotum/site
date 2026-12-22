import { expect, test } from "vitest";

import type { CreateView, PlannedInvoice } from "./check";
import { createInOrder, type RunCreateView } from "./create-all";

const created: CreateView = { status: "created", invoiceId: "i", drift: false };

// The order and stop rule of "Alle erstellen" (docs/specs/admin-app.md, L8): one create per block, in order, never
// retried, a block listed twice sent once; an outcome that leaves it open whether sevDesk holds a draft stops the
// run, and every later block is not created. A settled outcome lets it go on.
test.each([
  ["every block is created", {}, ["a", "b", "c"], "ccc"],
  [
    "a refusal goes on",
    { a: { status: "refused", message: "x" } },
    ["a", "b", "c"],
    "rcc",
  ],
  ["a failed draft goes on", { a: { status: "failed" } }, ["a", "b"], "fc"],
  [
    "the API's dry run goes on",
    { a: { status: "dryRun", invoice: {} as PlannedInvoice } },
    ["a", "b"],
    "dc",
  ],
  [
    "a block deferred meanwhile goes on",
    { a: { status: "notReady" } },
    ["a", "b"],
    "nc",
  ],
  [
    "an unreadable list stops",
    { a: { status: "notChecked" } },
    ["a", "b"],
    "!-",
  ],
  [
    "an outdated preview goes on",
    { a: { status: "outdated" } },
    ["a", "b"],
    "oc",
  ],
  [
    "unknown stops",
    { a: { status: "unknown", invoiceId: "i" } },
    ["a", "b", "c"],
    "u--",
  ],
  ["an open answer stops", { b: { status: "open" } }, ["a", "b", "c"], "c?-"],
  ["a block listed twice is sent once", {}, ["a", "a", "b"], "cc"],
] as [string, Record<string, RunCreateView>, string[], string][])(
  "a run where %s",
  async (_name, answers, keys, expected) => {
    const sent: string[] = [];
    const ended: string[] = [];
    const checks = keys.map((key) => ({ key, checkId: key }));
    for await (const { result } of createInOrder(checks, async (checkId) => {
      sent.push(checkId);
      return answers[checkId] ?? created;
    })) {
      ended.push(result.status);
    }
    const LETTERS: Record<string, string> = {
      created: "c",
      refused: "r",
      failed: "f",
      outdated: "o",
      unknown: "u",
      open: "?",
      dryRun: "d",
      notReady: "n",
      notChecked: "!",
      notRun: "-",
    };
    expect(ended.map((status) => LETTERS[status]).join("")).toBe(expected);
    expect(sent).toEqual(
      [...new Set(keys)].filter((_key, index) => expected[index] !== "-"),
    );
  },
);

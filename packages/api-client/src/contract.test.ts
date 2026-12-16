import { readFileSync } from "node:fs";

import { describe, expect, test } from "vitest";

import {
  contractFile,
  generateSchema,
  parseSyncArgs,
  releaseProblems,
  schemaFile,
  sourceFile,
  SyncRefusal,
} from "../scripts/contract.ts";

describe("contract", () => {
  test("src/schema.ts is what the vendored openapi.json generates", async () => {
    const expected = await generateSchema(readFileSync(contractFile, "utf8"));
    const fresh = readFileSync(schemaFile, "utf8") === expected;
    expect(
      fresh,
      "src/schema.ts is stale: run `pnpm --filter @knotum/api-client generate`",
    ).toBe(true);
  });

  // Also the gate of `sync --unreleased`: a contract from a branch has no tag and cannot merge green.
  test("the vendored contract comes from an API release tag, with its SHA-256", () => {
    const source = JSON.parse(readFileSync(sourceFile, "utf8")) as Record<
      string,
      unknown
    >;
    expect(releaseProblems(source, readFileSync(contractFile))).toEqual([]);
  });

  test.each([
    ["main"],
    ["feat/billing-summary"],
    ["f96983698ac718ad2ac32b6368aae1ebc7e9ebd0"],
    ["v0.7"],
    ["0.7.0"],
    ["--unreleased"],
    ["--unreleased", "v0.7.0"],
  ])("sync refuses %s on the release path", (...args) => {
    expect(() => parseSyncArgs(args)).toThrow(SyncRefusal);
  });

  test("sync takes a release tag, latest, or a branch only behind --unreleased", () => {
    expect(parseSyncArgs(["v0.7.0"])).toEqual({
      kind: "release",
      tag: "v0.7.0",
    });
    expect(parseSyncArgs(["latest"])).toEqual({ kind: "latest" });
    expect(parseSyncArgs(["--unreleased", "feat/billing-summary"])).toEqual({
      kind: "unreleased",
      branch: "feat/billing-summary",
    });
  });
});

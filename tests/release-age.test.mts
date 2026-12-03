/**
 * pnpm resolves no npm release younger than three days: a malicious version is usually found and unpublished within
 * that window. The setting covers every install and update, Renovate's lock-file maintenance included, so a lower
 * value or a removed key would quietly widen what an update can pull in.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { load } from "js-yaml";
import { test } from "vitest";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const workspace = load(
  readFileSync(path.join(root, "pnpm-workspace.yaml"), "utf8"),
) as { minimumReleaseAge?: unknown };

const THREE_DAYS_IN_MINUTES = 3 * 24 * 60;

test("pnpm waits at least three days before it resolves a new release", () => {
  assert.equal(typeof workspace.minimumReleaseAge, "number");
  assert.ok(
    (workspace.minimumReleaseAge as number) >= THREE_DAYS_IN_MINUTES,
    `minimumReleaseAge is ${String(workspace.minimumReleaseAge)} minutes`,
  );
});

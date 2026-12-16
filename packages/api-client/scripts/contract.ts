/**
 * The vendored contract: where it comes from, how `src/schema.ts` is generated
 * from it and what `contract/source.json` records. `sync.ts` and `generate.ts`
 * run this; the contract test checks the vendored files with it.
 */
import { createHash } from "node:crypto";

import openapiTS, { astToString } from "openapi-typescript";

/** The public knotum API repository; its release tags carry the contract. */
export const API_REPOSITORY = "https://github.com/knotum/api";
/** Path of the contract in the API repository. */
export const API_CONTRACT_PATH = "openapi.json";
/** A release tag of the knotum API, as release-please writes it. */
export const RELEASE_TAG = /^v\d+\.\d+\.\d+$/;

export const contractFile = new URL(
  "../contract/openapi.json",
  import.meta.url,
);
export const sourceFile = new URL("../contract/source.json", import.meta.url);
export const schemaFile = new URL("../src/schema.ts", import.meta.url);

/**
 * `contract/source.json`: the release the contract came from, or, for a draft
 * before the API's next release, the branch (`sync --unreleased`). Only a
 * release passes the contract test, so an unreleased contract never merges.
 */
export type ContractSource =
  | { tag: string; commit: string; sha256: string }
  | { unreleased: true; branch: string; commit: string; sha256: string };

export const sha256 = (bytes: Uint8Array | string) =>
  createHash("sha256").update(bytes).digest("hex");

/** Why the vendored contract may not merge; empty when it may. */
export function releaseProblems(
  source: Partial<Record<string, unknown>>,
  contract: Uint8Array,
): string[] {
  const problems: string[] = [];
  if (source.unreleased !== undefined || source.branch !== undefined) {
    problems.push(
      `contract/source.json marks an unreleased contract (branch ${String(source.branch)}): run \`sync <tag>\` once the API is released`,
    );
  } else if (typeof source.tag !== "string" || !RELEASE_TAG.test(source.tag)) {
    problems.push(
      "contract/source.json names no release tag: vendor the contract with `sync <tag>`",
    );
  }
  if (source.sha256 !== sha256(contract)) {
    problems.push(
      "contract/source.json's sha256 is not the SHA-256 of contract/openapi.json",
    );
  }
  return problems;
}

/** What `sync` vendors. */
export type SyncTarget =
  | { kind: "release"; tag: string }
  | { kind: "latest" }
  | { kind: "unreleased"; branch: string };

/** A request `sync` refuses before it touches the network. */
export class SyncRefusal extends Error {
  override name = "SyncRefusal";
}

const USAGE =
  "usage: sync <tag> | sync latest | sync --unreleased <branch>   (tag: a knotum API release, e.g. v0.7.0)";

/** A git branch name `--unreleased` accepts: no option, no range, no ref path. */
const BRANCH = /^(?!-)(?!.*\.\.)(?!refs\/)[A-Za-z0-9._/-]+(?<![./])$/;

/**
 * Parses `sync`'s arguments. The contract comes from a release tag; a branch
 * or commit is refused, except through the explicit `--unreleased <branch>`
 * for a draft PR (amended 2026-12-15 in docs/specs/admin-app.md, AD-09).
 */
export function parseSyncArgs(args: readonly string[]): SyncTarget {
  const [first, second, ...rest] = args;
  if (first === undefined || rest.length > 0) throw new SyncRefusal(USAGE);
  if (first === "--unreleased") {
    if (second === undefined || !BRANCH.test(second)) {
      throw new SyncRefusal(`--unreleased needs a branch name. ${USAGE}`);
    }
    if (RELEASE_TAG.test(second)) {
      throw new SyncRefusal(
        `${second} is a release tag: run \`sync ${second}\` without --unreleased.`,
      );
    }
    return { kind: "unreleased", branch: second };
  }
  if (second !== undefined) throw new SyncRefusal(USAGE);
  if (first === "latest") return { kind: "latest" };
  if (!RELEASE_TAG.test(first)) {
    throw new SyncRefusal(
      `${first} is not a release tag (vX.Y.Z). The contract comes from an API release; a branch or commit is refused. ` +
        "A draft before the API's next release may take a branch with `sync --unreleased <branch>`, which keeps its checks red.",
    );
  }
  return { kind: "release", tag: first };
}

const HEADER = `/**
 * Generated from contract/openapi.json by \`pnpm --filter @knotum/api-client generate\`; never edit it.
 * contract/source.json names the API release it came from.
 */

`;

/** `src/schema.ts` for a contract, exactly as `generate` writes it. */
export async function generateSchema(contractJson: string): Promise<string> {
  const ast = await openapiTS(JSON.parse(contractJson));
  return HEADER + astToString(ast);
}

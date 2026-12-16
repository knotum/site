/**
 * `pnpm --filter @knotum/api-client sync <tag>`: vendors `openapi.json` from a
 * release tag of the public knotum API repository, writes
 * `contract/source.json` and regenerates `src/schema.ts`.
 *
 *   sync v0.7.0                  that release
 *   sync latest                  the highest release tag (the weekly drift job)
 *   sync --unreleased <branch>   a draft only, before the API's next release:
 *                                source.json gets no tag, so the contract test
 *                                stays red until `sync <tag>` replaces it
 *
 * It reads the repository over git's HTTPS transport (`git ls-remote`, a
 * shallow `git fetch` into a temporary directory): no token, no API call.
 */
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import {
  API_CONTRACT_PATH,
  API_REPOSITORY,
  type ContractSource,
  contractFile,
  generateSchema,
  parseSyncArgs,
  RELEASE_TAG,
  schemaFile,
  sha256,
  sourceFile,
  SyncRefusal,
  type SyncTarget,
} from "./contract.ts";

/**
 * The variables that point git at a repository: a hook's GIT_DIR would aim the
 * temporary fetch at this checkout. Proxy and TLS settings stay.
 */
const REPOSITORY_VARIABLES = new Set([
  "GIT_DIR",
  "GIT_WORK_TREE",
  "GIT_IMPLICIT_WORK_TREE",
  "GIT_COMMON_DIR",
  "GIT_INDEX_FILE",
  "GIT_OBJECT_DIRECTORY",
  "GIT_ALTERNATE_OBJECT_DIRECTORIES",
  "GIT_GRAFT_FILE",
  "GIT_SHALLOW_FILE",
  "GIT_PREFIX",
]);
const gitEnv = Object.fromEntries(
  Object.entries(process.env).filter(
    ([name]) => !REPOSITORY_VARIABLES.has(name),
  ),
);

const git = (args: string[], cwd?: string) =>
  execFileSync("git", args, {
    cwd,
    env: { ...gitEnv, GIT_TERMINAL_PROMPT: "0" },
    maxBuffer: 64 * 1024 * 1024,
    stdio: ["ignore", "pipe", "inherit"],
    timeout: 120_000,
  });

/** `<sha>\t<ref>` lines of `git ls-remote` as ref -> commit; peeled tags win. */
function lsRemote(options: string[], refs: string[] = []): Map<string, string> {
  const commits = new Map<string, string>();
  for (const line of git(["ls-remote", ...options, API_REPOSITORY, ...refs])
    .toString()
    .split("\n")) {
    const [commit, ref] = line.split("\t");
    if (!commit || !ref) continue;
    if (ref.endsWith("^{}")) commits.set(ref.slice(0, -3), commit);
    else if (!commits.has(ref)) commits.set(ref, commit);
  }
  return commits;
}

const semver = (tag: string) => tag.slice(1).split(".").map(Number);

function latestTag(): string {
  const tags = [...lsRemote(["--tags"]).keys()]
    .map((ref) => ref.replace(/^refs\/tags\//, ""))
    .filter((tag) => RELEASE_TAG.test(tag))
    .sort((a, b) => {
      const [x, y] = [semver(a), semver(b)];
      return x[0]! - y[0]! || x[1]! - y[1]! || x[2]! - y[2]!;
    });
  const tag = tags.at(-1);
  if (!tag) throw new SyncRefusal(`${API_REPOSITORY} has no release tag.`);
  return tag;
}

/** The ref to fetch and the commit it names; a tag must exist as a tag. */
function resolve(target: SyncTarget): { ref: string; label: string } {
  if (target.kind === "unreleased") {
    return { ref: `refs/heads/${target.branch}`, label: target.branch };
  }
  const tag = target.kind === "latest" ? latestTag() : target.tag;
  return { ref: `refs/tags/${tag}`, label: tag };
}

function fetchContract(ref: string): { commit: string; contract: Buffer } {
  // The peeled line names the commit of an annotated tag.
  const expected = lsRemote([], [ref, `${ref}^{}`]).get(ref);
  if (!expected) {
    throw new SyncRefusal(`${API_REPOSITORY} has no ${ref}.`);
  }
  const dir = mkdtempSync(path.join(tmpdir(), "knotum-api-contract-"));
  try {
    git(["init", "--quiet", "--bare"], dir);
    git(
      ["fetch", "--quiet", "--depth=1", "--no-tags", API_REPOSITORY, ref],
      dir,
    );
    const commit = git(["rev-parse", "FETCH_HEAD^{commit}"], dir)
      .toString()
      .trim();
    if (commit !== expected) {
      throw new Error(`${ref} moved while syncing (${expected} -> ${commit}).`);
    }
    const contract = git(["show", `${commit}:${API_CONTRACT_PATH}`], dir);
    return { commit, contract };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

async function sync(args: readonly string[]): Promise<void> {
  const target = parseSyncArgs(args);
  const { ref, label } = resolve(target);
  const { commit, contract } = fetchContract(ref);
  // Generate first: a contract the generator rejects leaves every file as it was.
  const schema = await generateSchema(contract.toString("utf8"));

  const digest = sha256(contract);
  const source: ContractSource =
    target.kind === "unreleased"
      ? { unreleased: true, branch: target.branch, commit, sha256: digest }
      : { tag: label, commit, sha256: digest };
  writeFileSync(contractFile, contract);
  writeFileSync(sourceFile, `${JSON.stringify(source, null, 2)}\n`);
  writeFileSync(schemaFile, schema);

  console.log(`[api-client] contract ${label} (${commit}), sha256 ${digest}`);
  if (target.kind === "unreleased") {
    console.warn(
      [
        "",
        "!!! UNRELEASED CONTRACT !!!",
        `contract/openapi.json comes from the API branch ${target.branch}, not from a release.`,
        "The contract test fails until `sync <tag>` vendors the release that ships it:",
        "this is for a draft PR only and can never merge green.",
        "",
      ].join("\n"),
    );
  }
}

if (import.meta.main) {
  try {
    await sync(process.argv.slice(2));
  } catch (error) {
    console.error(
      `[api-client] sync: ${error instanceof Error ? error.message : String(error)}`,
    );
    process.exitCode = 1;
  }
}

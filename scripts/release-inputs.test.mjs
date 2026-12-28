import { execFileSync } from "node:child_process";
import { globSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { afterAll, beforeAll, expect, test, vi } from "vitest";

import { hasReleaseChanges } from "./release-inputs.mjs";

// Real git on synthetic trees in a throwaway repository: `git diff` takes a tree like a commit, so nothing commits.
let repo;

const git = (args, input) =>
  execFileSync("git", args, { cwd: repo, input, encoding: "utf8" }).trim();

const blobs = new Map();

function blobOf(content) {
  if (!blobs.has(content)) {
    blobs.set(content, git(["hash-object", "-w", "--stdin"], content));
  }
  return blobs.get(content);
}

function tree(files) {
  git(["read-tree", "--empty"]);
  const entries = Object.entries(files).map(
    ([file, content]) => `100644 ${blobOf(content)}\t${file}\0`,
  );
  git(["update-index", "-z", "--index-info"], entries.join(""));
  return git(["write-tree"]);
}

beforeAll(() => {
  // Run from a git hook, these would point git at the real repository.
  for (const name of Object.keys(process.env)) {
    if (name.startsWith("GIT_")) vi.stubEnv(name, undefined);
  }
  repo = mkdtempSync(path.join(tmpdir(), "release-inputs-"));
  git(["init", "--quiet"]);
});

afterAll(() => {
  vi.unstubAllEnvs();
  rmSync(repo, { recursive: true, force: true });
});

const manifest = (version, extra = {}) =>
  JSON.stringify({ name: "knotum-site", version, ...extra }, null, 2);

const compose = (image, tag, { memory = "1g", marker = true } = {}) =>
  [
    "services:",
    "  app:",
    `    image: ${image}:${tag}${marker ? " # x-release-please-version" : ""}`,
    "    deploy:",
    `      memory: ${memory}`,
    "",
  ].join("\n");

const SITE = "ghcr.io/knotum/site";
const PORTAL = "ghcr.io/knotum/site-portal";

const base = {
  "package.json": manifest("1.2.7"),
  "compose.yml": compose(SITE, "v1.2.7"),
  "compose.portal.yml": compose(PORTAL, "v1.2.7"),
};

/** The apps a change selects; `null` deletes a file. */
function selected(changes, before = {}) {
  const old = { ...base, ...before };
  const next = Object.fromEntries(
    Object.entries({ ...old, ...changes }).filter(([, text]) => text !== null),
  );
  const [from, to] = [tree(old), tree(next)];
  return ["marketing", "portal"].filter((app) =>
    hasReleaseChanges(app, from, to, repo),
  );
}

const both = ["marketing", "portal"];

test("a release commit alone selects no app", () => {
  expect(
    selected({
      "package.json": manifest("1.3.0"),
      "compose.yml": compose(SITE, "v1.3.0"),
      "compose.portal.yml": compose(PORTAL, "v1.3.0"),
      ".release-please-manifest.json": '{ ".": "1.3.0" }',
      "CHANGELOG.md": "## 1.3.0",
    }),
  ).toEqual([]);
});

test.each([
  ["apps/marketing/src/app/page.tsx", ["marketing"]],
  ["packages/documents/content/agb.md", ["marketing"]],
  ["packages/print-kit/lib.typ", ["marketing"]],
  ["apps/portal/src/proxy.ts", ["portal"]],
  ["packages/api-client/src/client.ts", ["portal"]],
  ["packages/ui/styles/tokens.css", both],
  ["packages/server/src/log.ts", both],
  ["packages/config/next/security-headers.mjs", both],
  ["Dockerfile", both],
  [".dockerignore", both],
  ["pnpm-lock.yaml", both],
  ["pnpm-workspace.yaml", both],
  ["patches/example@1.0.0.patch", both],
  [".github/workflows/build.yml", both],
  // Nobody classified these: deploy rather than miss a change.
  ["packages/new-package/src/index.ts", both],
  ["new-build-input.json", both],
  ["apps/marketing/public/hinweis.md", ["marketing"]],
  ["apps/marketing/src/app/größe\n.ts", ["marketing"]],
  ["docs/testing.md", []],
  ["packages/print-kit/README.md", []],
  [".github/workflows/ci.yml", []],
  ["apps/portal/e2e/smoke.spec.ts", []],
  ["apps/marketing/src/lib/health.test.mts", []],
  ["packages/ui/src/primitives/button.stories.tsx", []],
  ["packages/server/vitest.server-only.ts", []],
  ["scripts/design-ratchet.mjs", []],
])("a change to %j selects %j", (file, apps) => {
  expect(selected({ [file]: "after" }, { [file]: "before" })).toEqual(apps);
});

// A new transitive dependency on a previously private package could silently skip its new consumer
// on every later release that only touches that package. CI builds would still pass.
test.each(both)("%s follows every workspace dependency in its build", (app) => {
  const manifests = new Map(
    globSync(["apps/*/package.json", "packages/*/package.json"], {
      cwd: path.resolve(import.meta.dirname, ".."),
    }).map((file) => {
      const pkg = JSON.parse(
        readFileSync(path.resolve(import.meta.dirname, "..", file), "utf8"),
      );
      return [pkg.name, { file, pkg }];
    }),
  );
  const pending = new Set([`@knotum/${app}`]);
  for (const name of pending) {
    const { file, pkg } = manifests.get(name);
    expect(selected({ [file]: "changed" }), name).toContain(app);
    for (const group of [
      pkg.dependencies,
      pkg.devDependencies,
      pkg.optionalDependencies,
      pkg.peerDependencies,
    ]) {
      for (const [dependency, spec] of Object.entries(group ?? {})) {
        if (spec.startsWith("workspace:")) pending.add(dependency);
      }
    }
  }
});

test("a file moved between the apps selects both", () => {
  expect(
    selected(
      {
        "apps/marketing/src/lib/dates.ts": null,
        "apps/portal/src/lib/dates.ts": "same content",
      },
      { "apps/marketing/src/lib/dates.ts": "same content" },
    ),
  ).toEqual(both);
});

test("more than the version in the root package.json selects both", () => {
  expect(
    selected({
      "package.json": manifest("1.3.0", { packageManager: "pnpm@12.30.0" }),
    }),
  ).toEqual(both);
});

test.each([
  ["a setting next to the bump", compose(PORTAL, "v1.3.0", { memory: "512m" })],
  ["a lost marker", compose(PORTAL, "v1.3.0", { marker: false })],
  ["a tag that is no version", compose(PORTAL, "latest")],
  ["a deleted file", null],
])("in the portal's compose file, %s selects the portal", (_, text) => {
  expect(selected({ "compose.portal.yml": text })).toEqual(["portal"]);
});

test("a new tag on another image than the app's own selects the portal", () => {
  const other = "ghcr.io/knotum/other";
  expect(
    selected(
      { "compose.portal.yml": compose(other, "v1.3.0") },
      { "compose.portal.yml": compose(other, "v1.2.7") },
    ),
  ).toEqual(["portal"]);
});

test("a setting in the website's compose file selects the website", () => {
  expect(
    selected({ "compose.yml": compose(SITE, "v1.3.0", { memory: "2g" }) }),
  ).toEqual(["marketing"]);
});

test("an unknown commit throws instead of reporting no changes", () => {
  expect(() =>
    hasReleaseChanges("portal", tree(base), "1".repeat(40), repo),
  ).toThrow();
});

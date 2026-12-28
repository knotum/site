/**
 * Decides whether an app's deployed release inputs differ between two commits: what its image is built from, or its
 * compose file. A path nobody classified counts for both apps, so a gap costs a deploy too many, never a missed one.
 */
import { execFileSync } from "node:child_process";

/** What belongs to one app only; every other path is shared. */
export const APPS = {
  marketing: {
    image: "ghcr.io/knotum/site",
    compose: "compose.yml",
    target: "",
    health: "https://nachhilfe.leonweimann.de/health",
    directories: [
      "apps/marketing/",
      "packages/documents/",
      "packages/print-kit/",
    ],
  },
  portal: {
    image: "ghcr.io/knotum/site-portal",
    compose: "compose.portal.yml",
    target: "portal",
    health: "https://lernen.leonweimann.de/health",
    directories: ["apps/portal/", "packages/api-client/"],
  },
};

/** Paths that never reach a running container. Other Markdown counts: the legal texts are source. */
const NOT_RUNTIME = [
  /^docs\//,
  /^[^/]+\.md$/,
  /^(apps|packages)\/[^/]+\/(README|AGENTS|CLAUDE)\.md$/,
  // build.yml controls the build arguments and how an image is produced.
  /^\.github\/(?!workflows\/build\.yml$)/,
  /^(\.claude|\.vscode|scripts|tests)\//,
  /^(\.prettierignore|\.release-please-manifest\.json|release-please-config\.json)$/,
  /^(design-ratchet\.json|justfile|prettier\.config\.mjs|renovate\.json|vitest\.config\.mts)$/,
  /^apps\/[^/]+\/\.env[^/]*\.example$/,
  /^(apps|packages)\/[^/]+\/(e2e|src\/test|\.storybook)\//,
  /^packages\/print-kit\/test\//,
  /^(apps|packages)\/[^/]+\/(eslint|playwright|stryker|vitest)\.(config|server-only)\.[cm]?[jt]s$/,
  /^(apps|packages)\/[^/]+\/src\/.*\.(test|type-test|stories)\.[cm]?[jt]sx?$/,
];

/**
 * @param {"marketing" | "portal"} app
 * @param {string} base full SHA of the commit the app runs
 * @param {string} head full SHA of the commit to release
 * @param {string} [cwd] a directory in the repository
 * @returns {boolean} whether the app needs a deploy; throws when git fails or a root package.json is not JSON
 */
export function hasReleaseChanges(app, base, head, cwd = process.cwd()) {
  return changedFiles(base, head, cwd).some(
    (file) => affects(app, file.path) && !isVersionBump(app, file, cwd),
  );
}

function affects(app, path) {
  const ownedByOther = Object.entries(APPS).some(
    ([name, { compose, directories }]) =>
      name !== app &&
      (path === compose || directories.some((dir) => path.startsWith(dir))),
  );
  return !ownedByOther && !NOT_RUNTIME.some((pattern) => pattern.test(path));
}

/** Whether the file differs only in the version release-please writes into it. */
function isVersionBump(app, file, cwd) {
  const { image, compose } = APPS[app];
  if (file.path !== "package.json" && file.path !== compose) return false;
  const normalize =
    file.path === "package.json"
      ? withoutVersion
      : (text) => withoutImageTag(text, image);
  // An added, deleted or retyped file has no counterpart to compare with.
  if (file.status !== "M" || file.oldMode !== file.newMode) {
    return false;
  }
  const [before, after] = [file.oldBlob, file.newBlob].map((blob) =>
    normalize(git(["cat-file", "blob", blob], cwd)),
  );
  return before === after;
}

function withoutVersion(text) {
  return JSON.stringify({ ...JSON.parse(text), version: null });
}

/** Blanks the release tag on the app's own annotated `image:` line; the rest of the line still counts. */
function withoutImageTag(text, image) {
  return text.replace(
    /^([ \t]*image: )(\S+):v\d+\.\d+\.\d+(?:-[\w.-]+)?( # x-release-please-version)$/gm,
    (line, key, name, marker) =>
      name === image ? `${key}${name}:<version>${marker}` : line,
  );
}

/** The files that differ between the two trees; a rename is a deletion plus an addition, so both ends count. */
function changedFiles(base, head, cwd) {
  const fields = git(
    [
      "diff",
      "--raw",
      "-z",
      "--no-abbrev",
      "--no-renames",
      // Against a user's git config that would narrow the comparison.
      "--no-relative",
      "--ignore-submodules=none",
      base,
      head,
      "--",
    ],
    cwd,
  ).split("\0");
  const files = [];
  // Each entry is `:<old mode> <new mode> <old blob> <new blob> <status>`, NUL, path, NUL.
  for (let i = 0; i + 1 < fields.length; i += 2) {
    const [oldMode, newMode, oldBlob, newBlob, status] = fields[i]
      .slice(1)
      .split(" ");
    files.push({
      path: fields[i + 1],
      oldMode,
      newMode,
      oldBlob,
      newBlob,
      status,
    });
  }
  return files;
}

function git(args, cwd) {
  return execFileSync("git", args, {
    cwd,
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
    stdio: ["ignore", "pipe", "pipe"],
  });
}

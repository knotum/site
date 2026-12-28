/** Run on a full checkout, before any production environment is requested. No credentials needed. */
import { execFileSync } from "node:child_process";
import { appendFileSync } from "node:fs";
import { setTimeout as delay } from "node:timers/promises";

import { APPS, hasReleaseChanges } from "./release-inputs.mjs";

// The last website release before the organization move used a different package (site#315).
// Remove this exception when that release is no longer a rollback option.
const PRE_MOVE = "c9b81a07d7f690b87c172dd0527aa483634a7906";
const MOVED_WEBSITE = "999942c97c0d5fb9f3be1a47aefe2099e984b58c";

function git(...args) {
  return execFileSync("git", args, {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  }).trimEnd();
}

function versionNumber(value) {
  if (
    typeof value !== "string" ||
    !/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(value)
  )
    return;
  const parts = value.split(".").map(Number);
  if (parts.every(Number.isSafeInteger)) return parts;
}

/** An untagged version or a tag on a different branch is not a trusted baseline. */
function releaseCommit(version, head) {
  try {
    const sha = git(
      "rev-parse",
      "--verify",
      "--quiet",
      `refs/tags/v${version}^{commit}`,
    );
    git("merge-base", "--is-ancestor", sha, head);
    return sha;
  } catch (error) {
    if (error.status !== 1) throw error;
  }
}

const checkout = {
  head: () => git("rev-parse", "HEAD"),
  releaseCommit,
  file: (sha, path) => git("show", `${sha}:${path}`),
  changed: hasReleaseChanges,
};

function imageAt(repo, sha, file) {
  const images = repo
    .file(sha, file)
    .split("\n")
    .filter((line) => /^\s*image:/.test(line));
  const image = images[0]?.match(
    /^\s*image: (\S+) # x-release-please-version$/,
  )?.[1];
  if (images.length !== 1 || !image)
    throw new Error(`Expected one annotated image in ${file}`);
  return image;
}

async function liveVersion(url) {
  for (let attempt = 0; attempt < 3; attempt++) {
    if (attempt) await delay(1000);
    try {
      const response = await fetch(url, {
        cache: "no-store",
        redirect: "error",
        signal: AbortSignal.timeout(5000),
      });
      if (response.ok) {
        const { status, version } = await response.json();
        if (status === "ok" && versionNumber(version)) return version;
      }
    } catch {
      // A host without its first deployment may not even resolve. Never log response bodies.
    }
  }
}

/** Compare against what this app runs, including after a skipped release, failed deploy or manual rollback. */
function automaticAction(repo, app, version, sha, live) {
  const current = versionNumber(live);
  if (!current) return "build";
  const wanted = versionNumber(version);
  const difference = current
    .map((part, i) => part - wanted[i])
    .find((part) => part !== 0);
  if (difference > 0)
    throw new Error(
      `${app} already runs a newer version. Refusing an automatic downgrade.`,
    );
  const base = repo.releaseCommit(live, sha);
  return !base || repo.changed(app, base, sha) ? "build" : "skip";
}

export async function planRelease(
  { app, event, version, releaseSha, dryRun },
  repo = checkout,
) {
  if (!Object.hasOwn(APPS, app) || !versionNumber(version))
    throw new Error("Expected an app and X.Y.Z");
  const { target, image, compose, health } = APPS[app];
  const manual = event === "workflow_dispatch";
  if (!manual && (event !== "push" || dryRun))
    throw new Error("Unexpected release event");

  const head = repo.head();
  // A read-only preflight checks the template on main before the first image or tag exists.
  const sha = dryRun ? head : repo.releaseCommit(version, head);
  if (!sha || (!manual && (sha !== releaseSha || sha !== head))) {
    throw new Error("Expected the released tag in the checked-out history");
  }
  if (JSON.parse(repo.file(sha, "package.json")).version !== version) {
    throw new Error("Version does not match package.json");
  }

  const legacy = app === "marketing" ? imageAt(repo, PRE_MOVE, compose) : "";
  if (
    legacy &&
    !/^ghcr\.io\/[a-z0-9._-]+\/[a-z0-9._-]+:v1\.2\.7$/.test(legacy)
  ) {
    throw new Error("Unexpected image at the pre-move website release");
  }
  const reference = imageAt(repo, sha, compose);
  const expected = sha === PRE_MOVE ? legacy : `${image}:v${version}`;
  if (reference !== expected)
    throw new Error(`Wrong image or version in ${compose}`);

  const live = manual ? undefined : await liveVersion(health);
  const action = manual
    ? dryRun
      ? "dry-run"
      : "manual"
    : automaticAction(repo, app, version, sha, live);
  let composeSha = sha;
  let inspect = action === "manual" ? reference : "";
  if (manual && app === "marketing" && version === "1.2.7") {
    // #315 moved only the package path. Verify that exact change against the tagged release.
    const tagged = dryRun ? repo.releaseCommit(version, head) : sha;
    if (tagged !== PRE_MOVE)
      throw new Error("Expected the original website release tag for 1.2.7");
    inspect = `${image}:v${version}`;
    const original = repo.file(PRE_MOVE, compose);
    const migrated = repo.file(MOVED_WEBSITE, compose);
    if (migrated !== original.replace(`image: ${legacy}`, `image: ${inspect}`))
      throw new Error("Unexpected changes in the migrated Compose file");
    // A dry run still checks today's template. Only recovery sends the migrated file to Dokploy.
    if (!dryRun) composeSha = MOVED_WEBSITE;
  }
  return {
    action,
    sha: composeSha,
    target,
    image,
    health,
    legacy,
    inspect,
    live,
  };
}

if (import.meta.main) {
  const {
    APP: app,
    VERSION: version,
    RELEASE_SHA: releaseSha,
    GITHUB_EVENT_NAME: event,
    DRY_RUN,
    GITHUB_OUTPUT,
    GITHUB_STEP_SUMMARY,
  } = process.env;
  if (DRY_RUN !== "true" && DRY_RUN !== "false")
    throw new Error("Missing dry run choice");
  const { live, ...outputs } = await planRelease({
    app,
    event,
    version,
    releaseSha,
    dryRun: DRY_RUN === "true",
  });
  for (const [key, value] of Object.entries(outputs))
    appendFileSync(GITHUB_OUTPUT, `${key}=${value}\n`);
  const baseline = event === "push" ? ` (live: ${live ?? "unavailable"})` : "";
  appendFileSync(
    GITHUB_STEP_SUMMARY,
    `### ${app} v${version} — ${outputs.action}${baseline}\n`,
  );
}

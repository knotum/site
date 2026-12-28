import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { planRelease } from "./plan-release.mjs";

// A missed or misdirected app first shows up on a real release. Use synthetic history and health responses here.
// release-inputs.test.mjs exercises the actual git diff on local trees.
const release = {
  app: "portal",
  event: "push",
  version: "2.10.0",
  releaseSha: "next",
};
const dispatch = {
  app: "marketing",
  event: "workflow_dispatch",
  version: "2.8.0",
  dryRun: false,
};
const oldWebsite = "c9b81a07d7f690b87c172dd0527aa483634a7906";
const movedWebsite = "999942c97c0d5fb9f3be1a47aefe2099e984b58c";
const replica = "ghcr.io/knotum/site:v1.2.7";
const tags = {
  "1.2.7": oldWebsite,
  "2.8.0": "old",
  "2.9.0": "previous",
  "2.10.0": "next",
};
const formerImage = "ghcr.io/example/website:v1.2.7";
const image = (name) => `  image: ${name} # x-release-please-version`;

function history() {
  return {
    head: () => "next",
    releaseCommit: vi.fn((version) => tags[version]),
    changed: vi.fn(() => true),
    file(sha, path) {
      if (sha === movedWebsite && path === "compose.yml") return image(replica);
      const version = Object.keys(tags).find((tag) => tags[tag] === sha);
      if (path === "package.json") return JSON.stringify({ version });
      if (path === "compose.yml")
        return image(
          sha === oldWebsite ? formerImage : `ghcr.io/knotum/site:v${version}`,
        );
      if (path === "compose.portal.yml" && sha !== oldWebsite)
        return image(`ghcr.io/knotum/site-portal:v${version}`);
      throw new Error("Missing file at release");
    },
  };
}

beforeEach(() => {
  vi.stubGlobal("fetch", vi.fn());
});
afterEach(() => vi.unstubAllGlobals());

function healthy(version) {
  fetch.mockResolvedValue({
    ok: true,
    json: async () => ({ status: "ok", version }),
  });
}

test.each([true, false])(
  "compare with the live app across a missed release (changed: %s)",
  async (changed) => {
    const repo = history();
    repo.changed.mockReturnValue(changed);
    healthy("2.8.0");
    const plan = await planRelease(release, repo);
    expect(repo.releaseCommit).toHaveBeenLastCalledWith("2.8.0", "next");
    expect(repo.changed).toHaveBeenCalledWith("portal", "old", "next");
    expect(fetch).toHaveBeenCalledWith(
      "https://lernen.leonweimann.de/health",
      expect.objectContaining({ cache: "no-store", redirect: "error" }),
    );
    expect(plan).toMatchObject({
      action: changed ? "build" : "skip",
      target: "portal",
      image: "ghcr.io/knotum/site-portal",
      legacy: "",
    });
  },
);

test("an unreachable first host, an unhealthy response and an invalid version cannot skip an app", async () => {
  vi.useFakeTimers();
  try {
    fetch
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValueOnce(
        Response.json({ status: "error", version: "2.8.0" }),
      )
      .mockResolvedValueOnce(
        Response.json({ status: "ok", version: "unknown" }),
      );
    const repo = history();
    repo.changed.mockReturnValue(false);
    const plan = planRelease(release, repo);
    await vi.runAllTimersAsync();
    await expect(plan).resolves.toMatchObject({ action: "build" });
    expect(repo.changed).not.toHaveBeenCalled();
  } finally {
    vi.useRealTimers();
  }
});

test("an unknown live tag selects a build", async () => {
  healthy("2.7.0");
  await expect(planRelease(release, history())).resolves.toMatchObject({
    action: "build",
  });
});

test("a stale run cannot automatically downgrade a newer host", async () => {
  healthy("2.11.0");
  await expect(planRelease(release, history())).rejects.toThrow("downgrade");
});

test("manual recovery restores the selected app's tagged file even when main advanced", async () => {
  const plan = await planRelease(dispatch, history());
  expect(plan).toMatchObject({
    action: "manual",
    sha: "old",
    target: "",
    inspect: "ghcr.io/knotum/site:v2.8.0",
    legacy: formerImage,
    health: "https://nachhilfe.leonweimann.de/health",
  });
  expect(fetch).not.toHaveBeenCalled();
});

test("only the website can recover 1.2.7 using the migrated Compose and image", async () => {
  const request = { ...dispatch, version: "1.2.7" };
  await expect(planRelease(request, history())).resolves.toMatchObject({
    action: "manual",
    sha: movedWebsite,
    inspect: replica,
    legacy: formerImage,
  });
  await expect(
    planRelease({ ...request, app: "portal" }, history()),
  ).rejects.toThrow("Missing file");
});

function firstWebsiteHistory() {
  const repo = history();
  const file = repo.file;
  repo.file = (sha, path) => {
    if (sha !== "next") return file(sha, path);
    if (path === "package.json") return JSON.stringify({ version: "1.2.7" });
    return image(replica);
  };
  return repo;
}

const firstDryRun = { ...dispatch, version: "1.2.7", dryRun: true };

test("the first website dry run checks the replica and retains the template on main", async () => {
  await expect(
    planRelease(firstDryRun, firstWebsiteHistory()),
  ).resolves.toMatchObject({
    action: "dry-run",
    sha: "next",
    inspect: replica,
  });
});

test("a rollback refuses unrelated changes in the migrated Compose", async () => {
  const repo = history();
  const file = repo.file;
  repo.file = (sha, path) =>
    sha === movedWebsite
      ? image(replica) + "\n  privileged: true"
      : file(sha, path);
  await expect(
    planRelease({ ...dispatch, version: "1.2.7" }, repo),
  ).rejects.toThrow(/migrated Compose/);
});

test.each([undefined, movedWebsite])(
  "the website dry run refuses a missing or moved 1.2.7 tag (%s)",
  async (tag) => {
    const repo = firstWebsiteHistory();
    repo.releaseCommit.mockReturnValue(tag);
    await expect(planRelease(firstDryRun, repo)).rejects.toThrow(
      /original website release tag/,
    );
  },
);

test("a dry run checks main's template before the first portal image is published", async () => {
  const repo = history();
  repo.releaseCommit.mockReturnValue(undefined);
  const plan = await planRelease(
    { ...dispatch, app: "portal", version: release.version, dryRun: true },
    repo,
  );
  expect(plan).toMatchObject({
    action: "dry-run",
    inspect: "",
    sha: "next",
    target: "portal",
  });
  expect(fetch).not.toHaveBeenCalled();
});

test.each([
  { ...dispatch, app: "constructor" },
  { ...dispatch, version: "v2.8.0" },
  { ...dispatch, version: "2.8.0\nsha=next" },
  { ...dispatch, version: "2.7.0" },
  { ...dispatch, dryRun: true },
  { ...release, releaseSha: "old" },
  { ...release, event: "pull_request" },
])(
  "reject an invalid or mismatched request %j before contacting a host",
  async (request) => {
    await expect(planRelease(request, history())).rejects.toThrow();
    expect(fetch).not.toHaveBeenCalled();
  },
);

test.each([
  "site",
  "site-portal:v2.9.0",
  "site-portal:v2.10.0\n  image: other",
])("reject a portal release with a crossed or stale image %s", async (ref) => {
  const repo = history();
  const file = repo.file;
  repo.file = (sha, path) =>
    path === "compose.portal.yml"
      ? image("ghcr.io/knotum/" + ref)
      : file(sha, path);
  await expect(planRelease(release, repo)).rejects.toThrow(/image/);
  expect(fetch).not.toHaveBeenCalled();
});

import { readFileSync } from "node:fs";
import path from "node:path";

import type { NextConfig } from "next";

import { securityHeaders } from "@knotum/config/next/security-headers.mjs";

const repoRoot = path.join(__dirname, "../..");

// The released version has to be baked into the image: `/health` reports it so the
// deploy can prove the new version is the one answering, and the standalone bundle
// the image ships carries no root `package.json` to read it from at runtime.
const { version } = JSON.parse(
  readFileSync(path.join(repoRoot, "package.json"), "utf8"),
) as { version?: string };

if (!version) {
  throw new Error(
    "The root package.json carries no version - /health would report none.",
  );
}

const nextConfig: NextConfig = {
  // The root AGENTS.md is the repo's only agent anchor (E-15); `next dev` would otherwise write one into
  // apps/portal/: its docs rules (`agentRules`) and its upgrade-reminder block (`agentUpgrade`).
  agentRules: false,
  experimental: {
    agentUpgrade: false,
    // React's taint API: the session's tokens are tainted as a second guard against reaching the client
    // (docs/specs/admin-app.md, Rules of the arc). It switches the app directory to React's experimental channel.
    taint: true,
  },
  // Emit a self-contained server bundle (.next/standalone) so the Docker
  // runtime image ships only the server plus the node_modules it actually uses.
  output: "standalone",
  // The app lives in a pnpm workspace; trace files from the repo root so the
  // standalone bundle includes dependencies hoisted to the root store.
  outputFileTracingRoot: repoRoot,
  // Inlined into the bundle at build time; `/health` reports it as `version`.
  env: { APP_VERSION: version },
  // Internal packages ship TypeScript sources; Next compiles them in place.
  transpilePackages: ["@knotum/ui", "@knotum/api-client", "@knotum/server"],
  allowedDevOrigins: process.env.ALLOWED_DEV_ORIGINS
    ? process.env.ALLOWED_DEV_ORIGINS.split(",")
    : [],
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          // The portal is never framed, not even by its own origin (AD-07).
          ...securityHeaders({ frameOptions: "DENY" }),
          // No response of the portal belongs in a search index (AD-07); robots.txt disallows crawling as well.
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
        ],
      },
    ];
  },
};

export default nextConfig;

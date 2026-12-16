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
  // apps/marketing/: its docs rules (`agentRules`) and, since 16.5, its upgrade-reminder block (`agentUpgrade`).
  agentRules: false,
  experimental: {
    agentUpgrade: false,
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
  transpilePackages: ["@knotum/ui", "@knotum/documents", "@knotum/server"],
  // A PDF import is its bytes (`src/pdf.d.ts`): the legal PDFs' route handlers prerender them into the build
  // (`app/<slug>.pdf/route.ts`). A global rule, as a per-import attribute fails in 16.4.5 (E-11 of
  // docs/specs/documents.md).
  turbopack: { rules: { "*.pdf": { type: "bytes" } } },
  allowedDevOrigins: process.env.ALLOWED_DEV_ORIGINS
    ? process.env.ALLOWED_DEV_ORIGINS.split(",")
    : [],
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders({ frameOptions: "SAMEORIGIN" }),
      },
    ];
  },
};

export default nextConfig;

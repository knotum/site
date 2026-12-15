/**
 * Baseline security headers for every response of a Next.js app in this workspace, for its `headers()` in
 * `next.config.ts`. No Content-Security-Policy here: a strict one needs a per-request nonce, so an app sets it in
 * its `proxy.ts`. The website has none yet, as its theme script and the Umami tracker need a nonce and an allowlist.
 *
 * @param {{ frameOptions: "SAMEORIGIN" | "DENY" }} options `X-Frame-Options`: the website allows its own origin,
 *   an app that is never framed denies every origin
 * @returns {{ key: string, value: string }[]} the headers, in the order they are sent
 */
export function securityHeaders({ frameOptions }) {
  return [
    // Force HTTPS for two years (HTTP→HTTPS redirect already happens at the edge).
    // No `preload` on purpose — that's a commitment for the whole apex domain.
    {
      key: "Strict-Transport-Security",
      value: "max-age=63072000; includeSubDomains",
    },
    // Don't let browsers MIME-sniff responses away from their declared type.
    { key: "X-Content-Type-Options", value: "nosniff" },
    // Send only the origin as referrer on cross-origin navigations.
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    // Clickjacking protection.
    { key: "X-Frame-Options", value: frameOptions },
    // Disable powerful features the apps don't use, incl. the Topics API.
    {
      key: "Permissions-Policy",
      value: "camera=(), microphone=(), geolocation=(), browsing-topics=()",
    },
  ];
}

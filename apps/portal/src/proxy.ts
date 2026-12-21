import { NextResponse, type NextRequest } from "next/server";

import { contentSecurityPolicy, createNonce, NONCE_HEADER } from "@/lib/csp";
import { isProduction } from "@/lib/env";
import { routes } from "@/lib/routes";
import { looksLikeSessionId, sessionCookieName } from "@/modules/auth/server";

/** What answers without a session: the login, the health check, robots.txt, the build's files and the icons. */
const OPEN_PATHS = new Set<string>([
  routes.login,
  "/health",
  "/robots.txt",
  "/favicon.ico",
  "/icon.png",
  "/apple-icon.png",
  // The navigation's logo: `/_next/image` fetches it from this server without the visitor's cookie.
  "/logo-icon.png",
]);
const OPEN_PREFIXES = ["/_next/static/", "/_next/image"];

const isOpen = (pathname: string) =>
  OPEN_PATHS.has(pathname) ||
  OPEN_PREFIXES.some((prefix) => pathname.startsWith(prefix));

/**
 * A server action's call from a page that is open. Redirected here, it would reach the browser as a lost answer and
 * a write would read as "may have happened"; let through, the action's own `requireSession()` answers with the
 * login. The header is the client's word, so it opens nothing: every action and every page checks the session.
 */
const isServerAction = (request: NextRequest) =>
  request.method === "POST" && request.headers.has("next-action");

/**
 * Runs before every request, static files included, so every response carries the CSP (docs/specs/admin-app.md,
 * Session, `proxy.ts`). A request without a session cookie of the right shape goes to `/login`, a prefetch like
 * the navigation it prepares, a server action's call excepted; whether the session exists is checked by every page, route handler and action itself (`requireSession`).
 */
export function proxy(request: NextRequest) {
  const nonce = createNonce();
  const policy = contentSecurityPolicy(nonce, {
    development: !isProduction(),
  });

  const { pathname } = request.nextUrl;
  if (
    !isOpen(pathname) &&
    !isServerAction(request) &&
    !looksLikeSessionId(request.cookies.get(sessionCookieName())?.value)
  ) {
    const response = NextResponse.redirect(new URL(routes.login, request.url));
    response.headers.set("Content-Security-Policy", policy);
    return response;
  }

  // Next reads the nonce from the request's policy and puts it on the scripts and styles it renders; the root
  // layout reads it from its own header for the styles a library injects (`StyleNonce`). Both are overwritten,
  // never taken from the client.
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("Content-Security-Policy", policy);
  requestHeaders.set(NONCE_HEADER, nonce);

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", policy);
  return response;
}

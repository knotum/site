import { NextResponse, type NextRequest } from "next/server";

import { contentSecurityPolicy, createNonce, NONCE_HEADER } from "@/lib/csp";
import { isProduction } from "@/lib/env";

/**
 * Runs before every request, static files included, so every response carries the CSP (docs/specs/admin-app.md,
 * Session, `proxy.ts`). The redirect to `/login` without a session cookie comes with the login (S5).
 */
export function proxy(request: NextRequest) {
  const nonce = createNonce();
  const policy = contentSecurityPolicy(nonce, {
    development: !isProduction(),
  });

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

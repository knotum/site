/**
 * The portal's Content-Security-Policy (docs/specs/admin-app.md, Session, CSP). `proxy.ts` sends it on every
 * response with a fresh nonce; Next reads the nonce from the request's copy and puts it on its scripts and styles.
 *
 * In development only, React needs `'unsafe-eval'` for its debugging stacks and the dev server injects styles
 * without a nonce (Next's CSP guide); a production build sends neither.
 */
export function contentSecurityPolicy(
  nonce: string,
  { development }: { development: boolean },
): string {
  const directives = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${development ? " 'unsafe-eval'" : ""}`,
    development
      ? "style-src 'self' 'unsafe-inline'"
      : `style-src 'self' 'nonce-${nonce}'`,
    "style-src-attr 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self'",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ];
  return directives.join("; ");
}

/** The request header `proxy.ts` sets to the response's nonce, for the root layout. */
export const NONCE_HEADER = "x-nonce";

/** A nonce for one response: 16 random bytes, base64. */
export function createNonce(): string {
  return btoa(
    String.fromCharCode(...crypto.getRandomValues(new Uint8Array(16))),
  );
}

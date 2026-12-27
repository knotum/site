"use client";

import { useInsertionEffect } from "react";

declare global {
  var __webpack_nonce__: string | undefined;
}

/**
 * Hands the document's CSP nonce to the styles a library injects at runtime. The scroll lock of the
 * `@knotum/ui` overlays (Radix, through `react-style-singleton` and `get-nonce`) adds a `<style>` element
 * when a dialog opens and takes its nonce from the global `__webpack_nonce__`, which Turbopack leaves as a
 * plain global (webpack would compile it to `__webpack_require__.nc`). Without it, `style-src` blocks that
 * element. Render it once, before the page.
 *
 * The value is set once per document: a refresh of the root layout (`router.refresh()`, a server action that
 * sets a cookie) renders it again with the nonce of a new response, but the document keeps the policy, and
 * so the nonce, it was loaded with.
 */
export function StyleNonce({ nonce }: { nonce: string }) {
  useInsertionEffect(() => {
    globalThis.__webpack_nonce__ ??= nonce;
  }, [nonce]);
  return null;
}

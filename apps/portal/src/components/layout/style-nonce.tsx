"use client";

import { useInsertionEffect } from "react";

declare global {
  var __webpack_nonce__: string | undefined;
}

/**
 * Hands the request's CSP nonce to the styles a library injects at runtime. The scroll lock of the
 * `@knotum/ui` overlays (Radix, through `react-style-singleton` and `get-nonce`) adds a `<style>` element
 * when a dialog opens and takes its nonce from the global `__webpack_nonce__`, which the bundler leaves as
 * a plain global. Without it, `style-src` blocks that element. Render it once, before the page.
 */
export function StyleNonce({ nonce }: { nonce: string }) {
  useInsertionEffect(() => {
    globalThis.__webpack_nonce__ = nonce;
  }, [nonce]);
  return null;
}

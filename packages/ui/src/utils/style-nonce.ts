declare global {
  var __webpack_nonce__: string | undefined;
}

/**
 * The document's CSP nonce for a `<style>` a library renders with a component. An app whose policy allows no
 * inline style sets it as the global `__webpack_nonce__`, which the overlays' scroll lock reads as well
 * (`get-nonce`). Undefined elsewhere. Read it while rendering what opens, as the app sets it on hydration.
 */
export function styleNonce(): string | undefined {
  return globalThis.__webpack_nonce__;
}

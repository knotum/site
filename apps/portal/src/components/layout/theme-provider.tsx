"use client";

import { useState } from "react";

import { ThemeProvider as SharedThemeProvider } from "@knotum/ui/shell/theme-provider";

/**
 * The shared theme provider under the portal's CSP (AD-19): its inline script, which sets the theme before the
 * first paint, and the `<style>` that holds transitions still during a switch both need the document's nonce.
 *
 * The first nonce stays: a refresh of the root layout renders it again with the nonce of a new response, but the
 * document keeps the policy it was loaded with (as in `StyleNonce`).
 */
export function ThemeProvider({
  nonce,
  children,
}: {
  nonce: string | undefined;
  children: React.ReactNode;
}) {
  const [documentNonce] = useState(nonce);
  return (
    <SharedThemeProvider nonce={documentNonce}>{children}</SharedThemeProvider>
  );
}

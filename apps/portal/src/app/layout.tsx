import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import { connection } from "next/server";

// The fonts come first: their @font-face rules stay ahead of globals.css in the built CSS.
import { fontVariables } from "@knotum/ui/shell/fonts";

import "./globals.css";
import { StyleNonce } from "@/components/layout/style-nonce";
import { ThemeProvider } from "@/components/layout/theme-provider";
import { NONCE_HEADER } from "@/lib/csp";
import { siteMetadata, siteViewport } from "@/lib/metadata";

export const metadata: Metadata = siteMetadata;

export const viewport: Viewport = siteViewport;

/**
 * The theme follows the system until the navigation's toggle overrides it (AD-19); its script sets `data-theme` on
 * `<html>` before hydration. A page brings its own `<main>`: the admin's shell is one.
 */
export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  // Every route renders per request: Next puts the CSP nonce of `proxy.ts` only into a rendered response, never
  // into a page prerendered at build time.
  await connection();
  const nonce = (await headers()).get(NONCE_HEADER) ?? undefined;

  return (
    <html lang="de" suppressHydrationWarning className={fontVariables}>
      <body className="flex min-h-dvh flex-col">
        {nonce && <StyleNonce nonce={nonce} />}
        <ThemeProvider nonce={nonce}>{children}</ThemeProvider>
      </body>
    </html>
  );
}

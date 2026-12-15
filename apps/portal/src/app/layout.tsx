import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import { connection } from "next/server";

// The fonts come first: their @font-face rules stay ahead of globals.css in the built CSS.
import { fontVariables } from "@knotum/ui/shell/fonts";

import "./globals.css";
import { StyleNonce } from "@/components/layout/style-nonce";
import { NONCE_HEADER } from "@/lib/csp";
import { siteMetadata, siteViewport } from "@/lib/metadata";

export const metadata: Metadata = siteMetadata;

export const viewport: Viewport = siteViewport;

/**
 * No `ThemeProvider` (AD-19): its inline script would need the CSP nonce, and
 * the light tokens sit on `:root`.
 */
export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  // Every route renders per request: Next puts the CSP nonce of `proxy.ts` only into a rendered response, never
  // into a page prerendered at build time.
  await connection();
  const nonce = (await headers()).get(NONCE_HEADER);

  return (
    <html lang="de" className={fontVariables}>
      <body className="flex min-h-dvh flex-col">
        {nonce && <StyleNonce nonce={nonce} />}
        <main id="main" className="flex-1">
          {children}
        </main>
      </body>
    </html>
  );
}

"use client";

// The fonts come first, as in layout.tsx: their @font-face rules stay ahead of globals.css.
import { fontVariables } from "@knotum/ui/shell/fonts";

import "./globals.css";
import { useEffect } from "react";

import { errorPage } from "@/content/status";
import {
  siteViewport,
  siteViewportContent,
  templatedTitle,
} from "@/lib/metadata";

import { ErrorState } from "./_components/error-state";

/**
 * Root error boundary. It replaces the root layout when the layout itself fails,
 * so it renders its own document - the brand fonts, the global styles and the
 * layout's viewport.
 */
export default function GlobalError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="de" className={fontVariables}>
      <body className="flex min-h-dvh flex-col">
        {/* React hoists these into <head>; the layout's metadata is gone with it. */}
        <title>{templatedTitle(errorPage.eyebrow)}</title>
        <meta name="viewport" content={siteViewportContent} />
        <meta name="theme-color" content={siteViewport.themeColor} />
        <meta name="robots" content="noindex, nofollow" />
        <main id="main" className="flex-1">
          <ErrorState onRetry={retry} />
        </main>
      </body>
    </html>
  );
}

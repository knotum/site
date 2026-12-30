import type { Metadata, Viewport } from "next";

import { brandColors } from "@knotum/ui/tokens/colors";
import { site } from "@/content/site";

/** A page title in the portal's template, for a document Next's metadata does not reach. */
export function templatedTitle(title: string): string {
  // A replacer function, so `$&` and similar patterns in a title stay literal.
  return site.titleTemplate.replace("%s", () => title);
}

/**
 * The root layout's viewport. `global-error.tsx` replaces the layout, where the `viewport` export does not reach, and renders the same
 * tags from it.
 */
export const siteViewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: brandColors.bg },
    { media: "(prefers-color-scheme: dark)", color: brandColors.bgDark },
  ],
} satisfies Viewport;

/** `siteViewport` as the content of `<meta name="viewport">`, in Next's order. */
export const siteViewportContent = [
  `width=${siteViewport.width}`,
  `initial-scale=${siteViewport.initialScale}`,
].join(", ");

/**
 * The root layout's defaults. No page of the portal is indexed (AD-07): the
 * meta tag repeats the `X-Robots-Tag` header of `next.config.ts`. The icons
 * live in `public/`, which the image copies.
 */
export const siteMetadata: Metadata = {
  title: { default: site.name, template: site.titleTemplate },
  robots: { index: false, follow: false },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icon.png", type: "image/png", sizes: "512x512" },
    ],
    apple: { url: "/apple-icon.png", sizes: "180x180" },
  },
};

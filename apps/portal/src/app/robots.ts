import type { MetadataRoute } from "next";

/** The portal is closed to crawlers: every path is disallowed (AD-07). */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", disallow: "/" } };
}

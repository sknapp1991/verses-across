import type { MetadataRoute } from "next";
import { SITE } from "@/lib/seo-shared";

/** Everything may be indexed except the API and side by side (any pairing of passages: endless addresses, never indexed); points crawlers at the sitemap. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/api/", "/side-by-side"] }],
    sitemap: `${SITE}/sitemap.xml`,
  };
}

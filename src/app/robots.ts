import type { MetadataRoute } from "next";
import { siteUrl } from "@/data/seo";

// Served at /robots.txt — open to all crawlers, and points them to the sitemap.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api"] },
    sitemap: `${siteUrl}/sitemap.xml`,
    host: siteUrl,
  };
}

import type { MetadataRoute } from "next";
import { siteUrl } from "@/data/seo";

// Served at /sitemap.xml — every public page, for Google Search Console.
export default function sitemap(): MetadataRoute.Sitemap {
  const pages: { path: string; priority: number }[] = [
    { path: "", priority: 1 },
    { path: "/weddings", priority: 0.9 },
    { path: "/property", priority: 0.9 },
    { path: "/films", priority: 0.8 },
    { path: "/corporate", priority: 0.8 },
    { path: "/about", priority: 0.7 },
  ];
  const now = new Date();
  return pages.map((p) => ({ url: `${siteUrl}${p.path}`, lastModified: now, changeFrequency: "monthly", priority: p.priority }));
}

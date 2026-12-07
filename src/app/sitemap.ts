import type { MetadataRoute } from "next";
import { TOOLS } from "@/lib/pdf/tools";
import { SITE_URL } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  return [
    { url: SITE_URL, lastModified, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE_URL}/pdf`, lastModified, changeFrequency: "weekly", priority: 0.8 },
    ...TOOLS.map((tool) => ({
      url: `${SITE_URL}/pdf/${tool.id}`,
      lastModified,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
    { url: `${SITE_URL}/webdesk`, lastModified, changeFrequency: "monthly", priority: 0.5 },
  ];
}

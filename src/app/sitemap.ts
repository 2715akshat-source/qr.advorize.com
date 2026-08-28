import type { MetadataRoute } from "next";
import { qrTypes } from "@/lib/qr/types";
import { absolute } from "@/lib/seo";

/**
 * Every page this site has, which is the home page plus one per kind of
 * code. The list comes from the same array the routes are generated from, so
 * a new type cannot be published without appearing here.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date(process.env.BUILD_TIME ?? Date.now());

  return [
    { url: absolute("/"), lastModified, changeFrequency: "weekly", priority: 1 },
    ...qrTypes.map((t) => ({
      url: absolute(`/${t.slug}`),
      lastModified,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
  ];
}

import type { MetadataRoute } from "next";
import { qrTypes } from "@/lib/qr/types";
import { variants } from "@/lib/variants";
import { absolute } from "@/lib/seo";

/**
 * Every page this site has.
 *
 * Built from the same arrays the routes are generated from, so a page cannot
 * be published without appearing here — which was the point of the previous
 * version too, until the intent pages arrived and it kept listing only the
 * twelve type pages.
 *
 * Excluded on purpose: the signed-in half of the product (`/dashboard`,
 * `/sign-in`, `/sign-up`), the redirector (`/r/[code]`) and the scan landing
 * pages. Those are either private, or a redirect, or a destination we do not
 * want competing with the page that generated the code.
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

    /* The intent pages sit just under their type page: they are real
       commercial pages carrying the generator, but the type page is the one
       that should win the head term. */
    ...variants.map((v) => ({
      url: absolute(`/${v.slug}`),
      lastModified,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
  ];
}

import { BRAND, PARENT_URL, SITE_URL, absolute } from "./seo";
import type { QrType } from "./qr/types";
import type { Variant } from "./variants";

/** Wraps a set of nodes in the single @graph every page emits. */
export const graph = (nodes: object[]) => ({
  "@context": "https://schema.org",
  "@graph": nodes,
});

export const organizationSchema = () => ({
  "@type": "Organization",
  "@id": `${PARENT_URL}/#organization`,
  name: "Advorize",
  url: PARENT_URL,
  email: "sales@advorize.com",
});

export const websiteSchema = () => ({
  "@type": "WebSite",
  "@id": `${SITE_URL}/#website`,
  url: SITE_URL,
  name: BRAND,
  inLanguage: "en-IN",
  publisher: { "@id": `${PARENT_URL}/#organization` },
});

/**
 * The generator is real software that runs in the browser, so WebApplication
 * is the honest type — and the free/no-signup claim is one we can back up,
 * which is what makes the offer markup safe to publish.
 */
export const generatorSchema = (type: QrType) => ({
  "@type": "WebApplication",
  "@id": `${absolute(`/${type.slug}`)}#app`,
  name: `${type.h1} — ${BRAND}`,
  url: absolute(`/${type.slug}`),
  description: type.description,
  applicationCategory: "DesignApplication",
  operatingSystem: "Any — runs in a web browser",
  browserRequirements: "Requires JavaScript",
  isAccessibleForFree: true,
  offers: { "@type": "Offer", price: "0", priceCurrency: "INR" },
  featureList: type.steps,
  publisher: { "@id": `${PARENT_URL}/#organization` },
});

export const faqSchema = (path: string, faqs: { q: string; a: string }[]) => ({
  "@type": "FAQPage",
  "@id": `${absolute(path)}#faq`,
  mainEntity: faqs.map((f) => ({
    "@type": "Question",
    name: f.q,
    acceptedAnswer: { "@type": "Answer", text: f.a },
  })),
});

export const howToSchema = (type: QrType) => ({
  "@type": "HowTo",
  "@id": `${absolute(`/${type.slug}`)}#howto`,
  name: type.h1,
  totalTime: "PT1M",
  step: type.steps.map((s, i) => ({
    "@type": "HowToStep",
    position: i + 1,
    text: s,
  })),
});

export const pageSchema = ({
  path,
  name,
  description,
}: {
  path: string;
  name: string;
  description: string;
}) => ({
  "@type": "WebPage",
  "@id": `${absolute(path)}#webpage`,
  url: absolute(path),
  name,
  description,
  inLanguage: "en-IN",
  isPartOf: { "@id": `${SITE_URL}/#website` },
  about: { "@id": `${PARENT_URL}/#organization` },
});

export const breadcrumbSchema = (trail: { name: string; path: string }[]) => ({
  "@type": "BreadcrumbList",
  itemListElement: trail.map((t, i) => ({
    "@type": "ListItem",
    position: i + 1,
    name: t.name,
    item: absolute(t.path),
  })),
});

/**
 * The generator, as reached from one of its intent pages.
 *
 * A separate node rather than a reuse of `generatorSchema` for one reason:
 * the @id has to be the variant's own URL. Two pages emitting the same @id
 * tell Google they are the same thing, which is precisely the claim these
 * pages must not make about themselves.
 */
export const variantGeneratorSchema = (variant: Variant) => ({
  "@type": "WebApplication",
  "@id": `${absolute(`/${variant.slug}`)}#app`,
  name: `${variant.h1} — ${BRAND}`,
  url: absolute(`/${variant.slug}`),
  description: variant.description,
  applicationCategory: "DesignApplication",
  operatingSystem: "Any — runs in a web browser",
  browserRequirements: "Requires JavaScript",
  isAccessibleForFree: true,
  offers: { "@type": "Offer", price: "0", priceCurrency: "INR" },
  featureList: variant.type.steps,
  publisher: { "@id": `${PARENT_URL}/#organization` },
  isPartOf: { "@id": `${absolute(`/${variant.type.slug}`)}#app` },
});

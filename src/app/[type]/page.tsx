import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Studio from "@/components/Studio";
import Faq from "@/components/Faq";
import JsonLd from "@/components/JsonLd";
import Prose from "@/components/Prose";
import TransitionLink from "@/components/TransitionLink";
import { FadeUp, Reveal } from "@/components/Reveal";
import { qrTypes, typeBySlug, type QrType } from "@/lib/qr/types";
import {
  KIND_LABEL,
  variantBySlug,
  variants,
  variantsForType,
} from "@/lib/variants";
import { buildMetadata } from "@/lib/seo";
import {
  breadcrumbSchema,
  faqSchema,
  generatorSchema,
  graph,
  howToSchema,
  pageSchema,
  variantGeneratorSchema,
} from "@/lib/schema";

/**
 * One route, two kinds of page.
 *
 * A type page (`/wifi-qr-code-generator`) and its intent pages
 * (`/wifi-qr-code-generator-free`, `-without-login`, `-offline`,
 * `-alternatives`) are siblings at the top level rather than nested, because
 * the queries they answer are siblings too — nobody searches for a free
 * Wi-Fi QR code by first searching for a Wi-Fi QR code.
 *
 * Both carry the working generator. A landing page that only argues about a
 * tool without giving you the tool is a doorway page, and not worth
 * publishing.
 */
export function generateStaticParams() {
  return [
    ...qrTypes.map((t) => ({ type: t.slug })),
    ...variants.map((v) => ({ type: v.slug })),
  ];
}

export const dynamicParams = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ type: string }>;
}): Promise<Metadata> {
  const { type: slug } = await params;

  const type = typeBySlug(slug);
  if (type) {
    return buildMetadata({
      path: `/${type.slug}`,
      title: `${type.h1} — Free, With Logo, No Signup`,
      description: type.description,
      keywords: type.keywords,
    });
  }

  const variant = variantBySlug(slug);
  if (!variant) return {};

  return buildMetadata({
    path: `/${variant.slug}`,
    title: variant.title,
    description: variant.description,
    keywords: variant.keywords,
  });
}

export default async function Page({
  params,
}: {
  params: Promise<{ type: string }>;
}) {
  const { type: slug } = await params;
  const type = typeBySlug(slug);
  const variant = type ? null : variantBySlug(slug);

  if (!type && !variant) notFound();

  return type ? <TypePage type={type} /> : <VariantPage slug={slug} />;
}

/* ------------------------------------------------------------- shared bits */

/** The rail of intent pages under a type, shown on every page of that type. */
function IntentRail({
  typeSlug,
  currentSlug,
  heading,
}: {
  typeSlug: string;
  currentSlug: string;
  heading: string;
}) {
  const siblings = variantsForType(typeSlug).filter(
    (v) => v.slug !== currentSlug,
  );
  if (!siblings.length) return null;

  return (
    <section className="shell pb-8">
      <FadeUp>
        <div className="rounded-[28px] border border-line p-8 md:p-12">
          <p className="panel-label mb-6">{heading}</p>
          <div className="flex flex-wrap gap-3">
            {siblings.map((v) => (
              <TransitionLink
                key={v.slug}
                href={`/${v.slug}`}
                data-cursor="hover"
                className="rounded-full border border-line px-5 py-2.5 text-[15px] transition-colors hover:border-fg"
              >
                {KIND_LABEL[v.kind]}
              </TransitionLink>
            ))}
          </div>
        </div>
      </FadeUp>
    </section>
  );
}

/* ---------------------------------------------------------------- the type */

function TypePage({ type }: { type: QrType }) {
  const siblings = qrTypes.filter(
    (t) => t.group === type.group && t.id !== type.id,
  );

  return (
    <>
      <JsonLd
        data={graph([
          pageSchema({
            path: `/${type.slug}`,
            name: type.h1,
            description: type.description,
          }),
          generatorSchema(type),
          howToSchema(type),
          faqSchema(`/${type.slug}`, type.faqs),
          breadcrumbSchema([
            { name: "QR Generator", path: "/" },
            { name: type.name, path: `/${type.slug}` },
          ]),
        ])}
      />

      <section className="shell pt-36 pb-10 md:pt-44">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:items-end lg:gap-16">
          <div>
            <p className="mb-8 text-[11px] font-semibold tracking-[0.25em] text-accent uppercase">
              {type.group} · free · nothing uploaded
            </p>
            <h1 className="display text-[11vw] leading-[0.95] md:text-[6vw]">
              {type.h1.split(" ").map((word, i) => (
                <span key={`${word}-${i}`} className="inline-block pr-[0.22em]">
                  <Reveal immediate delay={0.05 + i * 0.06}>
                    {word}
                  </Reveal>
                </span>
              ))}
            </h1>
          </div>

          <FadeUp delay={0.4}>
            <p className="text-lg leading-relaxed text-muted md:text-xl">
              {type.intro}
            </p>
          </FadeUp>
        </div>
      </section>

      <section id="studio" className="shell scroll-mt-28 pb-24">
        <Studio initialType={type.id} />
      </section>

      {/* ------------------------------------------------------------ steps */}
      <section className="shell py-20 md:py-28">
        <div className="grid gap-12 border-t border-line pt-12 md:grid-cols-3">
          {type.steps.map((step, i) => (
            <FadeUp key={step} delay={i * 0.1}>
              <span className="text-sm tabular-nums text-muted">
                {String(i + 1).padStart(2, "0")}
              </span>
              <p className="mt-4 text-lg leading-relaxed">{step}</p>
            </FadeUp>
          ))}
        </div>
      </section>

      <Faq items={type.faqs} title="About this kind of code" />

      <IntentRail
        typeSlug={type.slug}
        currentSlug={type.slug}
        heading={`More about ${type.name.toLowerCase()} codes`}
      />

      {/* ---------------------------------------------------------- related */}
      {siblings.length > 0 && (
        <section className="shell pb-8">
          <FadeUp>
            <div className="rounded-[28px] border border-line p-8 md:p-12">
              <p className="panel-label mb-6">More in {type.group}</p>
              <div className="flex flex-wrap gap-3">
                {siblings.map((s) => (
                  <TransitionLink
                    key={s.slug}
                    href={`/${s.slug}`}
                    data-cursor="hover"
                    className="rounded-full border border-line px-5 py-2.5 text-[15px] transition-colors hover:border-fg"
                  >
                    {s.name}
                  </TransitionLink>
                ))}
                <TransitionLink
                  href="/#types"
                  data-cursor="hover"
                  className="rounded-full border border-line px-5 py-2.5 text-[15px] text-muted transition-colors hover:border-fg hover:text-fg"
                >
                  Every kind of code →
                </TransitionLink>
              </div>
            </div>
          </FadeUp>
        </section>
      )}
    </>
  );
}

/* ------------------------------------------------------------- the variant */

function VariantPage({ slug }: { slug: string }) {
  const variant = variantBySlug(slug)!;
  const { type } = variant;

  return (
    <>
      <JsonLd
        data={graph([
          pageSchema({
            path: `/${variant.slug}`,
            name: variant.h1,
            description: variant.description,
          }),
          variantGeneratorSchema(variant),
          faqSchema(`/${variant.slug}`, variant.faqs),
          breadcrumbSchema([
            { name: "QR Generator", path: "/" },
            { name: type.name, path: `/${type.slug}` },
            { name: KIND_LABEL[variant.kind], path: `/${variant.slug}` },
          ]),
        ])}
      />

      <section className="shell pt-36 pb-10 md:pt-44">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:items-end lg:gap-16">
          <div>
            <p className="mb-8 text-[11px] font-semibold tracking-[0.25em] text-accent uppercase">
              {KIND_LABEL[variant.kind]} ·{" "}
              <TransitionLink
                href={`/${type.slug}`}
                className="underline underline-offset-4 hover:text-fg"
              >
                {type.name}
              </TransitionLink>
            </p>
            <h1 className="display text-[11vw] leading-[0.95] md:text-[6vw]">
              {variant.h1.split(" ").map((word, i) => (
                <span key={`${word}-${i}`} className="inline-block pr-[0.22em]">
                  <Reveal immediate delay={0.05 + i * 0.05}>
                    {word}
                  </Reveal>
                </span>
              ))}
            </h1>
          </div>

          <FadeUp delay={0.4}>
            <p className="text-lg leading-relaxed text-muted md:text-xl">
              {variant.lead}
            </p>
          </FadeUp>
        </div>
      </section>

      {/* The tool itself, above the argument. Someone who arrived on
          "free wifi qr code" wants the generator, not an essay about it. */}
      <section id="studio" className="shell scroll-mt-28 pb-24">
        <Studio initialType={type.id} />
      </section>

      <section className="shell py-20 md:py-28">
        <div className="border-t border-line pt-16">
          <Prose sections={variant.sections} />
        </div>
      </section>

      <Faq items={variant.faqs} title="Questions people ask" />

      <IntentRail
        typeSlug={type.slug}
        currentSlug={variant.slug}
        heading={`More about ${type.name.toLowerCase()} codes`}
      />

      <section className="shell pb-8">
        <FadeUp>
          <div className="rounded-[28px] border border-line p-8 md:p-12">
            <p className="panel-label mb-6">The full generator</p>
            <TransitionLink
              href={`/${type.slug}`}
              data-cursor="hover"
              className="display text-[7vw] leading-none transition-colors hover:text-accent md:text-[2.4vw]"
            >
              {type.h1} →
            </TransitionLink>
            <p className="mt-5 max-w-[60ch] leading-relaxed text-muted">
              {type.intro}
            </p>
          </div>
        </FadeUp>
      </section>
    </>
  );
}

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Studio from "@/components/Studio";
import Faq from "@/components/Faq";
import JsonLd from "@/components/JsonLd";
import TransitionLink from "@/components/TransitionLink";
import { FadeUp, Reveal } from "@/components/Reveal";
import { qrTypes, typeBySlug } from "@/lib/qr/types";
import { buildMetadata } from "@/lib/seo";
import {
  breadcrumbSchema,
  faqSchema,
  generatorSchema,
  graph,
  howToSchema,
  pageSchema,
} from "@/lib/schema";

/**
 * A page per kind of code.
 *
 * Each one is the whole studio, opened on its own type — a landing page that
 * does not carry the tool is a doorway page, and not worth publishing. What
 * changes between them is the argument around it: the headline someone
 * searched for, the steps, and the questions that only come up for that type.
 */
export function generateStaticParams() {
  return qrTypes.map((t) => ({ type: t.slug }));
}

export const dynamicParams = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ type: string }>;
}): Promise<Metadata> {
  const { type: slug } = await params;
  const type = typeBySlug(slug);
  if (!type) return {};
  return buildMetadata({
    path: `/${type.slug}`,
    title: `${type.h1} — Free, With Logo, No Signup`,
    description: type.description,
    keywords: type.keywords,
  });
}

export default async function TypePage({
  params,
}: {
  params: Promise<{ type: string }>;
}) {
  const { type: slug } = await params;
  const type = typeBySlug(slug);
  if (!type) notFound();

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

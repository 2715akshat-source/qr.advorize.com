import { groups, qrTypes } from "@/lib/qr/types";
import { FadeUp, Reveal } from "./Reveal";
import TransitionLink from "./TransitionLink";

/**
 * The directory of code types.
 *
 * Every type has its own page, and every page carries the same studio — the
 * grid is what makes those pages findable, both to a person scrolling and to
 * a crawler working out what this site covers.
 */
export default function TypeGrid() {
  return (
    <section id="types" className="shell py-20 md:py-28">
      <h2 className="display mb-14 text-[9vw] md:text-[5vw]">
        <Reveal>Every kind of code</Reveal>
      </h2>

      <div className="grid gap-x-10 gap-y-14 md:grid-cols-2 lg:grid-cols-3">
        {groups.map((group, g) => (
          <FadeUp key={group} delay={g * 0.06}>
            <p className="panel-label mb-4">{group}</p>
            <ul className="border-line border-t">
              {qrTypes
                .filter((t) => t.group === group)
                .map((t) => (
                  <li key={t.slug} className="border-line border-b">
                    <TransitionLink
                      href={`/${t.slug}`}
                      data-cursor="hover"
                      className="group block py-4"
                    >
                      <span className="flex items-baseline justify-between gap-4">
                        <span className="display text-lg">{t.name}</span>
                        <span className="text-muted transition-transform group-hover:translate-x-1">
                          →
                        </span>
                      </span>
                      <span className="mt-1 block text-sm leading-snug text-muted">
                        {t.tagline}
                      </span>
                    </TransitionLink>
                  </li>
                ))}
            </ul>
          </FadeUp>
        ))}
      </div>
    </section>
  );
}

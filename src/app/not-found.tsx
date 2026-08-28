import TransitionLink from "@/components/TransitionLink";
import { qrTypes } from "@/lib/qr/types";

export default function NotFound() {
  return (
    <section className="shell flex min-h-[70vh] flex-col justify-center pt-36 pb-24">
      <p className="mb-6 text-[11px] font-semibold tracking-[0.25em] text-accent uppercase">
        404
      </p>
      <h1 className="display text-[13vw] leading-[0.95] md:text-[7vw]">
        Nothing here
      </h1>
      <p className="mt-8 max-w-[52ch] text-lg leading-relaxed text-muted">
        That page does not exist. The generator does, though — pick the kind of
        code you need.
      </p>
      <div className="mt-10 flex flex-wrap gap-3">
        {qrTypes.slice(0, 6).map((t) => (
          <TransitionLink
            key={t.slug}
            href={`/${t.slug}`}
            data-cursor="hover"
            className="rounded-full border border-line px-5 py-2.5 text-[15px] transition-colors hover:border-fg"
          >
            {t.name}
          </TransitionLink>
        ))}
      </div>
    </section>
  );
}

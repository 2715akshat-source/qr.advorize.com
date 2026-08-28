import type { Metadata } from "next";
import TransitionLink from "@/components/TransitionLink";

export const metadata: Metadata = {
  title: "This code no longer works",
  robots: { index: false, follow: false },
};

/**
 * Where a scan lands when the code behind it has been deleted.
 *
 * Someone is standing in front of a poster with their phone up — a bare 404
 * tells them nothing, so this says what happened and gives them somewhere
 * to go.
 */
export default function ScanNotFound() {
  return (
    <section className="shell flex min-h-[70vh] flex-col justify-center pt-36 pb-24">
      <p className="mb-6 text-[11px] font-semibold tracking-[0.25em] text-accent uppercase">
        Dead code
      </p>
      <h1 className="display text-[11vw] leading-[0.95] md:text-[6vw]">
        This code no longer works
      </h1>
      <p className="mt-8 max-w-[54ch] text-lg leading-relaxed text-muted">
        It was a trackable code, and whoever owned it has since deleted it.
        Nothing is wrong with your phone or with the print — there is simply
        no destination on the other end any more.
      </p>
      <TransitionLink
        href="/"
        data-cursor="hover"
        className="mt-10 inline-flex h-12 w-fit items-center rounded-full bg-fg px-7 text-sm font-medium text-bg transition-colors hover:bg-accent"
      >
        Make your own QR code
      </TransitionLink>
    </section>
  );
}

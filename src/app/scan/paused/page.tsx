import type { Metadata } from "next";
import TransitionLink from "@/components/TransitionLink";

export const metadata: Metadata = {
  title: "This code is paused",
  robots: { index: false, follow: false },
};

export default function ScanPaused() {
  return (
    <section className="shell flex min-h-[70vh] flex-col justify-center pt-36 pb-24">
      <p className="mb-6 text-[11px] font-semibold tracking-[0.25em] text-accent uppercase">
        Paused
      </p>
      <h1 className="display text-[11vw] leading-[0.95] md:text-[6vw]">
        This code is paused
      </h1>
      <p className="mt-8 max-w-[54ch] text-lg leading-relaxed text-muted">
        Whoever owns it has switched it off for now. It will start working
        again the moment they turn it back on — the printed code itself is
        fine.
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

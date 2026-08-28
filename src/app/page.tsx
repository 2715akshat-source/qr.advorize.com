import type { Metadata } from "next";
import Studio from "@/components/Studio";
import TypeGrid from "@/components/TypeGrid";
import Faq from "@/components/Faq";
import JsonLd from "@/components/JsonLd";
import { FadeUp, Reveal } from "@/components/Reveal";
import { qrTypes } from "@/lib/qr/types";
import { BRAND, PARENT_URL, absolute, buildMetadata } from "@/lib/seo";
import { faqSchema, graph } from "@/lib/schema";

export const metadata: Metadata = buildMetadata({
  path: "/",
  title: "Free QR Code Generator With Logo — No Signup, No Watermark",
  description:
    "Design QR codes in your browser: custom colours, gradients, rounded shapes and your logo in the middle. Links, Wi-Fi, vCard, UPI, WhatsApp and more. Free forever, no account, no watermark.",
  keywords: [
    "qr code generator",
    "free qr code generator no signup",
    "qr code with logo",
    "custom qr code generator",
    "qr code generator no watermark",
  ],
});

const PROMISES = [
  {
    n: "01",
    title: "Nothing is uploaded",
    body: "The code is built in JavaScript inside this tab. Your link, your Wi-Fi password and the logo you drop in are read in memory and never sent anywhere — there is no endpoint to send them to.",
  },
  {
    n: "02",
    title: "No account, no watermark",
    body: "No sign-up wall, no daily cap, and nothing stamped in the corner. Download the SVG and it is yours, at any size, for anything — including work you get paid for.",
  },
  {
    n: "03",
    title: "It does not expire",
    body: "A static code carries its payload in the pattern itself. There is no redirect in the middle that we could switch off, so a code you print today still scans in ten years.",
  },
];

const FAQS = [
  {
    q: "Is this really free, with no watermark?",
    a: "Yes. Every kind of code, every design option and every export size, with nothing stamped on the result and no account to make. We are a marketing and web development studio — the tools are how people meet us, not how we bill.",
  },
  {
    q: "Can I use these QR codes commercially?",
    a: "Yes. QR is an open standard, the codes are yours, and there is no licence attached to the ones you make here — put them on packaging, menus, invoices or a client's campaign.",
  },
  {
    q: "Will my code stop working if this site goes away?",
    a: "No. Everything on this page makes a static code: the link, the text or the password is encoded in the pattern, and the scanner reads it straight off the print. Nothing routes through us. Codes that can be re-pointed later are a different thing — see the note on dynamic codes below.",
  },
  {
    q: "Why does adding a logo sometimes break the code?",
    a: "A logo covers modules the scanner needs. Error correction can rebuild some of them — 15% at level M, 30% at level H — but past that the code fails. The studio raises the level automatically when you add a logo and warns you when the logo is too big for the level you have chosen.",
  },
  {
    q: "What size should I print a QR code?",
    a: "About a tenth of the distance it will be scanned from: 3–4 cm for something held in the hand, a metre for a hoarding read from ten. Export the SVG for anything printed — it is resolution-independent, so it stays crisp at any size.",
  },
  {
    q: "Which file format should I download?",
    a: "SVG for print and for anything a designer will touch. PNG for screens, documents and slides. JPG only when something refuses to accept anything else — it is lossy, and compression artefacts around the modules are exactly what a scanner struggles with.",
  },
  {
    q: "Do you track the codes I make?",
    a: "No. What you type never leaves the browser, so there is nothing here to track. Scan analytics need a code that routes through a server, which is the dynamic half of the product and is opt-in by design.",
  },
];

export default function Home() {
  return (
    <>
      <JsonLd
        data={graph([
          {
            "@type": "ItemList",
            "@id": `${absolute("/")}#types`,
            name: `${BRAND} — every kind of code`,
            numberOfItems: qrTypes.length,
            itemListElement: qrTypes.map((t, i) => ({
              "@type": "ListItem",
              position: i + 1,
              name: t.name,
              url: absolute(`/${t.slug}`),
            })),
          },
          faqSchema("/", FAQS),
        ])}
      />

      {/*
       * A tool site's job is to get you working, so this is a masthead rather
       * than a full-screen hero: headline, claim and the studio itself all
       * within a scroll of each other.
       */}
      <section className="shell pt-36 pb-10 md:pt-44">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:items-end lg:gap-16">
          <div>
            <p className="mb-8 text-[11px] font-semibold tracking-[0.25em] text-accent uppercase">
              {qrTypes.length} kinds of code · free · nothing uploaded
            </p>
            <h1 className="display text-[13vw] leading-[0.95] md:text-[7vw]">
              {"QR codes worth printing".split(" ").map((word, i) => (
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
              Colours, gradients, rounded shapes and your logo in the middle —
              designed in your browser and downloaded as a print-ready SVG. No
              account, no watermark, and nothing you type is ever uploaded.
            </p>
          </FadeUp>
        </div>
      </section>

      <section id="studio" className="shell scroll-mt-28 pb-24">
        <Studio />
      </section>

      {/* --------------------------------------------------------- promises */}
      <section className="shell py-20 md:py-28">
        <div className="grid gap-12 border-t border-line pt-12 md:grid-cols-3">
          {PROMISES.map((p, i) => (
            <FadeUp key={p.n} delay={i * 0.1}>
              <span className="text-sm tabular-nums text-muted">{p.n}</span>
              <h2 className="display mt-4 text-2xl md:text-3xl">{p.title}</h2>
              <p className="mt-4 leading-relaxed text-muted">{p.body}</p>
            </FadeUp>
          ))}
        </div>
      </section>

      <TypeGrid />

      {/* ------------------------------------------------ static vs dynamic */}
      <section className="shell py-8">
        <FadeUp>
          <div className="glass glass-panel rounded-[28px] border border-line p-8 md:p-16">
            <h2 className="display max-w-[20ch] text-[7vw] leading-[1] md:text-[3.4vw]">
              Static or dynamic?
            </h2>
            <div className="mt-8 grid gap-10 md:grid-cols-2">
              <div>
                <h3 className="display text-xl">Static — everything here</h3>
                <p className="mt-3 leading-relaxed text-muted">
                  The payload lives in the pattern. It works offline, it cannot
                  expire, and no server sits in the middle. The trade is that
                  the destination is fixed: change the link and you reprint the
                  code.
                </p>
              </div>
              <div>
                <h3 className="display text-xl">Dynamic — needs an account</h3>
                <p className="mt-3 leading-relaxed text-muted">
                  A dynamic code encodes a short link we resolve, so you can
                  re-point it after it is printed and count the scans. That
                  needs somewhere to keep the destination, which is why it is
                  the one part of this tool that asks you to sign in. It is not
                  live yet.
                </p>
              </div>
            </div>
          </div>
        </FadeUp>
      </section>

      <Faq items={FAQS} title="Questions people ask" />

      {/* -------------------------------------------------------------- who */}
      <section className="shell pb-8">
        <FadeUp>
          <div className="rounded-[28px] border border-line p-8 md:p-16">
            <h2 className="display max-w-[18ch] text-[7vw] leading-[1] md:text-[3.4vw]">
              Built by Advorize
            </h2>
            <p className="mt-6 max-w-[62ch] text-lg leading-relaxed text-muted">
              We are a performance marketing and web development studio working
              out of India with clients across the US, Canada and the UAE. This
              generator is the same engineering we put into client work — fast,
              private, and built to be used rather than signed up for. If you
              want something like it for your own product, that is our day job.
            </p>
            <a
              href={`${PARENT_URL}/contact`}
              data-cursor="hover"
              className="mt-10 inline-flex h-12 items-center rounded-full bg-fg px-7 text-sm font-medium text-bg transition-colors hover:bg-accent"
            >
              Talk to us
            </a>
          </div>
        </FadeUp>
      </section>
    </>
  );
}

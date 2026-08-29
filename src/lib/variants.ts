import { qrTypes, type QrType } from "./qr/types";

/**
 * Intent pages.
 *
 * Nobody searches for "wifi qr code generator" alone. They search for it
 * free, they search for it without a signup, they search for one that will
 * not expire on them, and they search for an alternative to the site that
 * made them register. Those are four different questions with the same
 * answer, and a page that repeats the type page's copy with a keyword
 * swapped is the sort of thing search engines are right to ignore.
 *
 * So each kind here carries its own written argument, and each page also
 * carries facts specific to the type it is about — what actually goes into
 * the pattern, whether a scan needs a connection, what private data the
 * payload contains — plus the working generator itself.
 *
 * Four kinds, not ten. "Online" is what the type page already targets, and
 * "no watermark" is part of the free argument rather than a page of its own.
 *
 * The QR category has one argument the PDF tools do not, and it is the
 * strongest one on the site: a great many "free QR generators" quietly hand
 * you a *dynamic* code that redirects through their domain, and it stops
 * working when the trial ends — after you have printed it on five thousand
 * menus. Every code this site makes is static, so the payload is in the
 * pattern and there is nothing to switch off. That claim is architectural,
 * it is verifiable in ten seconds, and no competitor running a redirect
 * service can copy it.
 */

export type VariantKind = "free" | "no-login" | "offline" | "alternatives";

export type Variant = {
  slug: string;
  kind: VariantKind;
  type: QrType;
  title: string;
  description: string;
  h1: string;
  lead: string;
  sections: { h: string; body: (string | string[])[] }[];
  faqs: { q: string; a: string }[];
  keywords: string[];
};

/* ------------------------------------------------------------------ facts */

/**
 * Types whose codes still work with the phone in flight mode.
 *
 * A vCard, a Wi-Fi join, a calendar event and a plain note are all decoded
 * entirely on the handset. A URL or a WhatsApp link has to fetch something.
 * That distinction is the whole of the offline argument, and getting it
 * wrong on a type page would be a lie the reader can catch immediately.
 */
const SCANS_OFFLINE = new Set([
  "text",
  "wifi",
  "vcard",
  "geo",
  "event",
  "sms",
  "phone",
]);

/** What the payload exposes to anyone who can photograph the code. */
const SENSITIVE: Record<string, string> = {
  wifi: "your network password, in plain text inside the pattern",
  vcard: "a direct phone number and email address",
  upi: "the UPI ID money is sent to",
  crypto: "the wallet address funds are sent to",
};

type Traits = {
  /** what literally goes into the pattern */
  encodes: string;
  /** does a scan need a connection to do anything useful */
  offline: boolean;
  /** what a photograph of the code gives away, if anything */
  sensitive: string | null;
};

export function traits(type: QrType): Traits {
  const encodes: Record<string, string> = {
    url: "the full web address, character for character",
    text: "the text itself — there is no link and nothing to fetch",
    wifi: "a WIFI: string holding the network name, security type and password",
    vcard: "a complete vCard 3.0 record, the same format a phone exports",
    email: "a mailto: link with the subject and body attached as parameters",
    sms: "an SMSTO: string with the number and the message",
    phone: "a tel: link — nothing more than the number",
    whatsapp: "a wa.me link with your number and any pre-written message",
    geo: "a geo: URI holding latitude and longitude",
    event: "a whole iCalendar VEVENT, with the times converted to UTC",
    upi: "a upi://pay intent with your ID, name, amount and currency",
    crypto: "the coin's URI scheme followed by your wallet address",
  };

  return {
    encodes: encodes[type.id] ?? "the payload you enter",
    offline: SCANS_OFFLINE.has(type.id),
    sensitive: SENSITIVE[type.id] ?? null,
  };
}

/**
 * The phrase a buyer actually searches, per type.
 *
 * Written rather than derived from `type.name`. Lowercasing the display name
 * produces "wi-fi qr code", "a upi qr code" and — for the URL type, whose
 * name is "Website / URL" — "a website / url qr code generator", which is
 * not a phrase any human has typed. Acronyms and proper nouns do not survive
 * `toLowerCase()`, so the phrase is stored instead of computed.
 *
 * `article` is stored for the same reason: "a UPI" and "an SMS" cannot be
 * decided by looking at the first letter.
 */
const TERMS: Record<string, { term: string; article: string }> = {
  url: { term: "URL QR code", article: "a" },
  text: { term: "text QR code", article: "a" },
  wifi: { term: "Wi-Fi QR code", article: "a" },
  vcard: { term: "vCard QR code", article: "a" },
  email: { term: "email QR code", article: "an" },
  sms: { term: "SMS QR code", article: "an" },
  phone: { term: "phone number QR code", article: "a" },
  whatsapp: { term: "WhatsApp QR code", article: "a" },
  geo: { term: "location QR code", article: "a" },
  event: { term: "event QR code", article: "an" },
  upi: { term: "UPI QR code", article: "a" },
  crypto: { term: "crypto QR code", article: "a" },
};

const term = (type: QrType) => TERMS[type.id]?.term ?? `${type.name} QR code`;

/** "a Wi-Fi QR code" / "an SMS QR code" — the article is stored, not guessed. */
const aTerm = (type: QrType) =>
  `${TERMS[type.id]?.article ?? "a"} ${term(type)}`;

/** Title-case form of the term, for <title> tags: "URL QR Code". */
const titleTerm = (type: QrType) => term(type).replace("QR code", "QR Code");

/** Capitalise the first letter of a sentence that begins with a stored term. */
const sentence = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/**
 * Trim to a length without cutting a word in half. Meta descriptions get
 * truncated by the SERP anyway; doing it here chooses where.
 */
function clamp(text: string, max: number) {
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  const at = cut.lastIndexOf(" ");
  return `${cut.slice(0, at > 40 ? at : cut.length).replace(/[,;:—-]$/, "")}…`;
}

/* ------------------------------------------------------------ the angles */

const permanenceLine = (type: QrType) =>
  `Every ${term(type)} this page makes is static: ${
    traits(type).encodes
  } is baked into the pattern itself. There is no short link in the middle, no account behind it and no server of ours involved once the file is downloaded — which is why it cannot be switched off.`;

function freeVariant(type: QrType): Variant {
  const t = traits(type);

  return {
    slug: `${type.slug}-free`,
    kind: "free",
    type,
    title: `Free ${titleTerm(type)} Generator — No Watermark, No Expiry`,
    description: clamp(
      sentence(
        `${aTerm(type)} that is genuinely free: no watermark, no scan limit, and no trial that kills the code after you have printed it.`,
      ),
      158,
    ),
    h1: `${type.h1}, free — and free of the usual catch`,
    lead: `Most "free" QR generators are free until you print the code. Then the scan limit arrives, or the trial ends, and the pattern on five thousand menus stops working. This one has nothing to expire.`,
    sections: [
      {
        h: "The trap in the word free",
        body: [
          "There are two kinds of QR code and the difference decides everything. A static code holds the payload in the pattern. A dynamic code holds a short link that redirects through somebody's server — which is useful, because the destination can be edited later, and dangerous, because the redirect is a service that can stop.",
          "A great many free generators hand you a dynamic code without making that clear. It scans perfectly in the shop. Then the free tier caps at 500 scans, or the 14-day trial ends, and every printed copy resolves to an upgrade page. The code was never yours.",
          [
            "No account, no email, nothing to verify.",
            "No scan limit — the pattern does not phone home, so there is nothing to count.",
            "No watermark and no logo of ours forced into the middle.",
            "No expiry, because there is no service in the middle to expire.",
            "Every design option is the full one — colours, shapes, your own logo, SVG export.",
          ],
        ],
      },
      {
        h: `What actually goes into a ${term(type)}`,
        body: [
          `${t.encodes.charAt(0).toUpperCase()}${t.encodes.slice(1)}.`,
          permanenceLine(type),
          t.offline
            ? `Because the payload is self-contained, a scan works with the phone in flight mode. Nothing is fetched, so nothing can fail.`
            : `A scan opens the destination, so the phone needs a connection at that moment — but only to reach the destination. The code itself is resolved entirely on the handset.`,
        ],
      },
      {
        h: "So what is the catch",
        body: [
          "We are a marketing and web development studio, not a SaaS company. These tools are the clearest demonstration of how we build, and some of the people who use them later need a website or a campaign. That is the entire business model, and it does not require anything from you.",
        ],
      },
    ],
    faqs: [
      {
        q: `Is this ${term(type)} generator really free?`,
        a: "Yes. No account, no scan cap, no watermark and no paid tier. The code is generated by your own browser, so there is no per-code cost for us to recover.",
      },
      {
        q: "Will the code stop working after a trial?",
        a: "No. It is a static code — the payload is inside the pattern rather than behind a redirect we control. There is no service in the middle, so there is nothing that can be switched off later.",
      },
      type.faqs[0],
    ],
    keywords: [
      `free ${term(type).toLowerCase()} generator`,
      `${term(type)} no watermark`,
      `${term(type)} generator no expiry`,
      `unlimited ${term(type)} generator`,
    ],
  };
}

function noLoginVariant(type: QrType): Variant {
  const t = traits(type);

  return {
    slug: `${type.slug}-without-login`,
    kind: "no-login",
    type,
    title: `${titleTerm(type)} Generator Without Login or Sign-Up`,
    description: clamp(
      `Make ${aTerm(type)} with no account, no email and no verification step. The code is built in your browser, so there is nothing to sign up to.`,
      158,
    ),
    h1: `${type.h1}, with nothing to sign up to`,
    lead: `A sign-up wall in front of a five-second operation exists to collect an email address, not to make the tool work. There is no account here, and there is nowhere for one to be useful.`,
    sections: [
      {
        h: "Why so many QR sites ask you to register",
        body: [
          "An account is how a service tracks the codes it is redirecting for you, and that redirect is how it earns. Registration is also the point in itself: an email address attached to a small business that is printing signage is worth considerably more than the code.",
          "None of that machinery applies to a code whose payload sits in the pattern. There is nothing being redirected, no scans to attribute to an owner, and no per-code cost to recover — so there is nothing for an account to do.",
        ],
      },
      {
        h: "What no account actually changes",
        body: [
          [
            "No email, no password, no verification link, no marketing to unsubscribe from later.",
            "No session tying a code to a person — the two are never associated, because nothing is sent anywhere.",
            "Nothing to lose access to: no dashboard holding your codes hostage, no expiring links, no scans being counted against a quota.",
          ],
          `${type.h1} works the moment the page loads — on a shared machine, in a private window, on somebody else's laptop.`,
          t.sensitive
            ? `That matters more than usual for this type, because the payload contains ${t.sensitive}. With no account there is no record of it anywhere but the code in your hand.`
            : `The code you download is the whole artefact. There is no copy of it on our side.`,
        ],
      },
      {
        h: "The trade-off, honestly",
        body: [
          "Because there is no account, there is no history and no editing. A code you made yesterday is not waiting for you today, and once it is printed the destination cannot be changed — that is what static means.",
          "If you genuinely need to change where a code points after printing, you need a dynamic code, and a dynamic code needs somewhere to store the destination. That half of the product does have an account, and it is the only part that does.",
        ],
      },
    ],
    faqs: [
      {
        q: `Do I need an account to make a ${term(type)}?`,
        a: "No. There is no account system on the static generator at all — open the page and use it. Nothing is gated behind an email address.",
      },
      {
        q: "Are my codes saved anywhere?",
        a: "No, and deliberately so. Nothing is stored on a server or kept between visits, which is exactly why there is nothing to sign in to.",
      },
      type.faqs[type.faqs.length - 1],
    ],
    keywords: [
      `${term(type)} generator without login`,
      `${term(type)} generator no sign up`,
      `${term(type)} without registration`,
      `${term(type)} generator no account`,
    ],
  };
}

function offlineVariant(type: QrType): Variant {
  const t = traits(type);

  return {
    slug: `${type.slug}-offline`,
    kind: "offline",
    type,
    title: `${titleTerm(type)} Generator That Works Offline`,
    description: clamp(
      sentence(
        `${aTerm(type)} generator that sends nothing to a server — the pattern is computed in your browser. Turn your Wi-Fi off and it still works.`,
      ),
      158,
    ),
    h1: `Make ${aTerm(type)} without sending anything anywhere`,
    lead: `Most online QR generators are not really generators — they are forms. What you type goes to a server, the image comes back, and a privacy policy is the only thing standing between your data and whoever runs the machine.`,
    sections: [
      {
        h: "Server-side against browser-side",
        body: [
          "A server-side generator has to receive your payload to draw the pattern. That is not a criticism of any particular service — it is what the architecture requires. It means what you typed exists, however briefly, on hardware you do not control.",
          "A browser-based generator loads the encoder into the page and does the work with your own processor. What you type is read by the tab you already have open, turned into a matrix in memory, and handed back as a download. There is no endpoint it could be sent to.",
          t.sensitive
            ? `For this type that distinction is not academic. The payload contains ${t.sensitive} — precisely the sort of string that should not be pasted into somebody else's form.`
            : `Even for a plain payload the principle holds: there is no reason for a third party to receive it in order to draw a square.`,
        ],
      },
      {
        h: "The ten-second proof",
        body: [
          `Load this page, turn off your Wi-Fi, and make ${aTerm(type)} anyway. It works, because everything it needs is already in the tab.`,
          "No privacy policy can demonstrate that. It is the one claim in this whole category you can verify yourself without taking anybody's word for anything.",
        ],
      },
      {
        h: t.offline
          ? "And the code itself works offline too"
          : "What the scan needs",
        body: t.offline
          ? [
              `This is one of the types where the finished code is self-contained: ${t.encodes} sits in the pattern, so a phone decodes it with no connection at all.`,
              "That makes it dependable in exactly the places signage tends to go — a basement bar, a trade stand, a rural site office, a plane.",
            ]
          : [
              `The code encodes ${t.encodes}, so a phone reads it instantly offline but needs a connection to open the destination.`,
              "Nothing about that involves us. There is no redirect through our domain, which is why the code has no dependency on this site continuing to exist.",
            ],
      },
      {
        h: "Where this matters most",
        body: [
          [
            "Wi-Fi passwords, which should not be typed into a third-party form under any circumstances.",
            "Payment identifiers — a UPI ID or a wallet address, where a substituted character sends money to a stranger.",
            "Staff and client contact details, which are somebody else's data and not yours to upload.",
            "Anything made on a client's behalf, where sending it to a third party is a decision you are making for them.",
          ],
          "If your organisation has a policy about where data may be processed, this is the version of the tool that satisfies it.",
        ],
      },
    ],
    faqs: [
      {
        q: `Does this generator send my ${type.name.toLowerCase()} data to a server?`,
        a: "No. The encoder runs in JavaScript inside your browser tab — what you type is turned into a pattern in memory and handed back as a download. There is no upload endpoint.",
      },
      {
        q: "How can I verify that?",
        a: "Load the page, disconnect from the internet, and use it. It keeps working, which is only possible if nothing is being sent anywhere.",
      },
      {
        q: "Is anything about my code recorded?",
        a: "Nothing that describes it. Payloads, links and passwords never leave your browser; anonymous analytics record which pages are visited and nothing about what is typed into them.",
      },
    ],
    keywords: [
      `offline ${term(type)} generator`,
      `${term(type)} generator no upload`,
      `${term(type)} generator privacy`,
      `local ${term(type)} generator`,
    ],
  };
}

function alternativesVariant(type: QrType): Variant {
  const t = traits(type);

  return {
    slug: `${type.slug}-alternatives`,
    kind: "alternatives",
    type,
    title: `${titleTerm(type)} Generator Alternatives — How to Compare`,
    description: clamp(
      `Comparing ${term(type)} generators: static against dynamic, what the free tier is really for, and what to ask before printing a thousand copies.`,
      158,
    ),
    h1: `Choosing ${aTerm(type)} generator`,
    lead: `Every generator in this category draws the same black squares, so the image is not what separates them. What separates them is whether the code belongs to you afterwards.`,
    sections: [
      {
        h: "Static against dynamic — the only distinction that matters",
        body: [
          "A static code carries its payload in the pattern. Nothing sits between the scanner and the destination, the code works forever, and it cannot be edited after printing.",
          "A dynamic code carries a short link belonging to the generator. The destination can be changed later and scans can be counted, which is genuinely useful — and it means the code depends on that company's redirect continuing to run, and on you continuing to pay for it.",
          "Neither is better in the abstract. A menu that changes weekly wants a dynamic code. A Wi-Fi card, a business card or a payment sticker wants a static one, because permanence is the entire point.",
        ],
      },
      {
        h: "Six questions worth asking of any of them",
        body: [
          [
            "Is the code static or dynamic? If the site will not say plainly, assume dynamic — it is the answer with a business model attached.",
            "Does it expire, or cap scans? A limit means it is a redirect, whatever the pricing page calls it.",
            "Does the free tier watermark the image or force a logo into the middle?",
            "Can I export SVG? Without it, anything printed larger than a postcard will show pixel edges.",
            "Where is my payload processed — my browser, or their server?",
            "If this company shuts down next year, does my printed code still work?",
          ],
          "That last one catches more people than the rest combined, and it is only ever a problem in one direction. A static code outlives the site that made it. A dynamic code does not.",
        ],
      },
      {
        h: `Where this ${term(type)} generator sits`,
        body: [
          `Static, browser-based and free. ${t.encodes.charAt(0).toUpperCase()}${t.encodes.slice(1)}, with no redirect in the middle, no account, no scan cap and no watermark. SVG and PNG both export at full resolution.`,
          t.offline
            ? "The finished code is decoded entirely on the phone, so it scans with no connection."
            : "The finished code resolves on the phone and then opens its destination, which is the only step that needs a connection.",
          "What it deliberately does not do is let you change the destination after printing. That requires storing the destination somewhere, which requires an account — the dynamic side of this product, kept separate so the free half can honestly promise permanence.",
        ],
      },
      {
        h: "When to use something else",
        body: [
          [
            "A campaign where the destination genuinely changes — a seasonal menu, a rotating offer, a link you expect to move.",
            "Scan analytics: how many, where and when. A static code cannot report that, because nothing is watching it.",
            "Bulk generation of thousands of unique codes with per-code tracking, which is a data pipeline rather than a form.",
            "Printed packaging with a decade of shelf life, where you may want to retarget the code years later.",
          ],
          "For everything else — a card, a poster, a window, a till, a badge, a Wi-Fi note by the door — a static code is the version that still works in five years.",
        ],
      },
    ],
    faqs: [
      {
        q: `What is the best free ${term(type)} generator?`,
        a: "They mostly draw the same image, so pick on the terms rather than the output: whether the code is static, whether it expires, whether the export is watermarked, and where your payload is processed. Those differ far more than the quality does.",
      },
      {
        q: "Do QR codes expire?",
        a: "A static one cannot — the payload is in the pattern and there is no service behind it. A dynamic one expires whenever the company redirecting it decides it does, which is what most free tiers in this category are quietly counting on.",
      },
      {
        q: "Can I edit a QR code after printing it?",
        a: "Only a dynamic one. If that is a requirement, plan for it before printing rather than after — a static code cannot be converted into a dynamic one once it is on a wall.",
      },
    ],
    keywords: [
      `${term(type)} generator alternative`,
      `best free ${term(type)} generator`,
      `static vs dynamic ${term(type)}`,
      `${term(type)} generator comparison`,
    ],
  };
}

const BUILDERS = [
  freeVariant,
  noLoginVariant,
  offlineVariant,
  alternativesVariant,
];

export const variants: Variant[] = qrTypes.flatMap((type) =>
  BUILDERS.map((build) => build(type)),
);

export const variantBySlug = (slug: string) =>
  variants.find((v) => v.slug === slug);

export const variantsForType = (typeSlug: string) =>
  variants.filter((v) => v.type.slug === typeSlug);

/** Every variant of one kind, for the cross-type rails. */
export const variantsOfKind = (kind: VariantKind) =>
  variants.filter((v) => v.kind === kind);

export const KIND_LABEL: Record<VariantKind, string> = {
  free: "Free",
  "no-login": "No signup",
  offline: "Offline",
  alternatives: "Compare",
};

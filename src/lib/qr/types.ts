/**
 * Every kind of QR code the studio can make, described as data.
 *
 * A type owns three things: the fields its form asks for, the function that
 * turns those answers into the string that gets encoded, and the copy its own
 * landing page is built from. Adding a type is adding an entry here — the
 * form, the preview, the route, the sitemap and the schema all follow.
 *
 * Everything on this list is a *static* code: the payload is baked into the
 * pattern, so it works forever, offline, and without an account. Codes whose
 * destination can be changed later are dynamic, and those need somewhere to
 * store the destination — that is the signed-in half of the product.
 */

export type FieldKind =
  | "text"
  | "textarea"
  | "url"
  | "email"
  | "tel"
  | "number"
  | "date"
  | "datetime-local"
  | "select"
  | "checkbox";

export type Field = {
  key: string;
  label: string;
  kind: FieldKind;
  placeholder?: string;
  help?: string;
  required?: boolean;
  options?: { value: string; label: string }[];
  /** Half-width on desktop, so two short fields share a row. */
  half?: boolean;
};

export type Values = Record<string, string | boolean>;

export type QrType = {
  id: string;
  /** URL slug of the type's own page: /<slug>. */
  slug: string;
  name: string;
  /** Grouping used by the picker, the nav and the footer directory. */
  group: Group;
  /** One line under the name in the picker. */
  tagline: string;
  h1: string;
  intro: string;
  description: string;
  keywords: string[];
  fields: Field[];
  defaults: Values;
  /** Turns the answers into the string that gets encoded. */
  build: (v: Values) => string;
  /** Three or four lines for the "how it works" strip on the type page. */
  steps: string[];
  faqs: { q: string; a: string }[];
};

export const groups = [
  "Links & text",
  "Contact",
  "Messaging",
  "Places & events",
  "Payments",
] as const;

export type Group = (typeof groups)[number];

/* ------------------------------------------------------------------ *
 * Escaping helpers
 * ------------------------------------------------------------------ */

const s = (v: Values, k: string) => String(v[k] ?? "").trim();
const on = (v: Values, k: string) => v[k] === true || v[k] === "true";

/** Digits (and a leading +) only — what tel:, wa.me and SMSTO expect. */
const phone = (raw: string) => {
  const digits = raw.replace(/[^\d+]/g, "");
  return digits.startsWith("+") ? `+${digits.slice(1).replace(/\+/g, "")}` : digits;
};

/** wa.me refuses a leading + and any separator. */
const waNumber = (raw: string) => raw.replace(/\D/g, "");

/** MECARD/WIFI reserve \ ; , : and " — each is escaped with a backslash. */
const esc = (value: string) => value.replace(/([\;,:"])/g, "\\$1");

/** vCard reserves \ ; , and the newline. */
const vesc = (value: string) =>
  value.replace(/\\/g, "\\\\").replace(/([;,])/g, "\\$1").replace(/\n/g, "\\n");

/** A URL people typed without a scheme still has to scan as a link. */
export const withScheme = (raw: string) => {
  const value = raw.trim();
  if (!value) return "";
  return /^[a-z][a-z0-9+.-]*:/i.test(value) ? value : `https://${value}`;
};

/** iCalendar wants UTC basic format: 20260828T093000Z. */
const ical = (local: string, allDay: boolean) => {
  if (!local) return "";
  if (allDay) return local.slice(0, 10).replace(/-/g, "");
  const d = new Date(local);
  if (Number.isNaN(d.getTime())) return "";
  return `${d.toISOString().replace(/[-:]/g, "").slice(0, 15)}Z`;
};

/** Lines are joined with CRLF; readers are far less forgiving about \n. */
const lines = (parts: (string | false | undefined)[]) =>
  parts.filter(Boolean).join("\r\n");

/* ------------------------------------------------------------------ *
 * The types
 * ------------------------------------------------------------------ */

export const qrTypes: QrType[] = [
  {
    id: "url",
    slug: "url-qr-code-generator",
    name: "Website / URL",
    group: "Links & text",
    tagline: "Open a page, a form, a menu, anything with a link.",
    h1: "URL QR code generator",
    intro:
      "Paste a link, style the code, download it at print resolution. No account, no watermark, and nothing about the link leaves your browser.",
    description:
      "Free URL QR code generator. Turn any link into a designed, print-ready QR code — custom colours, rounded shapes and your logo in the middle. No signup, no watermark.",
    keywords: [
      "url qr code generator",
      "link to qr code",
      "website qr code",
      "free qr code generator no signup",
    ],
    fields: [
      {
        key: "url",
        label: "Link",
        kind: "url",
        placeholder: "advorize.com/contact",
        required: true,
        help: "We add https:// if you leave it off.",
      },
    ],
    defaults: { url: "https://www.advorize.com" },
    build: (v) => withScheme(s(v, "url")),
    steps: [
      "Paste the link you want the code to open.",
      "Style it — colours, shapes, a logo in the middle.",
      "Download SVG for print, PNG for everything else.",
    ],
    faqs: [
      {
        q: "Does the QR code expire?",
        a: "No. The link is encoded into the pattern itself, so the code keeps working as long as the page it points to exists. There is no account behind it and nothing for us to switch off.",
      },
      {
        q: "Can I change the link later without reprinting?",
        a: "Not on a static code — the URL is part of the pattern. That is what a dynamic QR code is for: it encodes a short link we control, so the destination can be edited afterwards. Dynamic codes need an account, because the destination has to be stored somewhere.",
      },
    ],
  },

  {
    id: "text",
    slug: "text-qr-code-generator",
    name: "Plain text",
    group: "Links & text",
    tagline: "A note, a serial number, a code — no internet needed.",
    h1: "Text QR code generator",
    intro:
      "Encode any text straight into the pattern. Scanning it shows the text — no connection required, because nothing is being fetched.",
    description:
      "Free plain-text QR code generator. Encode a note, a serial number or an asset tag into a designed QR code that works offline. No signup, no watermark.",
    keywords: ["text qr code generator", "qr code for text", "offline qr code"],
    fields: [
      {
        key: "text",
        label: "Text",
        kind: "textarea",
        placeholder: "Anything you want the scanner to show",
        required: true,
        help: "Shorter text makes a simpler, easier-to-scan pattern.",
      },
    ],
    defaults: { text: "" },
    build: (v) => s(v, "text"),
    steps: [
      "Type or paste the text.",
      "Style the code and add a logo if you want one.",
      "Download and print it.",
    ],
    faqs: [
      {
        q: "How much text fits in one QR code?",
        a: "Around 1,800 characters at the error-correction level we use by default, and up to about 4,200 at the lowest. Long text makes a dense pattern that needs a bigger print and a steadier hand, so keep it short where you can.",
      },
    ],
  },

  {
    id: "wifi",
    slug: "wifi-qr-code-generator",
    name: "Wi-Fi",
    group: "Links & text",
    tagline: "Guests join the network without typing the password.",
    h1: "Wi-Fi QR code generator",
    intro:
      "Put your network name and password into a code. Guests point a camera at it and join — no dictating a twenty-character password across a room.",
    description:
      "Free Wi-Fi QR code generator. Print a code that connects guests to your network automatically on iPhone and Android. Your password never leaves your browser.",
    keywords: [
      "wifi qr code generator",
      "wifi password qr code",
      "guest wifi qr code",
    ],
    fields: [
      {
        key: "ssid",
        label: "Network name (SSID)",
        kind: "text",
        placeholder: "Cafe-Guest",
        required: true,
      },
      {
        key: "encryption",
        label: "Security",
        kind: "select",
        half: true,
        options: [
          { value: "WPA", label: "WPA / WPA2 / WPA3" },
          { value: "WEP", label: "WEP" },
          { value: "nopass", label: "Open — no password" },
        ],
      },
      { key: "password", label: "Password", kind: "text", half: true },
      {
        key: "hidden",
        label: "This network is hidden",
        kind: "checkbox",
        help: "Only tick this if the SSID is not broadcast.",
      },
    ],
    defaults: { ssid: "", encryption: "WPA", password: "", hidden: false },
    build: (v) => {
      const enc = s(v, "encryption") || "WPA";
      const open = enc === "nopass";
      return `WIFI:T:${open ? "nopass" : enc};S:${esc(s(v, "ssid"))};${
        open ? "" : `P:${esc(s(v, "password"))};`
      }${on(v, "hidden") ? "H:true;" : ""};`;
    },
    steps: [
      "Enter the network name exactly as it appears — it is case sensitive.",
      "Pick the security type and enter the password.",
      "Print the code and leave it where guests will see it.",
    ],
    faqs: [
      {
        q: "Is it safe to print my Wi-Fi password as a QR code?",
        a: "Anyone who can see the code can join the network, the same as anyone who can read a password written on a card. Use it on a guest network rather than the one your till and office machines sit on.",
      },
      {
        q: "Does my password get sent anywhere?",
        a: "No. The code is generated in your browser — the password is never transmitted, stored or logged by us.",
      },
    ],
  },

  {
    id: "vcard",
    slug: "vcard-qr-code-generator",
    name: "Contact card (vCard)",
    group: "Contact",
    tagline: "One scan and you are in their phonebook.",
    h1: "vCard QR code generator",
    intro:
      "A full contact card in a single code. Scanning it opens the phone's Add Contact screen with every field already filled in.",
    description:
      "Free vCard QR code generator for business cards. Name, title, phone, email, company and address in one scannable code. No signup, no watermark.",
    keywords: [
      "vcard qr code generator",
      "business card qr code",
      "contact qr code",
      "digital business card qr",
    ],
    fields: [
      { key: "firstName", label: "First name", kind: "text", half: true, required: true },
      { key: "lastName", label: "Last name", kind: "text", half: true },
      { key: "org", label: "Company", kind: "text", half: true },
      { key: "title", label: "Job title", kind: "text", half: true },
      { key: "phone", label: "Mobile", kind: "tel", half: true, placeholder: "+91 98765 43210" },
      { key: "work", label: "Work phone", kind: "tel", half: true },
      { key: "email", label: "Email", kind: "email", half: true },
      { key: "website", label: "Website", kind: "url", half: true },
      { key: "street", label: "Street", kind: "text" },
      { key: "city", label: "City", kind: "text", half: true },
      { key: "region", label: "State", kind: "text", half: true },
      { key: "postcode", label: "Postcode", kind: "text", half: true },
      { key: "country", label: "Country", kind: "text", half: true },
      { key: "note", label: "Note", kind: "textarea" },
    ],
    defaults: {},
    build: (v) =>
      lines([
        "BEGIN:VCARD",
        "VERSION:3.0",
        `N:${vesc(s(v, "lastName"))};${vesc(s(v, "firstName"))};;;`,
        `FN:${vesc([s(v, "firstName"), s(v, "lastName")].filter(Boolean).join(" "))}`,
        s(v, "org") && `ORG:${vesc(s(v, "org"))}`,
        s(v, "title") && `TITLE:${vesc(s(v, "title"))}`,
        s(v, "phone") && `TEL;TYPE=CELL:${phone(s(v, "phone"))}`,
        s(v, "work") && `TEL;TYPE=WORK,VOICE:${phone(s(v, "work"))}`,
        s(v, "email") && `EMAIL;TYPE=INTERNET:${s(v, "email")}`,
        s(v, "website") && `URL:${withScheme(s(v, "website"))}`,
        (s(v, "street") || s(v, "city") || s(v, "country")) &&
          `ADR;TYPE=WORK:;;${vesc(s(v, "street"))};${vesc(s(v, "city"))};${vesc(
            s(v, "region"),
          )};${vesc(s(v, "postcode"))};${vesc(s(v, "country"))}`,
        s(v, "note") && `NOTE:${vesc(s(v, "note"))}`,
        "END:VCARD",
      ]),
    steps: [
      "Fill in the fields you want on the card — blanks are left out.",
      "Style the code to match your branding.",
      "Print it on the back of a card, a badge or a shop window.",
    ],
    faqs: [
      {
        q: "vCard or MeCard — which should I use?",
        a: "vCard. MeCard makes a smaller, simpler pattern, but it carries fewer fields and Android handles it inconsistently. vCard 3.0, which is what this generates, is understood by every current iPhone and Android camera.",
      },
      {
        q: "Why is my contact code so dense?",
        a: "Every field you fill adds characters, and an address plus a note can double the pattern. Drop the fields you do not need, or print the code larger.",
      },
    ],
  },

  {
    id: "email",
    slug: "email-qr-code-generator",
    name: "Email",
    group: "Messaging",
    tagline: "Opens a draft with the address, subject and body ready.",
    h1: "Email QR code generator",
    intro:
      "Scanning opens the phone's mail app with a message already addressed and written — the person only has to hit send.",
    description:
      "Free email QR code generator. Open a pre-written email draft with the address, subject and body filled in. No signup, no watermark.",
    keywords: ["email qr code generator", "mailto qr code", "qr code for email"],
    fields: [
      { key: "to", label: "To", kind: "email", placeholder: "sales@advorize.com", required: true },
      { key: "subject", label: "Subject", kind: "text" },
      { key: "body", label: "Message", kind: "textarea" },
    ],
    defaults: {},
    build: (v) => {
      const query = [
        s(v, "subject") && `subject=${encodeURIComponent(s(v, "subject"))}`,
        s(v, "body") && `body=${encodeURIComponent(s(v, "body"))}`,
      ]
        .filter(Boolean)
        .join("&");
      return `mailto:${s(v, "to")}${query ? `?${query}` : ""}`;
    },
    steps: [
      "Enter the address, and a subject and body if you want them pre-filled.",
      "Style and download the code.",
      "Put it wherever someone would otherwise have to type your address.",
    ],
    faqs: [
      {
        q: "Does it send the email automatically?",
        a: "No, and no QR code can. It opens a draft — the person still taps send, which is what stops the format being a spam tool.",
      },
    ],
  },

  {
    id: "sms",
    slug: "sms-qr-code-generator",
    name: "SMS",
    group: "Messaging",
    tagline: "Opens a text message, already written.",
    h1: "SMS QR code generator",
    intro:
      "Useful for opt-in keywords, feedback lines and support numbers — the number and the message are both filled in before the person taps send.",
    description:
      "Free SMS QR code generator. Open a text message with the number and message body already filled in. No signup, no watermark.",
    keywords: ["sms qr code generator", "text message qr code", "smsto qr code"],
    fields: [
      { key: "number", label: "Number", kind: "tel", placeholder: "+91 98765 43210", required: true },
      { key: "message", label: "Message", kind: "textarea" },
    ],
    defaults: {},
    build: (v) => `SMSTO:${phone(s(v, "number"))}:${s(v, "message")}`,
    steps: [
      "Enter the number in full international format.",
      "Write the message you want pre-filled.",
      "Style, download, print.",
    ],
    faqs: [
      {
        q: "Why the international format?",
        a: "A code printed in one country gets scanned by phones from another. A number starting +91 dials correctly from any of them; one starting 0 only works locally.",
      },
    ],
  },

  {
    id: "phone",
    slug: "phone-number-qr-code-generator",
    name: "Phone call",
    group: "Messaging",
    tagline: "Scan, and the number is already dialled.",
    h1: "Phone number QR code generator",
    intro:
      "The code puts your number straight into the dialler. No mistyped digits, no reading a number off a van at a distance.",
    description:
      "Free phone number QR code generator. Scanning dials your number straight away — ideal for signage, vehicles and shopfronts. No signup, no watermark.",
    keywords: ["phone number qr code", "call qr code generator", "tel qr code"],
    fields: [
      { key: "number", label: "Phone number", kind: "tel", placeholder: "+91 98765 43210", required: true },
    ],
    defaults: {},
    build: (v) => `tel:${phone(s(v, "number"))}`,
    steps: [
      "Enter the number in full international format.",
      "Style the code so it reads at distance — high contrast, generous quiet zone.",
      "Download the SVG for anything that gets printed large.",
    ],
    faqs: [
      {
        q: "How big should a phone QR code be on a van or a hoarding?",
        a: "Roughly one tenth of the scanning distance. Read from ten metres, the code wants to be about a metre across. Print from the SVG so it stays sharp at any size.",
      },
    ],
  },

  {
    id: "whatsapp",
    slug: "whatsapp-qr-code-generator",
    name: "WhatsApp",
    group: "Messaging",
    tagline: "Opens a WhatsApp chat with your first message written.",
    h1: "WhatsApp QR code generator",
    intro:
      "Opens a chat with your business number and a message already typed — the single fastest way to turn a poster or a shelf into an enquiry.",
    description:
      "Free WhatsApp QR code generator. Open a chat with your number and a pre-written message. Works with WhatsApp Business. No signup, no watermark.",
    keywords: [
      "whatsapp qr code generator",
      "wa.me qr code",
      "whatsapp business qr code",
    ],
    fields: [
      {
        key: "number",
        label: "WhatsApp number",
        kind: "tel",
        placeholder: "+91 98765 43210",
        required: true,
        help: "Country code included. Do not use spaces or dashes in the country code.",
      },
      {
        key: "message",
        label: "Pre-filled message",
        kind: "textarea",
        placeholder: "Hi — I saw your poster and I'd like a quote.",
      },
    ],
    defaults: {},
    build: (v) => {
      const n = waNumber(s(v, "number"));
      const text = s(v, "message");
      return `https://wa.me/${n}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
    },
    steps: [
      "Enter the number with its country code.",
      "Write the opening message you want people to send you.",
      "Style, download and put it where the decision gets made.",
    ],
    faqs: [
      {
        q: "Does this work with WhatsApp Business?",
        a: "Yes. The link points at whatever account owns the number, personal or Business.",
      },
      {
        q: "Why put a message in it?",
        a: "It tells you where the enquiry came from. Give each poster or shelf its own wording and you can see which one is actually working, without any tracking at all.",
      },
    ],
  },

  {
    id: "geo",
    slug: "location-qr-code-generator",
    name: "Location",
    group: "Places & events",
    tagline: "Drops a pin in the phone's maps app.",
    h1: "Location QR code generator",
    intro:
      "Encode a set of coordinates. Scanning opens the phone's own maps app on that point — useful when an address does not quite land where you need people to stand.",
    description:
      "Free location QR code generator. Encode coordinates so a scan drops a pin in Apple Maps or Google Maps. No signup, no watermark.",
    keywords: ["location qr code generator", "geo qr code", "map qr code", "gps qr code"],
    fields: [
      { key: "lat", label: "Latitude", kind: "text", half: true, placeholder: "28.6139", required: true },
      { key: "lng", label: "Longitude", kind: "text", half: true, placeholder: "77.2090", required: true },
    ],
    defaults: {},
    build: (v) => `geo:${s(v, "lat")},${s(v, "lng")}`,
    steps: [
      "Find the point on a map and copy its coordinates.",
      "Paste them in — latitude first.",
      "Style, download, print.",
    ],
    faqs: [
      {
        q: "Should I use coordinates or a Google Maps link?",
        a: "Coordinates open whichever maps app the phone actually uses, which is Apple Maps on most iPhones. A Google Maps link forces everyone through Google. If your entrance is hard to find, coordinates are the safer choice — use the URL type if you want the link instead.",
      },
    ],
  },

  {
    id: "event",
    slug: "event-qr-code-generator",
    name: "Calendar event",
    group: "Places & events",
    tagline: "Adds the event to their calendar.",
    h1: "Event QR code generator",
    intro:
      "One scan and the date, time, place and description land in the phone's calendar. Put it on the invitation and nobody has to type anything.",
    description:
      "Free calendar event QR code generator. Add an event with its date, time, location and description straight to a phone calendar. No signup, no watermark.",
    keywords: [
      "event qr code generator",
      "calendar qr code",
      "ics qr code",
      "add to calendar qr code",
    ],
    fields: [
      { key: "title", label: "Event name", kind: "text", required: true },
      { key: "start", label: "Starts", kind: "datetime-local", half: true, required: true },
      { key: "end", label: "Ends", kind: "datetime-local", half: true },
      { key: "allDay", label: "All-day event", kind: "checkbox" },
      { key: "location", label: "Location", kind: "text" },
      { key: "description", label: "Description", kind: "textarea" },
    ],
    defaults: {},
    build: (v) => {
      const allDay = on(v, "allDay");
      const start = ical(s(v, "start"), allDay);
      const end = ical(s(v, "end") || s(v, "start"), allDay);
      const stamp = allDay ? ";VALUE=DATE" : "";
      return lines([
        "BEGIN:VCALENDAR",
        "VERSION:2.0",
        "BEGIN:VEVENT",
        `SUMMARY:${vesc(s(v, "title"))}`,
        start && `DTSTART${stamp}:${start}`,
        end && `DTEND${stamp}:${end}`,
        s(v, "location") && `LOCATION:${vesc(s(v, "location"))}`,
        s(v, "description") && `DESCRIPTION:${vesc(s(v, "description"))}`,
        "END:VEVENT",
        "END:VCALENDAR",
      ]);
    },
    steps: [
      "Name the event and set when it starts and ends.",
      "Add the venue and any joining details.",
      "Style the code and put it on the invitation.",
    ],
    faqs: [
      {
        q: "What time zone does the event use?",
        a: "The times you enter are read in your browser's time zone and written into the code as UTC, so the event lands at the right moment on a phone anywhere in the world.",
      },
    ],
  },

  {
    id: "upi",
    slug: "upi-payment-qr-code-generator",
    name: "UPI payment",
    group: "Payments",
    tagline: "Opens GPay, PhonePe or Paytm with the amount filled in.",
    h1: "UPI QR code generator",
    intro:
      "Your own UPI QR, made in the browser and printable at any size. Scanning opens whichever UPI app the customer has, with your ID and the amount already there.",
    description:
      "Free UPI QR code generator. Make a printable payment QR for your UPI ID that works with GPay, PhonePe, Paytm and every other UPI app. No signup, no watermark.",
    keywords: [
      "upi qr code generator",
      "upi payment qr code",
      "gpay qr code generator",
      "phonepe qr code",
    ],
    fields: [
      {
        key: "pa",
        label: "UPI ID",
        kind: "text",
        placeholder: "yourname@okhdfcbank",
        required: true,
      },
      { key: "pn", label: "Payee name", kind: "text", half: true, required: true },
      {
        key: "am",
        label: "Amount (₹)",
        kind: "number",
        half: true,
        help: "Leave blank to let the customer type the amount.",
      },
      { key: "tn", label: "Note on the payment", kind: "text" },
    ],
    defaults: {},
    build: (v) => {
      const q = new URLSearchParams();
      q.set("pa", s(v, "pa"));
      if (s(v, "pn")) q.set("pn", s(v, "pn"));
      if (s(v, "am")) q.set("am", s(v, "am"));
      q.set("cu", "INR");
      if (s(v, "tn")) q.set("tn", s(v, "tn"));
      return `upi://pay?${q.toString()}`;
    },
    steps: [
      "Enter the UPI ID money should reach, and the name it belongs to.",
      "Set an amount, or leave it blank for an open payment.",
      "Print it and stick it by the till.",
    ],
    faqs: [
      {
        q: "Is this an official QR from my bank?",
        a: "It is a standard UPI intent code built from the ID you enter — the same format banks and apps generate. Check it with a one-rupee payment before you print a hundred of them, and make sure the UPI ID is typed exactly right.",
      },
      {
        q: "Should I set an amount?",
        a: "Set one for a fixed-price item, so the customer cannot mistype it. Leave it blank at a till where the total changes.",
      },
    ],
  },

  {
    id: "crypto",
    slug: "crypto-qr-code-generator",
    name: "Crypto payment",
    group: "Payments",
    tagline: "A wallet address, encoded so nobody mistypes it.",
    h1: "Crypto payment QR code generator",
    intro:
      "Wallet addresses are exactly the kind of string humans get wrong. Encode it once, print it, and let the camera do the typing.",
    description:
      "Free crypto QR code generator for Bitcoin, Ethereum and Litecoin wallet addresses, with an optional amount. No signup, no watermark.",
    keywords: [
      "crypto qr code generator",
      "bitcoin qr code generator",
      "wallet address qr code",
      "ethereum qr code",
    ],
    fields: [
      {
        key: "coin",
        label: "Coin",
        kind: "select",
        half: true,
        options: [
          { value: "bitcoin", label: "Bitcoin" },
          { value: "ethereum", label: "Ethereum" },
          { value: "litecoin", label: "Litecoin" },
          { value: "dogecoin", label: "Dogecoin" },
        ],
      },
      { key: "amount", label: "Amount", kind: "text", half: true },
      { key: "address", label: "Wallet address", kind: "text", required: true },
    ],
    defaults: { coin: "bitcoin" },
    build: (v) => {
      const coin = s(v, "coin") || "bitcoin";
      const amount = s(v, "amount");
      return `${coin}:${s(v, "address")}${amount ? `?amount=${amount}` : ""}`;
    },
    steps: [
      "Pick the coin and paste the receiving address.",
      "Add an amount if the payment is for a fixed price.",
      "Check it against your wallet before you use it.",
    ],
    faqs: [
      {
        q: "Can I trust a printed crypto QR code?",
        a: "Only if you made it and it has not been tampered with — a sticker over a code is a known scam. Generate your own, check it scans to your address, and keep an eye on anywhere it is displayed in public.",
      },
    ],
  },
];

export const typeById = (id: string) => qrTypes.find((t) => t.id === id);
export const typeBySlug = (slug: string) => qrTypes.find((t) => t.slug === slug);

"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import ContentForm from "./ContentForm";
import DesignPanel from "./DesignPanel";
import { defaultDesign, type QrDesign } from "@/lib/qr/design";
import { renderQr } from "@/lib/qr/render";
import {
  copyQrToClipboard,
  filenameFor,
  saveQr,
  type Format,
} from "@/lib/qr/export";
import { groups, qrTypes, typeById, type Values } from "@/lib/qr/types";

import DynamicCreator from "./DynamicCreator";

/**
 * The studio.
 *
 * All of it runs in the browser: nothing you type, and no logo you add, is
 * ever sent anywhere. That is the whole promise of the free half of this
 * product, so the tool has no network calls at all — not even analytics on
 * the payload.
 *
 * `initialType` lets each landing page open on its own kind of code while
 * still being the same instrument underneath.
 */

const STORE = "advorize:qr:design";

const formats: { id: Format; name: string }[] = [
  { id: "png", name: "PNG" },
  { id: "svg", name: "SVG" },
  { id: "jpg", name: "JPG" },
  { id: "webp", name: "WebP" },
];

const sizes = [512, 1024, 2048, 4096];

export default function Studio({ initialType = "url" }: { initialType?: string }) {
  const [typeId, setTypeId] = useState(initialType);
  const [values, setValues] = useState<Record<string, Values>>(() =>
    Object.fromEntries(qrTypes.map((t) => [t.id, { ...t.defaults }])),
  );
  const [design, setDesign] = useState<QrDesign>(defaultDesign);
  const [format, setFormat] = useState<Format>("png");
  const [size, setSize] = useState(1024);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /* When a trackable code has been made, its short link takes over as the
     payload — the design controls below are unchanged either way. */
  const [shortUrl, setShortUrl] = useState<string | null>(null);
  /* Static or dynamic is the first real decision, so it is a mode the studio
     is in rather than a panel buried under the design controls. */
  const [mode, setMode] = useState<"static" | "dynamic">("static");

  const type = typeById(typeId) ?? qrTypes[0];

  /* A design carries across types and across visits — people arrive with a
     brand, not with a kind of code. What the code *says* is never stored. */
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORE);
      if (saved) setDesign({ ...defaultDesign, ...JSON.parse(saved) });
    } catch {
      /* a corrupt or blocked store just means the defaults */
    }
  }, []);

  useEffect(() => {
    try {
      /* The logo is a data URL and can be megabytes — it stays in memory. */
      localStorage.setItem(STORE, JSON.stringify({ ...design, logo: null }));
    } catch {
      /* private mode, or a full quota — not worth interrupting anyone over */
    }
  }, [design]);

  const payload = useMemo(() => {
    if (shortUrl) return shortUrl;
    /* In dynamic mode there is nothing to encode until the short link
       exists. Falling through to the static builder here would render a
       perfectly scannable code pointing at the *static* default — someone
       downloads it, scans it, and it never registers, because it was never
       the trackable link at all. */
    if (mode === "dynamic") return "";
    try {
      return type.build(values[type.id] ?? {});
    } catch {
      return "";
    }
  }, [type, values, shortUrl, mode]);

  /* Is there enough here to encode? A type is ready when every required
     field has something in it. */
  const ready =
    !!shortUrl ||
    (mode === "static" &&
      type.fields
        .filter((f) => f.required)
        .every(
          (f) => String(values[type.id]?.[f.key] ?? "").trim().length > 0,
        ));

  const rendered = useMemo(() => {
    if (!ready || !payload) return null;
    try {
      return renderQr(payload, design);
    } catch {
      /* qrcode throws when the payload is longer than the biggest symbol at
         the chosen error-correction level. */
      return null;
    }
  }, [payload, design, ready]);

  const tooLong = ready && payload.length > 0 && !rendered;

  async function onDownload() {
    if (!rendered) return;
    setBusy(true);
    setError(null);
    try {
      await saveQr({
        svg: rendered.svg,
        format,
        size,
        filename: filenameFor(type.id),
        background: design.transparent ? "#ffffff" : design.bg,
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "The download failed.");
    } finally {
      setBusy(false);
    }
  }

  async function onCopy() {
    if (!rendered) return;
    setError(null);
    try {
      await copyQrToClipboard(rendered.svg, 1024);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch (e) {
      setError(e instanceof Error ? e.message : "The copy failed.");
    }
  }

  const setValue = (key: string, value: string | boolean) =>
    setValues((prev) => ({
      ...prev,
      [type.id]: { ...prev[type.id], [key]: value },
    }));

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-14">
      {/* ------------------------------------------------ editor column */}
      <div className="flex flex-col gap-8">
        {/* ------------------------------------------- 1: static or dynamic */}
        <div>
          <h2 className="panel-label mb-4">1 — Which kind of code?</h2>

          <div className="grid gap-3 sm:grid-cols-2">
            {(
              [
                [
                  "static",
                  "Static",
                  "Free forever. Encodes your content directly — works offline, never expires, no account.",
                ],
                [
                  "dynamic",
                  "Dynamic — trackable",
                  "Re-point it after it is printed, and count the scans. Needs a free account.",
                ],
              ] as ["static" | "dynamic", string, string][]
            ).map(([id, name, blurb]) => (
              <button
                key={id}
                onClick={() => setMode(id)}
                data-cursor="hover"
                aria-pressed={mode === id}
                className={`rounded-2xl border p-5 text-left transition-colors ${
                  mode === id
                    ? "border-accent bg-accent/8"
                    : "border-line hover:border-fg"
                }`}
              >
                <span className="display block text-lg">{name}</span>
                <span className="mt-1.5 block text-[13px] leading-snug text-muted">
                  {blurb}
                </span>
              </button>
            ))}
          </div>
        </div>

        {mode === "dynamic" ? (
          <DynamicCreator onCreated={setShortUrl} created={shortUrl} />
        ) : null}

        {/* A trackable code overrides everything the form says, so it has to
            say so where the form is, not only where it was made. */}
        {shortUrl && mode === "dynamic" && (
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-accent/40 bg-accent/8 px-5 py-4">
            <p className="text-[14px] leading-snug">
              The preview is encoding{" "}
              <span className="font-mono">{shortUrl}</span>. Design and download
              it below — you can re-point it any time from My codes.
            </p>
            <button
              onClick={() => {
                setShortUrl(null);
                setMode("static");
              }}
              data-cursor="hover"
              className="text-[13px] text-muted underline-grow"
            >
              Back to a static code
            </button>
          </div>
        )}

        {/* ------------------------------------------------ 2: the content */}
        {mode === "static" && (
        <div>
          <h2 className="panel-label mb-4">2 — What should it do?</h2>
          <div className="flex flex-col gap-4">
            {groups.map((group) => (
              <div key={group}>
                <p className="mb-2 text-[12px] text-muted">{group}</p>
                <div className="flex flex-wrap gap-2">
                  {qrTypes
                    .filter((t) => t.group === group)
                    .map((t) => (
                      <button
                        key={t.id}
                        onClick={() => setTypeId(t.id)}
                        data-cursor="hover"
                        aria-pressed={t.id === typeId}
                        className={`rounded-full border px-4 py-2 text-[14px] transition-colors ${
                          t.id === typeId
                            ? "border-fg bg-fg text-bg"
                            : "border-line hover:border-fg"
                        }`}
                      >
                        {t.name}
                      </button>
                    ))}
                </div>
              </div>
            ))}
          </div>
        </div>
        )}

        {mode === "static" && (
          <div className="panel p-6 md:p-8">
            <h2 className="panel-label mb-2">{type.name}</h2>
            <p className="mb-6 text-[14px] text-muted">{type.tagline}</p>
            <ContentForm
              type={type}
              values={values[type.id] ?? {}}
              onChange={setValue}
            />
          </div>
        )}

        <div className="panel p-6 md:p-8">
          <h2 className="panel-label mb-6">3 — Design it</h2>
          <DesignPanel
            design={design}
            set={(patch) => setDesign((d) => ({ ...d, ...patch }))}
          />
        </div>
      </div>

      {/* ----------------------------------------------- preview column */}
      <div className="lg:sticky lg:top-28 lg:self-start">
        <div className="panel overflow-hidden">
          <div className="checker grid aspect-square place-items-center p-8">
            <AnimatePresence mode="wait">
              {rendered ? (
                <motion.div
                  key={`${rendered.svg.length}-${design.dot}`}
                  initial={{ opacity: 0, scale: 0.97 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                  className="h-full w-full [&>svg]:h-full [&>svg]:w-full"
                  dangerouslySetInnerHTML={{ __html: rendered.svg }}
                />
              ) : (
                <motion.p
                  key="empty"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="max-w-[22ch] text-center text-[14px] leading-snug text-muted"
                >
                  {tooLong
                    ? "That is more than one QR code can hold. Shorten it, or drop the error correction to L."
                    : mode === "dynamic"
                      ? "Create your trackable code above and it appears here, ready to design."
                      : "Fill in the fields and your code appears here."}
                </motion.p>
              )}
            </AnimatePresence>
          </div>

          <div className="border-line border-t p-6">
            <div className="seg mb-4">
              {formats.map((f) => (
                <button
                  key={f.id}
                  data-on={format === f.id}
                  data-cursor="hover"
                  onClick={() => setFormat(f.id)}
                >
                  {f.name}
                </button>
              ))}
            </div>

            {format !== "svg" && (
              <label className="mb-4 flex items-center gap-3 text-[13px] text-muted">
                Size
                <select
                  className="field !py-2 !text-[13px]"
                  value={size}
                  onChange={(e) => setSize(Number(e.target.value))}
                >
                  {sizes.map((s) => (
                    <option key={s} value={s}>
                      {s} × {s} px
                    </option>
                  ))}
                </select>
              </label>
            )}

            <button
              onClick={onDownload}
              disabled={!rendered || busy}
              data-cursor="hover"
              className="inline-flex h-12 w-full items-center justify-center rounded-full bg-fg text-[15px] font-medium text-bg transition-colors hover:bg-accent disabled:opacity-40"
            >
              {busy ? "Preparing…" : `Download ${format.toUpperCase()}`}
            </button>

            <button
              onClick={onCopy}
              disabled={!rendered}
              data-cursor="hover"
              className="mt-2 inline-flex h-11 w-full items-center justify-center rounded-full border border-line text-[14px] transition-colors hover:border-fg disabled:opacity-40"
            >
              {copied ? "Copied" : "Copy as image"}
            </button>

            {error && <p className="mt-3 text-[13px] text-accent">{error}</p>}

            {rendered && (
              <p className="mt-4 text-[12px] leading-snug text-muted">
                {rendered.modules} × {rendered.modules} modules. Print it at
                least {Math.max(2, Math.round(rendered.modules / 12))} cm across,
                and scan it yourself before you order a thousand of them.
              </p>
            )}
          </div>
        </div>

        <p className="mt-4 px-2 text-[12px] leading-snug text-muted">
          Everything happens in this tab. Your text, your links and your logo
          are never uploaded.
        </p>
      </div>
    </div>
  );
}

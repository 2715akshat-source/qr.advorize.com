"use client";

import { useMemo, useRef, useState } from "react";
import {
  defaultDesign,
  presets,
  type DotStyle,
  type Ecc,
  type EyeBallStyle,
  type EyeFrameStyle,
  type Frame,
  type QrDesign,
} from "@/lib/qr/design";
import { dotGlyph, eyeGlyph, logoRisk, renderQr } from "@/lib/qr/render";

/**
 * The "what does this code look like" half of the studio.
 *
 * Every control writes a patch into one design object. Nothing here knows
 * what the code says, which is why the design survives switching type.
 */

const dotStyles: { id: DotStyle; name: string }[] = [
  { id: "square", name: "Square" },
  { id: "rounded", name: "Rounded" },
  { id: "extra-rounded", name: "Extra round" },
  { id: "dots", name: "Dots" },
  { id: "classy", name: "Classy" },
  { id: "diamond", name: "Diamond" },
  { id: "vertical", name: "Vertical" },
  { id: "horizontal", name: "Horizontal" },
];

const eyeFrames: EyeFrameStyle[] = [
  "square",
  "rounded",
  "extra-rounded",
  "circle",
  "leaf",
];
const eyeBalls: EyeBallStyle[] = ["square", "rounded", "circle", "diamond", "leaf"];

const eccLabels: { id: Ecc; name: string; note: string }[] = [
  { id: "L", name: "L", note: "7% recoverable — smallest pattern, no logo." },
  { id: "M", name: "M", note: "15% recoverable — the sensible default." },
  { id: "Q", name: "Q", note: "25% recoverable — use this with a logo." },
  { id: "H", name: "H", note: "30% recoverable — logos, or codes that get scuffed." },
];

function Swatch({
  value,
  onChange,
  label,
}: {
  value: string;
  onChange: (v: string) => void;
  label: string;
}) {
  return (
    <div className="flex items-center gap-3">
      <span className="swatch" style={{ background: value }}>
        <input
          type="color"
          value={value}
          aria-label={label}
          onChange={(e) => onChange(e.target.value)}
        />
      </span>
      <div className="min-w-0">
        <div className="text-[13px]">{label}</div>
        <input
          className="w-24 bg-transparent font-mono text-[12px] text-muted uppercase outline-none"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-label={`${label} hex value`}
        />
      </div>
    </div>
  );
}

function Section({
  title,
  children,
  aside,
}: {
  title: string;
  children: React.ReactNode;
  aside?: React.ReactNode;
}) {
  return (
    <section className="border-line border-t pt-6 first:border-0 first:pt-0">
      <div className="mb-4 flex items-center justify-between gap-4">
        <h3 className="panel-label">{title}</h3>
        {aside}
      </div>
      {children}
    </section>
  );
}

function Glyph({ svg }: { svg: string }) {
  return (
    <span
      className="block h-7 w-7"
      aria-hidden
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}

export default function DesignPanel({
  design,
  set,
}: {
  design: QrDesign;
  set: (patch: Partial<QrDesign>) => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [logoError, setLogoError] = useState<string | null>(null);

  /* The preset thumbnails encode a fixed string, so they render once for the
     life of the page rather than on every keystroke in the form. */
  const presetThumbs = useMemo(
    () =>
      presets.map((p) => ({
        ...p,
        svg: renderQr("https://advorize.com", {
          ...defaultDesign,
          ...p.design,
          margin: 2,
          logo: null,
          frame: "none",
        }).svg,
      })),
    [],
  );

  const risk = logoRisk(design);

  async function onLogo(file: File | undefined) {
    if (!file) return;
    setLogoError(null);
    if (!file.type.startsWith("image/")) {
      setLogoError("That file is not an image.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setLogoError("Keep the logo under 2 MB — it is embedded in the file.");
      return;
    }
    /* Read to a data: URL rather than an object URL: the SVG has to be
       self-contained for the download and the canvas export to work. */
    const src = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error("read failed"));
      reader.readAsDataURL(file);
    }).catch(() => null);

    if (!src) {
      setLogoError("That file could not be read.");
      return;
    }

    set({
      logo: {
        src,
        scale: design.logo?.scale ?? 0.22,
        padding: design.logo?.padding ?? 1,
        rounded: design.logo?.rounded ?? true,
        excavate: design.logo?.excavate ?? true,
      },
      /* A logo eats modules, so raise error correction if it is still low. */
      ecc: design.ecc === "L" || design.ecc === "M" ? "Q" : design.ecc,
    });
  }

  return (
    <div className="flex flex-col gap-6">
      <Section
        title="Presets"
        aside={
          <button
            onClick={() => set({ ...defaultDesign, logo: design.logo })}
            className="text-[12px] text-muted underline-grow"
            data-cursor="hover"
          >
            Reset
          </button>
        }
      >
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
          {presetThumbs.map((p) => (
            <button
              key={p.id}
              onClick={() => set(p.design)}
              data-cursor="hover"
              title={p.name}
              aria-label={p.name}
              className="tile h-16 !p-2"
            >
              {/* The thumbnail is square; the tile is not. Height leads, so
                  the code fits inside the tile instead of spilling out. */}
              <span
                className="block h-full [&>svg]:h-full [&>svg]:w-auto"
                dangerouslySetInnerHTML={{ __html: p.svg }}
              />
            </button>
          ))}
        </div>
      </Section>

      <Section title="Colour">
        <div className="flex flex-wrap items-center gap-6">
          {design.gradient ? (
            <>
              <Swatch
                label="From"
                value={design.gradient.from}
                onChange={(v) =>
                  set({ gradient: { ...design.gradient!, from: v } })
                }
              />
              <Swatch
                label="To"
                value={design.gradient.to}
                onChange={(v) => set({ gradient: { ...design.gradient!, to: v } })}
              />
            </>
          ) : (
            <Swatch
              label="Code"
              value={design.fg}
              onChange={(v) => set({ fg: v })}
            />
          )}

          <Swatch
            label="Background"
            value={design.bg}
            onChange={(v) => set({ bg: v, transparent: false })}
          />
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-3">
          <label className="flex cursor-pointer items-center gap-2 text-[14px]">
            <input
              type="checkbox"
              className="h-4 w-4 accent-[var(--accent)]"
              checked={!!design.gradient}
              onChange={(e) =>
                set({
                  gradient: e.target.checked
                    ? { kind: "linear", from: design.fg, to: "#ff4f18", angle: 45 }
                    : null,
                })
              }
            />
            Gradient
          </label>

          <label className="flex cursor-pointer items-center gap-2 text-[14px]">
            <input
              type="checkbox"
              className="h-4 w-4 accent-[var(--accent)]"
              checked={design.transparent}
              onChange={(e) => set({ transparent: e.target.checked })}
            />
            Transparent background
          </label>
        </div>

        {design.gradient && (
          <div className="mt-4 flex flex-wrap items-center gap-4">
            <div className="seg w-full max-w-[220px]">
              {(["linear", "radial"] as const).map((k) => (
                <button
                  key={k}
                  data-on={design.gradient!.kind === k}
                  data-cursor="hover"
                  onClick={() => set({ gradient: { ...design.gradient!, kind: k } })}
                >
                  {k === "linear" ? "Linear" : "Radial"}
                </button>
              ))}
            </div>
            {design.gradient.kind === "linear" && (
              <label className="flex flex-1 items-center gap-3 text-[13px] text-muted">
                Angle
                <input
                  type="range"
                  min={0}
                  max={360}
                  step={15}
                  value={design.gradient.angle}
                  onChange={(e) =>
                    set({
                      gradient: {
                        ...design.gradient!,
                        angle: Number(e.target.value),
                      },
                    })
                  }
                  className="flex-1 accent-[var(--accent)]"
                />
                <span className="w-10 text-right font-mono">
                  {design.gradient.angle}°
                </span>
              </label>
            )}
          </div>
        )}
      </Section>

      <Section title="Body shape">
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
          {dotStyles.map((d) => (
            <button
              key={d.id}
              onClick={() => set({ dot: d.id })}
              data-on={design.dot === d.id}
              data-cursor="hover"
              title={d.name}
              aria-label={d.name}
              className="tile h-16"
            >
              <Glyph svg={dotGlyph(d.id)} />
            </button>
          ))}
        </div>
      </Section>

      <Section title="Corner shape">
        <div className="grid grid-cols-5 gap-2">
          {eyeFrames.map((f) => (
            <button
              key={f}
              onClick={() => set({ eyeFrame: f })}
              data-on={design.eyeFrame === f}
              data-cursor="hover"
              aria-label={`${f} corner frame`}
              className="tile h-16"
            >
              <Glyph svg={eyeGlyph(f, design.eyeBall)} />
            </button>
          ))}
        </div>

        <div className="mt-2 grid grid-cols-5 gap-2">
          {eyeBalls.map((b) => (
            <button
              key={b}
              onClick={() => set({ eyeBall: b })}
              data-on={design.eyeBall === b}
              data-cursor="hover"
              aria-label={`${b} corner centre`}
              className="tile h-16"
            >
              <Glyph svg={eyeGlyph("square", b)} />
            </button>
          ))}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-6">
          <label className="flex cursor-pointer items-center gap-2 text-[14px]">
            <input
              type="checkbox"
              className="h-4 w-4 accent-[var(--accent)]"
              checked={design.eyeFrameColor !== null || design.eyeBallColor !== null}
              onChange={(e) =>
                set(
                  e.target.checked
                    ? { eyeFrameColor: "#ff4f18", eyeBallColor: design.fg }
                    : { eyeFrameColor: null, eyeBallColor: null },
                )
              }
            />
            Colour the corners separately
          </label>
        </div>

        {(design.eyeFrameColor !== null || design.eyeBallColor !== null) && (
          <div className="mt-4 flex flex-wrap items-center gap-6">
            <Swatch
              label="Frame"
              value={design.eyeFrameColor ?? design.fg}
              onChange={(v) => set({ eyeFrameColor: v })}
            />
            <Swatch
              label="Centre"
              value={design.eyeBallColor ?? design.fg}
              onChange={(v) => set({ eyeBallColor: v })}
            />
          </div>
        )}
      </Section>

      <Section
        title="Logo"
        aside={
          design.logo ? (
            <button
              onClick={() => set({ logo: null })}
              className="text-[12px] text-muted underline-grow"
              data-cursor="hover"
            >
              Remove
            </button>
          ) : undefined
        }
      >
        <input
          ref={fileRef}
          type="file"
          accept="image/png,image/jpeg,image/svg+xml,image/webp"
          className="hidden"
          onChange={(e) => onLogo(e.target.files?.[0])}
        />

        <button
          onClick={() => fileRef.current?.click()}
          data-cursor="hover"
          className="dropzone flex w-full items-center justify-center gap-3 px-6 py-6 text-[14px] text-muted"
        >
          {design.logo ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={design.logo.src}
                alt=""
                className="h-8 w-8 object-contain"
              />
              Replace logo
            </>
          ) : (
            "Add a logo — PNG, JPG or SVG"
          )}
        </button>

        {logoError && <p className="mt-3 text-[13px] text-accent">{logoError}</p>}

        {design.logo && (
          <div className="mt-5 flex flex-col gap-4">
            <label className="flex items-center gap-3 text-[13px] text-muted">
              Size
              <input
                type="range"
                min={0.1}
                max={0.32}
                step={0.01}
                value={design.logo.scale}
                onChange={(e) =>
                  set({ logo: { ...design.logo!, scale: Number(e.target.value) } })
                }
                className="flex-1 accent-[var(--accent)]"
              />
              <span className="w-10 text-right font-mono">
                {Math.round(design.logo.scale * 100)}%
              </span>
            </label>

            <label className="flex items-center gap-3 text-[13px] text-muted">
              Padding
              <input
                type="range"
                min={0}
                max={4}
                step={0.5}
                value={design.logo.padding}
                onChange={(e) =>
                  set({ logo: { ...design.logo!, padding: Number(e.target.value) } })
                }
                className="flex-1 accent-[var(--accent)]"
              />
              <span className="w-10 text-right font-mono">
                {design.logo.padding}
              </span>
            </label>

            <div className="flex flex-wrap gap-x-6 gap-y-2">
              <label className="flex cursor-pointer items-center gap-2 text-[14px]">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-[var(--accent)]"
                  checked={design.logo.rounded}
                  onChange={(e) =>
                    set({ logo: { ...design.logo!, rounded: e.target.checked } })
                  }
                />
                Rounded pad
              </label>
              <label className="flex cursor-pointer items-center gap-2 text-[14px]">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-[var(--accent)]"
                  checked={design.logo.excavate}
                  onChange={(e) =>
                    set({ logo: { ...design.logo!, excavate: e.target.checked } })
                  }
                />
                Clear modules underneath
              </label>
            </div>

            {risk > 1 && (
              <p className="text-[13px] leading-snug text-accent">
                This logo covers more of the code than {design.ecc}-level error
                correction can recover. Raise it to H, or make the logo smaller
                — and test the code before you print it.
              </p>
            )}
          </div>
        )}
      </Section>

      <Section title="Frame">
        <div className="seg">
          {(
            [
              ["none", "None"],
              ["band", "Band"],
              ["outline", "Outline"],
            ] as [Frame, string][]
          ).map(([id, name]) => (
            <button
              key={id}
              data-on={design.frame === id}
              data-cursor="hover"
              onClick={() => set({ frame: id })}
            >
              {name}
            </button>
          ))}
        </div>

        {design.frame !== "none" && (
          <div className="mt-4 flex flex-wrap items-end gap-4">
            <label className="min-w-[180px] flex-1">
              <span className="mb-2 block text-[13px] text-muted">Caption</span>
              <input
                className="field"
                value={design.frameLabel}
                maxLength={24}
                onChange={(e) => set({ frameLabel: e.target.value })}
              />
            </label>
            <Swatch
              label="Frame colour"
              value={design.frameColor}
              onChange={(v) => set({ frameColor: v })}
            />
          </div>
        )}
      </Section>

      <Section title="Error correction">
        <div className="seg">
          {eccLabels.map((e) => (
            <button
              key={e.id}
              data-on={design.ecc === e.id}
              data-cursor="hover"
              onClick={() => set({ ecc: e.id })}
            >
              {e.name}
            </button>
          ))}
        </div>
        <p className="mt-3 text-[13px] leading-snug text-muted">
          {eccLabels.find((e) => e.id === design.ecc)?.note}
        </p>

        <label className="mt-5 flex items-center gap-3 text-[13px] text-muted">
          Quiet zone
          <input
            type="range"
            min={0}
            max={8}
            step={1}
            value={design.margin}
            onChange={(e) => set({ margin: Number(e.target.value) })}
            className="flex-1 accent-[var(--accent)]"
          />
          <span className="w-10 text-right font-mono">{design.margin}</span>
        </label>
        {design.margin < 4 && (
          <p className="mt-2 text-[13px] leading-snug text-accent">
            Under four modules of clear space, some scanners will not find the
            code at all.
          </p>
        )}
      </Section>
    </div>
  );
}

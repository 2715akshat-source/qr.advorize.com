import QRCode from "qrcode";
import type { DotStyle, EyeBallStyle, EyeFrameStyle, QrDesign } from "./design";

/**
 * Turns a payload plus a design into one SVG string.
 *
 * The SVG *is* the artifact: the preview renders it, the SVG download saves
 * it, and every raster export draws it onto a canvas. One code path means the
 * PNG can never disagree with what was on screen.
 *
 * The grid is one unit per module, so nothing here has to know how large the
 * code will eventually be printed.
 */

export type Matrix = { size: number; get: (x: number, y: number) => boolean };

export function encode(text: string, ecc: QrDesign["ecc"]): Matrix {
  const qr = QRCode.create(text, { errorCorrectionLevel: ecc });
  const { size, data } = qr.modules;
  return { size, get: (x, y) => data[y * size + x] === 1 };
}

/* ------------------------------------------------------------------ *
 * Path helpers
 * ------------------------------------------------------------------ */

const n = (v: number) => Number(v.toFixed(3));

/** Rounded rectangle with a radius per corner: top-left, tr, br, bl. */
function rrect(
  x: number,
  y: number,
  w: number,
  h: number,
  [tl, tr, br, bl]: [number, number, number, number],
): string {
  const max = Math.min(w, h) / 2;
  const a = Math.min(tl, max);
  const b = Math.min(tr, max);
  const c = Math.min(br, max);
  const d = Math.min(bl, max);
  return [
    `M${n(x + a)},${n(y)}`,
    `H${n(x + w - b)}`,
    b ? `A${n(b)},${n(b)} 0 0 1 ${n(x + w)},${n(y + b)}` : "",
    `V${n(y + h - c)}`,
    c ? `A${n(c)},${n(c)} 0 0 1 ${n(x + w - c)},${n(y + h)}` : "",
    `H${n(x + d)}`,
    d ? `A${n(d)},${n(d)} 0 0 1 ${n(x)},${n(y + h - d)}` : "",
    `V${n(y + a)}`,
    a ? `A${n(a)},${n(a)} 0 0 1 ${n(x + a)},${n(y)}` : "",
    "Z",
  ]
    .filter(Boolean)
    .join("");
}

const circlePath = (cx: number, cy: number, r: number) =>
  `M${n(cx - r)},${n(cy)}a${n(r)},${n(r)} 0 1 0 ${n(r * 2)},0a${n(r)},${n(
    r,
  )} 0 1 0 ${n(-r * 2)},0Z`;

/**
 * One body module.
 *
 * The rounded families are neighbour-aware: a corner is only cut when both
 * of the sides meeting there are empty, which is what keeps runs of modules
 * reading as one continuous stroke instead of a row of separate lozenges.
 */
function modulePath(
  x: number,
  y: number,
  style: DotStyle,
  up: boolean,
  down: boolean,
  left: boolean,
  right: boolean,
): string {
  switch (style) {
    case "dots":
      return circlePath(x + 0.5, y + 0.5, 0.44);

    case "diamond":
      return `M${n(x + 0.5)},${n(y + 0.03)}L${n(x + 0.97)},${n(
        y + 0.5,
      )}L${n(x + 0.5)},${n(y + 0.97)}L${n(x + 0.03)},${n(y + 0.5)}Z`;

    case "vertical":
      return rrect(x + 0.08, y, 0.84, 1, [
        up ? 0 : 0.42,
        up ? 0 : 0.42,
        down ? 0 : 0.42,
        down ? 0 : 0.42,
      ]);

    case "horizontal":
      return rrect(x, y + 0.08, 1, 0.84, [
        left ? 0 : 0.42,
        right ? 0 : 0.42,
        right ? 0 : 0.42,
        left ? 0 : 0.42,
      ]);

    case "rounded":
    case "extra-rounded": {
      const r = style === "rounded" ? 0.3 : 0.5;
      return rrect(x, y, 1, 1, [
        !up && !left ? r : 0,
        !up && !right ? r : 0,
        !down && !right ? r : 0,
        !down && !left ? r : 0,
      ]);
    }

    case "classy": {
      /* Two opposite corners always cut, the other two only when free —
         the diagonal is what gives the family its slant. */
      const r = 0.5;
      return rrect(x, y, 1, 1, [
        !up && !left ? r : 0,
        0,
        !down && !right ? r : 0,
        0,
      ]);
    }

    default:
      return rrect(x, y, 1, 1, [0, 0, 0, 0]);
  }
}

/** The 7×7 ring around a finder pattern, as one even-odd path. */
function eyeFramePath(x: number, y: number, style: EyeFrameStyle): string {
  const outer = (r: [number, number, number, number]) =>
    rrect(x, y, 7, 7, r) + rrect(x + 1, y + 1, 5, 5, r.map((v) => Math.max(0, v - 1)) as [number, number, number, number]);

  switch (style) {
    case "rounded":
      return outer([2, 2, 2, 2]);
    case "extra-rounded":
      return outer([3.5, 3.5, 3.5, 3.5]);
    case "circle":
      return circlePath(x + 3.5, y + 3.5, 3.5) + circlePath(x + 3.5, y + 3.5, 2.5);
    case "leaf":
      return outer([3.5, 0, 3.5, 0]);
    default:
      return outer([0, 0, 0, 0]);
  }
}

/** The 3×3 centre of a finder pattern. */
function eyeBallPath(x: number, y: number, style: EyeBallStyle): string {
  const bx = x + 2;
  const by = y + 2;
  switch (style) {
    case "rounded":
      return rrect(bx, by, 3, 3, [1, 1, 1, 1]);
    case "circle":
      return circlePath(bx + 1.5, by + 1.5, 1.5);
    case "diamond":
      return `M${n(bx + 1.5)},${n(by)}L${n(bx + 3)},${n(by + 1.5)}L${n(
        bx + 1.5,
      )},${n(by + 3)}L${n(bx)},${n(by + 1.5)}Z`;
    case "leaf":
      return rrect(bx, by, 3, 3, [1.5, 0, 1.5, 0]);
    default:
      return rrect(bx, by, 3, 3, [0, 0, 0, 0]);
  }
}

/* ------------------------------------------------------------------ *
 * The renderer
 * ------------------------------------------------------------------ */

const escapeXml = (v: string) =>
  v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export type Rendered = {
  svg: string;
  /** Side of the viewBox in modules, quiet zone and frame included. */
  units: number;
  /** Modules across the code itself — the number that decides print size. */
  modules: number;
};

export function renderQr(text: string, design: QrDesign): Rendered {
  const m = encode(text, design.ecc);
  const margin = Math.max(0, design.margin);
  const inner = m.size + margin * 2;

  /* The caption band, when there is one, hangs below the quiet zone. */
  const bandDepth = design.frame === "none" ? 0 : Math.max(5, inner * 0.13);
  const units = inner + bandDepth;

  /* Finder patterns are drawn by hand, so the body loop skips them. */
  const inFinder = (x: number, y: number) =>
    (x < 7 && y < 7) || (x >= m.size - 7 && y < 7) || (x < 7 && y >= m.size - 7);

  /* An excavated logo clears the modules it covers rather than sitting on
     top of them. The cleared area is kept inside what the chosen error
     correction can actually recover. */
  const logo = design.logo;
  const logoSide = logo ? Math.min(0.32, Math.max(0.1, logo.scale)) * m.size : 0;
  const logoPad = logo ? logo.padding : 0;
  const clearHalf = logoSide / 2 + logoPad;
  const centre = m.size / 2;
  const cleared = (x: number, y: number) =>
    !!logo &&
    logo.excavate &&
    Math.abs(x + 0.5 - centre) < clearHalf &&
    Math.abs(y + 0.5 - centre) < clearHalf;

  const body: string[] = [];
  for (let y = 0; y < m.size; y++) {
    for (let x = 0; x < m.size; x++) {
      if (!m.get(x, y) || inFinder(x, y) || cleared(x, y)) continue;
      const at = (dx: number, dy: number) => {
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= m.size || ny >= m.size) return false;
        return m.get(nx, ny) && !inFinder(nx, ny) && !cleared(nx, ny);
      };
      body.push(
        modulePath(
          x + margin,
          y + margin,
          design.dot,
          at(0, -1),
          at(0, 1),
          at(-1, 0),
          at(1, 0),
        ),
      );
    }
  }

  const eyes: [number, number][] = [
    [margin, margin],
    [margin + m.size - 7, margin],
    [margin, margin + m.size - 7],
  ];

  const frames = eyes.map(([x, y]) => eyeFramePath(x, y, design.eyeFrame)).join("");
  const balls = eyes.map(([x, y]) => eyeBallPath(x, y, design.eyeBall)).join("");

  /* A gradient is defined once and reused by every part that inherits the
     body colour, so the ramp runs across the whole code rather than
     restarting inside each shape. */
  const g = design.gradient;
  const gradientId = "qr-fg";
  const bodyFill = g ? `url(#${gradientId})` : design.fg;
  const frameFill = design.eyeFrameColor ?? bodyFill;
  const ballFill = design.eyeBallColor ?? bodyFill;

  const rad = ((g?.angle ?? 0) * Math.PI) / 180;
  const defs = g
    ? g.kind === "linear"
      ? `<linearGradient id="${gradientId}" x1="${n(0.5 - Math.cos(rad) / 2)}" y1="${n(
          0.5 - Math.sin(rad) / 2,
        )}" x2="${n(0.5 + Math.cos(rad) / 2)}" y2="${n(
          0.5 + Math.sin(rad) / 2,
        )}"><stop offset="0" stop-color="${g.from}"/><stop offset="1" stop-color="${g.to}"/></linearGradient>`
      : `<radialGradient id="${gradientId}" cx="0.5" cy="0.5" r="0.72"><stop offset="0" stop-color="${g.from}"/><stop offset="1" stop-color="${g.to}"/></radialGradient>`
    : "";

  /* Logo, centred, with an optional pad so it does not touch the modules. */
  let logoSvg = "";
  if (logo) {
    const lx = margin + centre - logoSide / 2;
    const ly = margin + centre - logoSide / 2;
    const pad = logoPad;
    if (pad > 0 && !design.transparent) {
      logoSvg += `<path d="${rrect(
        lx - pad,
        ly - pad,
        logoSide + pad * 2,
        logoSide + pad * 2,
        logo.rounded
          ? ([logoSide * 0.22, logoSide * 0.22, logoSide * 0.22, logoSide * 0.22] as [
              number,
              number,
              number,
              number,
            ])
          : [0, 0, 0, 0],
      )}" fill="${design.bg}"/>`;
    }
    logoSvg += `<image href="${escapeXml(logo.src)}" x="${n(lx)}" y="${n(
      ly,
    )}" width="${n(logoSide)}" height="${n(
      logoSide,
    )}" preserveAspectRatio="xMidYMid meet"/>`;
  }

  /* The caption frame. `band` is the classic "SCAN ME" plate; `outline` is
     a hairline box for people who only want the code contained. */
  let frameSvg = "";
  if (design.frame === "band") {
    const r = Math.max(2, inner * 0.06);
    frameSvg =
      `<path d="${rrect(0, 0, inner, units, [r, r, r, r])}" fill="${design.frameColor}"/>` +
      `<path d="${rrect(
        margin * 0.4,
        margin * 0.4,
        inner - margin * 0.8,
        inner - margin * 0.8,
        [r * 0.7, r * 0.7, r * 0.7, r * 0.7],
      )}" fill="${design.transparent ? "none" : design.bg}"/>` +
      `<text x="${n(inner / 2)}" y="${n(
        inner + bandDepth * 0.68,
      )}" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-weight="700" font-size="${n(
        bandDepth * 0.58,
      )}" letter-spacing="${n(bandDepth * 0.06)}" fill="${
        design.bg
      }">${escapeXml(design.frameLabel)}</text>`;
  } else if (design.frame === "outline") {
    const r = Math.max(2, inner * 0.06);
    frameSvg =
      `<path d="${rrect(0.4, 0.4, inner - 0.8, units - 0.8, [r, r, r, r])}" fill="${
        design.transparent ? "none" : design.bg
      }" stroke="${design.frameColor}" stroke-width="0.8"/>` +
      `<text x="${n(inner / 2)}" y="${n(
        inner + bandDepth * 0.62,
      )}" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-weight="700" font-size="${n(
        bandDepth * 0.5,
      )}" letter-spacing="${n(bandDepth * 0.05)}" fill="${
        design.frameColor
      }">${escapeXml(design.frameLabel)}</text>`;
  }

  const background =
    design.frame === "none" && !design.transparent
      ? `<rect width="${n(units)}" height="${n(units)}" fill="${design.bg}"/>`
      : "";

  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" ` +
    `viewBox="0 0 ${n(inner)} ${n(units)}" width="${n(inner)}" height="${n(
      units,
    )}" shape-rendering="geometricPrecision">` +
    (defs ? `<defs>${defs}</defs>` : "") +
    background +
    frameSvg +
    `<path d="${body.join("")}" fill="${bodyFill}" fill-rule="evenodd"/>` +
    `<path d="${frames}" fill="${frameFill}" fill-rule="evenodd"/>` +
    `<path d="${balls}" fill="${ballFill}"/>` +
    logoSvg +
    `</svg>`;

  return { svg, units, modules: m.size };
}

/**
 * How much of the code the logo is covering, against what the chosen error
 * correction can lose and still decode. Anything over 1 is a code we expect
 * to fail, and the studio says so rather than letting someone print it.
 */
export function logoRisk(design: QrDesign): number {
  if (!design.logo) return 0;
  const budget = { L: 0.07, M: 0.15, Q: 0.25, H: 0.3 }[design.ecc];
  const area = Math.pow(Math.min(0.32, design.logo.scale), 2);
  return area / budget;
}

/* ------------------------------------------------------------------ *
 * Glyphs for the shape pickers
 * ------------------------------------------------------------------ */

/**
 * A tiny sample of one shape, for the buttons in the design panel. Drawn by
 * the same path helpers as the code itself, so what the button shows is
 * exactly what the option does.
 */
export function dotGlyph(style: DotStyle): string {
  /* A 3×3 block with a hole, so the neighbour-aware corners actually show. */
  const on = [
    [0, 0],
    [1, 0],
    [2, 0],
    [0, 1],
    [2, 1],
    [0, 2],
    [1, 2],
  ];
  const has = (x: number, y: number) => on.some(([a, b]) => a === x && b === y);
  const d = on
    .map(([x, y]) =>
      modulePath(x, y, style, has(x, y - 1), has(x, y + 1), has(x - 1, y), has(x + 1, y)),
    )
    .join("");
  return `<svg viewBox="-0.2 -0.2 3.4 3.4" fill="currentColor"><path d="${d}"/></svg>`;
}

export function eyeGlyph(frame: EyeFrameStyle, ball: EyeBallStyle): string {
  return (
    `<svg viewBox="-0.3 -0.3 7.6 7.6" fill="currentColor">` +
    `<path d="${eyeFramePath(0, 0, frame)}" fill-rule="evenodd"/>` +
    `<path d="${eyeBallPath(0, 0, ball)}"/>` +
    `</svg>`
  );
}

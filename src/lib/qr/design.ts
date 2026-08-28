/**
 * What a designed QR code looks like.
 *
 * Kept separate from the renderer so the studio, the presets and the export
 * pipeline all agree on one shape, and so a saved design is a plain object
 * that survives JSON.
 */

export type DotStyle =
  | "square"
  | "dots"
  | "rounded"
  | "extra-rounded"
  | "classy"
  | "diamond"
  | "vertical"
  | "horizontal";

export type EyeFrameStyle =
  | "square"
  | "rounded"
  | "extra-rounded"
  | "circle"
  | "leaf";

export type EyeBallStyle =
  | "square"
  | "rounded"
  | "circle"
  | "diamond"
  | "leaf";

export type Ecc = "L" | "M" | "Q" | "H";

export type Gradient = {
  kind: "linear" | "radial";
  from: string;
  to: string;
  /** Degrees, clockwise from left-to-right. Ignored by radial. */
  angle: number;
};

export type Frame = "none" | "band" | "outline";

export type Logo = {
  /** A data: URL. Logos never leave the browser, so nothing else works. */
  src: string;
  /** Width as a fraction of the code, 0.12–0.32. */
  scale: number;
  /** White pad behind the logo, in modules. */
  padding: number;
  /** Round the pad off rather than leaving it square. */
  rounded: boolean;
  /** Drop the modules underneath instead of covering them. */
  excavate: boolean;
};

export type QrDesign = {
  fg: string;
  bg: string;
  /** Transparent background — for placing the code over artwork. */
  transparent: boolean;
  gradient: Gradient | null;
  dot: DotStyle;
  eyeFrame: EyeFrameStyle;
  eyeBall: EyeBallStyle;
  /** null means "same as the body". */
  eyeFrameColor: string | null;
  eyeBallColor: string | null;
  /** Quiet zone, in modules. Four is the spec minimum. */
  margin: number;
  ecc: Ecc;
  logo: Logo | null;
  frame: Frame;
  frameLabel: string;
  frameColor: string;
};

export const defaultDesign: QrDesign = {
  fg: "#0a0a0a",
  bg: "#ffffff",
  transparent: false,
  gradient: null,
  dot: "square",
  eyeFrame: "square",
  eyeBall: "square",
  eyeFrameColor: null,
  eyeBallColor: null,
  margin: 4,
  ecc: "M",
  logo: null,
  frame: "none",
  frameLabel: "SCAN ME",
  frameColor: "#0a0a0a",
};

/**
 * Starting points, not a gallery. Each one is a combination we have checked
 * scans reliably — the loud ones raise error correction to pay for the
 * shapes they use.
 */
export const presets: { id: string; name: string; design: Partial<QrDesign> }[] =
  [
    {
      id: "classic",
      name: "Classic",
      design: { ...defaultDesign },
    },
    {
      id: "advorize",
      name: "Advorize",
      design: {
        fg: "#0a0a0a",
        bg: "#ffffff",
        dot: "rounded",
        eyeFrame: "extra-rounded",
        eyeBall: "rounded",
        eyeFrameColor: "#ff4f18",
        eyeBallColor: "#0a0a0a",
        ecc: "Q",
        gradient: null,
      },
    },
    {
      id: "dots",
      name: "Soft dots",
      design: {
        fg: "#111827",
        bg: "#ffffff",
        dot: "dots",
        eyeFrame: "circle",
        eyeBall: "circle",
        eyeFrameColor: null,
        eyeBallColor: null,
        ecc: "Q",
        gradient: null,
      },
    },
    {
      id: "sunset",
      name: "Sunset",
      design: {
        dot: "extra-rounded",
        eyeFrame: "extra-rounded",
        eyeBall: "rounded",
        bg: "#ffffff",
        eyeFrameColor: null,
        eyeBallColor: null,
        gradient: { kind: "linear", from: "#ff4f18", to: "#b91c1c", angle: 45 },
        ecc: "Q",
      },
    },
    {
      id: "midnight",
      name: "Midnight",
      design: {
        fg: "#f4f5f7",
        bg: "#0b0d10",
        dot: "classy",
        eyeFrame: "leaf",
        eyeBall: "leaf",
        eyeFrameColor: "#ff5f2e",
        eyeBallColor: "#f4f5f7",
        gradient: null,
        ecc: "Q",
      },
    },
    {
      id: "ocean",
      name: "Ocean",
      design: {
        bg: "#ffffff",
        dot: "dots",
        eyeFrame: "rounded",
        eyeBall: "circle",
        eyeFrameColor: null,
        eyeBallColor: null,
        gradient: { kind: "radial", from: "#0ea5e9", to: "#1e3a8a", angle: 0 },
        ecc: "Q",
      },
    },
    {
      id: "mono-diamond",
      name: "Diamond",
      design: {
        fg: "#0a0a0a",
        bg: "#ffffff",
        dot: "diamond",
        eyeFrame: "square",
        eyeBall: "diamond",
        eyeFrameColor: null,
        eyeBallColor: null,
        gradient: null,
        ecc: "H",
      },
    },
    {
      id: "bars",
      name: "Bars",
      design: {
        fg: "#0a0a0a",
        bg: "#ffffff",
        dot: "vertical",
        eyeFrame: "rounded",
        eyeBall: "rounded",
        eyeFrameColor: null,
        eyeBallColor: null,
        gradient: null,
        ecc: "Q",
      },
    },
  ];

/**
 * Saving the code.
 *
 * Everything is derived from the one SVG string the renderer produced, so a
 * downloaded PNG is the preview, at a different resolution — never a second
 * drawing that could drift from it.
 */

export type Format = "svg" | "png" | "jpg" | "webp";

const download = (blob: Blob, filename: string) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  /* Revoked on the next tick — Safari cancels the download if the URL dies
     in the same frame as the click. */
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

/**
 * Rasterises the SVG through an <img>. The logo is already a data: URL and
 * the fonts in the caption band are drawn as text, so the canvas never
 * becomes tainted and toBlob keeps working.
 */
async function raster(
  svg: string,
  size: number,
  type: string,
  background: string | null,
): Promise<Blob> {
  const img = new Image();
  img.decoding = "sync";
  const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error("The code could not be rasterised."));
    img.src = url;
  });

  /* The SVG viewBox is square in width but taller when a caption band is on,
     so the canvas follows the image's own ratio rather than assuming 1:1. */
  const ratio = img.height / img.width || 1;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = Math.round(size * ratio);

  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("This browser cannot render to a canvas.");

  /* JPEG has no alpha: without this a transparent code comes out black. */
  if (background) {
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) =>
        blob ? resolve(blob) : reject(new Error("The export could not be encoded.")),
      type,
      0.95,
    );
  });
}

export async function saveQr({
  svg,
  format,
  size,
  filename,
  background,
}: {
  svg: string;
  format: Format;
  /** Pixel width of the raster formats. Ignored by SVG, which is infinite. */
  size: number;
  filename: string;
  background: string;
}) {
  if (format === "svg") {
    download(new Blob([svg], { type: "image/svg+xml;charset=utf-8" }), `${filename}.svg`);
    return;
  }

  const mime =
    format === "png" ? "image/png" : format === "jpg" ? "image/jpeg" : "image/webp";

  /* Only JPEG genuinely needs a matte; PNG and WebP keep their alpha. */
  const blob = await raster(svg, size, mime, format === "jpg" ? background : null);
  download(blob, `${filename}.${format}`);
}

/** Same rasterisation, handed to the clipboard instead of a file. */
export async function copyQrToClipboard(svg: string, size: number) {
  if (!navigator.clipboard || typeof ClipboardItem === "undefined") {
    throw new Error("This browser cannot copy images to the clipboard.");
  }
  const blob = await raster(svg, size, "image/png", null);
  await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
}

/** A filename that says what the code is without needing to be opened. */
export const filenameFor = (typeId: string) =>
  `advorize-${typeId}-qr-${new Date().toISOString().slice(0, 10)}`;

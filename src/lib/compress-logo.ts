const ALLOWED_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);

export const MAX_LOGO_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB user upload cap
export const TARGET_LOGO_BYTES = 240 * 1024; // Leave headroom under server 256 KB cap
const MAX_LOGO_DIMENSION_PX = 256;

function loadImageElement(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Unable to decode this image file. Please try another PNG, JPEG, or WebP."));
    };
    img.src = objectUrl;
  });
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality?: number,
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

/**
 * Resizes and compresses a user-uploaded logo (up to 5 MB) in the browser
 * to a crisp <= 256x256px WebP/PNG/JPEG under 256 KB before sending to the server.
 * The server still performs strict MIME, size, and magic-byte validation.
 */
export async function compressLogoForUpload(file: File): Promise<File> {
  if (!ALLOWED_TYPES.has(file.type)) {
    throw new Error(
      "Unsupported file type. Upload a PNG, JPEG, or WebP logo (SVG is not permitted).",
    );
  }

  if (file.size === 0) {
    throw new Error("Selected logo file is empty.");
  }

  if (file.size > MAX_LOGO_UPLOAD_BYTES) {
    throw new Error("Logo file exceeds the 5 MB upload limit.");
  }

  // Already small enough and well-sized for inline widget delivery
  if (file.size <= 64 * 1024) {
    return file;
  }

  const img = await loadImageElement(file);
  const srcWidth = img.naturalWidth || img.width;
  const srcHeight = img.naturalHeight || img.height;

  if (!srcWidth || !srcHeight) {
    throw new Error("Unable to read image dimensions.");
  }

  const scale = Math.min(
    1,
    MAX_LOGO_DIMENSION_PX / Math.max(srcWidth, srcHeight),
  );
  const targetWidth = Math.max(1, Math.round(srcWidth * scale));
  const targetHeight = Math.max(1, Math.round(srcHeight * scale));

  const canvas = document.createElement("canvas");
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    if (file.size <= TARGET_LOGO_BYTES) return file;
    throw new Error("Browser image compression is unavailable. Please upload a file under 256 KB.");
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

  // Prefer WebP (preserves transparency with tiny file sizes), then PNG/JPEG fallbacks
  const qualitySteps = [0.88, 0.78, 0.66, 0.54, 0.42];
  for (const quality of qualitySteps) {
    const webpBlob = await canvasToBlob(canvas, "image/webp", quality);
    if (
      webpBlob &&
      webpBlob.type === "image/webp" &&
      webpBlob.size <= TARGET_LOGO_BYTES
    ) {
      return new File([webpBlob], "logo.webp", { type: "image/webp" });
    }
  }

  // Fallback for browsers without WebP encoding support
  const pngBlob = await canvasToBlob(canvas, "image/png");
  if (pngBlob && pngBlob.size <= TARGET_LOGO_BYTES) {
    return new File([pngBlob], "logo.png", { type: "image/png" });
  }

  for (const quality of qualitySteps) {
    const jpegBlob = await canvasToBlob(canvas, "image/jpeg", quality);
    if (jpegBlob && jpegBlob.size <= TARGET_LOGO_BYTES) {
      return new File([jpegBlob], "logo.jpg", { type: "image/jpeg" });
    }
  }

  throw new Error(
    "Could not compress this logo under 256 KB. Please try a simpler or smaller image.",
  );
}

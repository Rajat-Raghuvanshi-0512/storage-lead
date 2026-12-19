export const MAX_LOGO_BYTES = 256 * 1024; // 256 KB strict limit
export const ALLOWED_LOGO_MIME_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
] as const;

export type AllowedLogoMimeType = (typeof ALLOWED_LOGO_MIME_TYPES)[number];

/**
 * Validates uploaded widget logo binaries using strict MIME allowlist, size cap,
 * and magic-byte signature verification. Explicitly blocks SVG/HTML to prevent XSS.
 */
export function validateLogoBinary(params: {
  mimeType: string;
  bytes: Uint8Array;
}): { ok: true; mimeType: AllowedLogoMimeType; dataUrl: string } | { ok: false; error: string } {
  const { mimeType, bytes } = params;

  if (
    !ALLOWED_LOGO_MIME_TYPES.includes(mimeType as AllowedLogoMimeType)
  ) {
    return {
      ok: false,
      error:
        "Unsupported file type. Upload a PNG, JPEG, or WebP logo (SVG is not permitted).",
    };
  }

  if (bytes.byteLength === 0) {
    return { ok: false, error: "Uploaded file is empty." };
  }

  if (bytes.byteLength > MAX_LOGO_BYTES) {
    return {
      ok: false,
      error: "Logo file is too large. Maximum allowed size is 256 KB.",
    };
  }

  // Magic-byte verification so renamed HTML/SVG/scripts cannot spoof an image MIME type
  const isPng =
    bytes.byteLength >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47;

  const isJpeg =
    bytes.byteLength >= 3 &&
    bytes[0] === 0xff &&
    bytes[1] === 0xd8 &&
    bytes[2] === 0xff;

  const isWebp =
    bytes.byteLength >= 12 &&
    bytes[0] === 0x52 && // R
    bytes[1] === 0x49 && // I
    bytes[2] === 0x46 && // F
    bytes[3] === 0x46 && // F
    bytes[8] === 0x57 && // W
    bytes[9] === 0x45 && // E
    bytes[10] === 0x42 && // B
    bytes[11] === 0x50; // P

  const matchesDeclared =
    (mimeType === "image/png" && isPng) ||
    (mimeType === "image/jpeg" && isJpeg) ||
    (mimeType === "image/webp" && isWebp);

  if (!matchesDeclared) {
    return {
      ok: false,
      error: "File contents do not match a valid PNG, JPEG, or WebP image.",
    };
  }

  const base64 = Buffer.from(bytes).toString("base64");
  return {
    ok: true,
    mimeType: mimeType as AllowedLogoMimeType,
    dataUrl: `data:${mimeType};base64,${base64}`,
  };
}

import { z } from "zod";
import { hexColorSchema } from "@/domain/tenant/types";

const HTML_TAG_PATTERN = /[<>]/;

/**
 * Normalizes a website origin (protocol + host + optional non-default port).
 * Accepts only http: and https: schemes; rejects wildcards, paths, or script schemes.
 */
export function normalizeOrigin(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.includes("*")) return null;

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    if (!parsed.hostname) return null;
    return parsed.origin.toLowerCase();
  } catch {
    return null;
  }
}

export const allowedOriginSchema = z
  .string()
  .trim()
  .max(255)
  .transform((value) => normalizeOrigin(value))
  .refine((value): value is string => value !== null, {
    message:
      "Each allowed domain must be a valid http:// or https:// origin without wildcards (e.g. https://example-storage.co.uk).",
  });

export const widgetUpdateInputSchema = z
  .object({
    assistantName: z
      .string()
      .trim()
      .min(2, "Assistant name must be at least 2 characters.")
      .max(80, "Assistant name must be 80 characters or fewer.")
      .refine((v) => !HTML_TAG_PATTERN.test(v), {
        message: "Assistant name cannot contain HTML tags.",
      })
      .optional(),
    welcomeMessage: z
      .string()
      .trim()
      .min(5, "Welcome message must be at least 5 characters.")
      .max(400, "Welcome message must be 400 characters or fewer.")
      .refine((v) => !HTML_TAG_PATTERN.test(v), {
        message: "Welcome message cannot contain HTML tags.",
      })
      .optional(),
    suggestedQuestions: z
      .array(
        z
          .string()
          .trim()
          .min(3)
          .max(160)
          .refine((v) => !HTML_TAG_PATTERN.test(v), {
            message: "Suggested questions cannot contain HTML tags.",
          }),
      )
      .max(6, "You can configure up to 6 suggested questions.")
      .optional(),
    primaryColor: hexColorSchema.optional(),
    logoUrl: z
      .string()
      .trim()
      .max(350_000)
      .nullable()
      .optional()
      .refine(
        (value) => {
          if (!value) return true;
          if (
            value.startsWith("data:image/png;base64,") ||
            value.startsWith("data:image/jpeg;base64,") ||
            value.startsWith("data:image/webp;base64,")
          ) {
            return true;
          }
          try {
            const parsed = new URL(value);
            return parsed.protocol === "https:" || parsed.protocol === "http:";
          } catch {
            return false;
          }
        },
        {
          message:
            "Logo must be a valid https:// image URL or an uploaded PNG, JPEG, or WebP image.",
        },
      ),
    allowedOrigins: z
      .array(allowedOriginSchema)
      .max(20, "Up to 20 allowed origins can be configured per widget.")
      .transform((origins) => Array.from(new Set(origins)))
      .optional(),
    isActive: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "Provide at least one widget setting to update.",
  });

export type WidgetUpdateInput = z.infer<typeof widgetUpdateInputSchema>;

/**
 * Computes WCAG 2.1 relative contrast ratio between two 6-digit hex colours.
 */
export function getHexContrastRatio(hexA: string, hexB: string): number {
  const luminance = (hex: string) => {
    const clean = hex.replace("#", "");
    const channels = [0, 2, 4].map((offset) => {
      const value = Number.parseInt(clean.slice(offset, offset + 2), 16) / 255;
      return value <= 0.03928
        ? value / 12.92
        : Math.pow((value + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * channels[0]! + 0.7152 * channels[1]! + 0.0722 * channels[2]!;
  };

  const l1 = luminance(hexA);
  const l2 = luminance(hexB);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return Number(((lighter + 0.05) / (darker + 0.05)).toFixed(2));
}

export function getAccessibleForegroundForHex(bgHex: string): "#FFFFFF" | "#182C46" {
  const whiteRatio = getHexContrastRatio(bgHex, "#FFFFFF");
  const navyRatio = getHexContrastRatio(bgHex, "#182C46");
  return whiteRatio >= navyRatio ? "#FFFFFF" : "#182C46";
}

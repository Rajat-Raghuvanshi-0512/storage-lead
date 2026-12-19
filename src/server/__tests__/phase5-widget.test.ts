import { describe, expect, it } from "vitest";
import {
  getAccessibleForegroundForHex,
  getHexContrastRatio,
  normalizeOrigin,
  widgetUpdateInputSchema,
} from "@/domain/widget/schema";
import { validateLogoBinary } from "@/server/security/logo-upload";
import {
  buildFrameAncestorsCsp,
  buildWidgetCorsHeaders,
  checkWidgetOrigin,
} from "@/server/security/origins";
import { checkRateLimit } from "@/server/security/rate-limit";

describe("Phase 5 origin allowlist and CSP frame-ancestors security", () => {
  it("normalizes valid http/https origins and rejects wildcards or script schemes", () => {
    expect(normalizeOrigin("https://Example-Storage.co.uk/units")).toBe(
      "https://example-storage.co.uk",
    );
    expect(normalizeOrigin("http://localhost:4100/test.html")).toBe(
      "http://localhost:4100",
    );
    expect(normalizeOrigin("https://*.example.com")).toBeNull();
    expect(normalizeOrigin("*")).toBeNull();
    expect(normalizeOrigin("javascript:alert(1)")).toBeNull();
  });

  it("allows configured customer origins and rejects unauthorised external origins", () => {
    const allowedOrigins = ["https://harbourside-storage.co.uk"];
    const appOrigin = "https://app.storagelead.example";

    expect(
      checkWidgetOrigin({
        originHeader: "https://harbourside-storage.co.uk",
        refererHeader: null,
        allowedOrigins,
        appOrigin,
      }).allowed,
    ).toBe(true);

    // Same-origin iframe preview is always permitted
    expect(
      checkWidgetOrigin({
        originHeader: "https://app.storagelead.example",
        refererHeader: null,
        allowedOrigins,
        appOrigin,
      }).allowed,
    ).toBe(true);

    // Unlisted external site MUST be rejected
    const blocked = checkWidgetOrigin({
      originHeader: "https://unauthorised-site.example",
      refererHeader: null,
      allowedOrigins,
      appOrigin,
    });
    expect(blocked.allowed).toBe(false);

    // Disallowed hostOrigin query parameter MUST be rejected even on same-origin iframe call
    const blockedHostParam = checkWidgetOrigin({
      originHeader: "https://app.storagelead.example",
      refererHeader: null,
      hostOriginParam: "https://unauthorised-site.example",
      allowedOrigins,
      appOrigin,
    });
    expect(blockedHostParam.allowed).toBe(false);
  });

  it("builds strict frame-ancestors CSP and exact-origin CORS headers (never '*')", () => {
    const csp = buildFrameAncestorsCsp(
      ["https://client-a.co.uk", "https://*.bad.example"],
      "http://localhost:3000",
    );
    expect(csp).toBe(
      "frame-ancestors 'self' http://localhost:3000 https://client-a.co.uk;",
    );

    const corsAllowed = buildWidgetCorsHeaders("https://client-a.co.uk", true);
    expect(corsAllowed["Access-Control-Allow-Origin"]).toBe(
      "https://client-a.co.uk",
    );

    const corsDenied = buildWidgetCorsHeaders("https://evil.example", false);
    expect(corsDenied["Access-Control-Allow-Origin"]).toBeUndefined();
  });
});

describe("Phase 5 rate limiting, logo validation, and branding safety", () => {
  it("enforces sliding-window rate limits cleanly", () => {
    const store = new Map();
    const baseTime = 1_700_000_000_000;

    expect(
      checkRateLimit({
        key: "k1",
        maxRequests: 2,
        windowMs: 60_000,
        nowMs: baseTime,
        store,
      }).allowed,
    ).toBe(true);

    expect(
      checkRateLimit({
        key: "k1",
        maxRequests: 2,
        windowMs: 60_000,
        nowMs: baseTime + 1_000,
        store,
      }).allowed,
    ).toBe(true);

    const third = checkRateLimit({
      key: "k1",
      maxRequests: 2,
      windowMs: 60_000,
      nowMs: baseTime + 2_000,
      store,
    });
    expect(third.allowed).toBe(false);
    expect(third.retryAfterSeconds).toBeGreaterThan(0);

    // Allowed again after window slides past
    expect(
      checkRateLimit({
        key: "k1",
        maxRequests: 2,
        windowMs: 60_000,
        nowMs: baseTime + 61_000,
        store,
      }).allowed,
    ).toBe(true);
  });

  it("accepts valid PNG logos and rejects SVG, spoofed binaries, and oversized uploads", () => {
    const validPng = new Uint8Array([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00,
    ]);
    const ok = validateLogoBinary({ mimeType: "image/png", bytes: validPng });
    expect(ok.ok).toBe(true);

    // SVG must be rejected (XSS vector)
    const svg = new TextEncoder().encode("<svg onload='alert(1)'></svg>");
    const rejectedSvg = validateLogoBinary({
      mimeType: "image/svg+xml",
      bytes: svg,
    });
    expect(rejectedSvg.ok).toBe(false);

    // HTML spoofed as image/png must fail magic-byte signature verification
    const spoofed = new TextEncoder().encode("<script>alert(1)</script>");
    const rejectedSpoof = validateLogoBinary({
      mimeType: "image/png",
      bytes: spoofed,
    });
    expect(rejectedSpoof.ok).toBe(false);

    // Oversized > 256 KB must fail
    const oversized = new Uint8Array(260 * 1024);
    oversized.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    expect(
      validateLogoBinary({ mimeType: "image/png", bytes: oversized }).ok,
    ).toBe(false);
  });

  it("blocks HTML/CSS injection in widget branding and computes accessible foregrounds", () => {
    expect(
      widgetUpdateInputSchema.safeParse({
        assistantName: "<script>alert(1)</script>",
      }).success,
    ).toBe(false);

    expect(
      widgetUpdateInputSchema.safeParse({
        primaryColor: "#3878EE; color: red",
      }).success,
    ).toBe(false);

    expect(
      widgetUpdateInputSchema.safeParse({
        assistantName: "Harbourside Assistant",
        primaryColor: "#3878EE",
        allowedOrigins: ["https://harbourside-storage.co.uk/path"],
      }).success,
    ).toBe(true);

    expect(getAccessibleForegroundForHex("#182C46")).toBe("#FFFFFF");
    expect(getAccessibleForegroundForHex("#F18B55")).toBe("#182C46");
    expect(getHexContrastRatio("#182C46", "#FFFFFF")).toBeGreaterThan(10);
  });
});

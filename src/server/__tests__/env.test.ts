import { describe, expect, it } from "vitest";
import {
  getAiRuntimeMode,
  getEmailRuntimeMode,
  isSupabaseAdminConfigured,
  isSupabaseConfigured,
  parseServerEnv,
} from "@/server/env";

describe("server env parsing and runtime modes", () => {
  it("defaults to deterministic_demo AI mode and dev_log email mode when keys are unset", () => {
    const emptyEnv = {};

    expect(getAiRuntimeMode(emptyEnv)).toBe("deterministic_demo");
    expect(getEmailRuntimeMode(emptyEnv)).toBe("dev_log");
    expect(isSupabaseConfigured(emptyEnv)).toBe(false);
    expect(isSupabaseAdminConfigured(emptyEnv)).toBe(false);

    const parsed = parseServerEnv(emptyEnv);
    expect(parsed.OPENAI_MODEL).toBe("gpt-4.1-mini");
    expect(parsed.NEXT_PUBLIC_APP_URL).toBe("http://localhost:3000");
  });

  it("switches to live_openai and resend modes when provider keys are present", () => {
    const configuredEnv = {
      OPENAI_API_KEY: "sk-test-placeholder",
      OPENAI_MODEL: "gpt-4.1-mini",
      RESEND_API_KEY: "re-test-placeholder",
      NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
      NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon-placeholder",
      SUPABASE_SERVICE_ROLE_KEY: "service-role-placeholder",
    };

    expect(getAiRuntimeMode(configuredEnv)).toBe("live_openai");
    expect(getEmailRuntimeMode(configuredEnv)).toBe("resend");
    expect(isSupabaseConfigured(configuredEnv)).toBe(true);
    expect(isSupabaseAdminConfigured(configuredEnv)).toBe(true);
  });

  it("rejects malformed Supabase URLs", () => {
    expect(() =>
      parseServerEnv({ NEXT_PUBLIC_SUPABASE_URL: "not-a-url" }),
    ).toThrow();
  });
});

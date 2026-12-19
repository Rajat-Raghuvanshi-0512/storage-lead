import "server-only";
import { z } from "zod";

const emptyToUndefined = (value: string | undefined) => {
  if (!value) return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
};

const optionalUrl = z
  .string()
  .optional()
  .transform(emptyToUndefined)
  .pipe(z.url().optional());

const optionalNonEmpty = z.string().optional().transform(emptyToUndefined);

const serverEnvSchema = z.object({
  NEXT_PUBLIC_APP_URL: optionalUrl.default("http://localhost:3000"),
  WIDGET_BASE_URL: optionalUrl,
  NEXT_PUBLIC_SUPABASE_URL: optionalUrl,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: optionalNonEmpty,
  SUPABASE_SERVICE_ROLE_KEY: optionalNonEmpty,
  OPENAI_API_KEY: optionalNonEmpty,
  OPENAI_MODEL: optionalNonEmpty.default("gpt-4.1-mini"),
  RESEND_API_KEY: optionalNonEmpty,
  EMAIL_FROM: optionalNonEmpty.default("notifications@example.com"),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

export type AiRuntimeMode = "live_openai" | "deterministic_demo";
export type EmailRuntimeMode = "resend" | "dev_log";

export function parseServerEnv(
  source: Record<string, string | undefined> = process.env,
): ServerEnv {
  return serverEnvSchema.parse({
    NEXT_PUBLIC_APP_URL: source.NEXT_PUBLIC_APP_URL,
    WIDGET_BASE_URL: source.WIDGET_BASE_URL,
    NEXT_PUBLIC_SUPABASE_URL: source.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: source.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    SUPABASE_SERVICE_ROLE_KEY: source.SUPABASE_SERVICE_ROLE_KEY,
    OPENAI_API_KEY: source.OPENAI_API_KEY,
    OPENAI_MODEL: source.OPENAI_MODEL,
    RESEND_API_KEY: source.RESEND_API_KEY,
    EMAIL_FROM: source.EMAIL_FROM,
  });
}

export function getServerEnv(): ServerEnv {
  return parseServerEnv(process.env);
}

export function getAiRuntimeMode(
  source: Record<string, string | undefined> = process.env,
): AiRuntimeMode {
  const env = parseServerEnv(source);
  return env.OPENAI_API_KEY ? "live_openai" : "deterministic_demo";
}

export function getEmailRuntimeMode(
  source: Record<string, string | undefined> = process.env,
): EmailRuntimeMode {
  const env = parseServerEnv(source);
  return env.RESEND_API_KEY ? "resend" : "dev_log";
}

export function isSupabaseConfigured(
  source: Record<string, string | undefined> = process.env,
): boolean {
  const env = parseServerEnv(source);
  return Boolean(
    env.NEXT_PUBLIC_SUPABASE_URL && env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
}

export function isSupabaseAdminConfigured(
  source: Record<string, string | undefined> = process.env,
): boolean {
  const env = parseServerEnv(source);
  return Boolean(
    env.NEXT_PUBLIC_SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY,
  );
}

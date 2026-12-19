import "server-only";
import { createClient } from "@supabase/supabase-js";
import { getServerEnv } from "@/server/env";

/**
 * Privileged server-only Supabase client using SUPABASE_SERVICE_ROLE_KEY.
 *
 * SECURITY RULE:
 * - Never import this into client components or expose credentials to the browser.
 * - Use sparingly and only for server-resolved public widget operations or trusted system jobs
 *   where explicit server-side tenant checks are enforced in application code.
 */
export function createSupabaseAdminClient() {
  const env = getServerEnv();

  if (!env.NEXT_PUBLIC_SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error(
      "Supabase admin client is not configured. Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.",
    );
  }

  return createClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.SUPABASE_SERVICE_ROLE_KEY,
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    },
  );
}

import "server-only";
import { isSupabaseAdminConfigured } from "@/server/env";
import { LocalDemoRepository } from "@/server/repository/local-repository";
import { SupabaseRepository } from "@/server/repository/supabase-repository";
import type { AppRepository } from "@/server/repository/types";

const globalForDemoRepo = globalThis as unknown as {
  __storageLeadLocalRepo?: LocalDemoRepository;
  __storageLeadSupabaseRepo?: SupabaseRepository;
};

/**
 * Returns SupabaseRepository when SUPABASE_SERVICE_ROLE_KEY + NEXT_PUBLIC_SUPABASE_URL
 * are configured, otherwise returns a singleton LocalDemoRepository so local dev and
 * tests work cleanly before Supabase env vars are populated.
 */
export function getRepository(): AppRepository {
  if (isSupabaseAdminConfigured()) {
    if (!globalForDemoRepo.__storageLeadSupabaseRepo) {
      globalForDemoRepo.__storageLeadSupabaseRepo = new SupabaseRepository();
    }
    return globalForDemoRepo.__storageLeadSupabaseRepo;
  }

  if (!globalForDemoRepo.__storageLeadLocalRepo) {
    globalForDemoRepo.__storageLeadLocalRepo = new LocalDemoRepository();
  }
  return globalForDemoRepo.__storageLeadLocalRepo;
}

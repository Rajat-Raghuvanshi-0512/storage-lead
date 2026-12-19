import "server-only";
import type { AgencyRole, BusinessRole } from "@/domain/auth/schema";
import type {
  AgencyMembershipContext,
  AuthContext,
  BusinessMembershipContext,
} from "@/server/auth/permissions";
import { isSupabaseConfigured } from "@/server/env";
import { ServiceHttpError } from "@/server/services/widget-chat";
import { createSupabaseServerClient } from "@/server/supabase/server";

/**
 * Resolves the authenticated Supabase user and their agency + business memberships
 * using the request-scoped user Supabase client (enforcing PostgreSQL RLS).
 */
export async function getAuthContext(): Promise<AuthContext | null> {
  if (!isSupabaseConfigured()) return null;

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) return null;

  const [profileRes, agencyMemRes, businessMemRes] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, email, full_name, is_platform_admin")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("agency_memberships")
      .select("agency_id, role, agencies!inner(name, slug)")
      .eq("user_id", user.id),
    supabase
      .from("business_memberships")
      .select("agency_id, business_id, role, businesses!inner(name, archived_at)")
      .eq("user_id", user.id),
  ]);

  const agencyMemberships: AgencyMembershipContext[] = (
    agencyMemRes.data ?? []
  ).map((row) => {
    const rel = row.agencies as
      | { name?: string; slug?: string }
      | Array<{ name?: string; slug?: string }>
      | null;
    const info = Array.isArray(rel) ? rel[0] : rel;
    return {
      agencyId: String(row.agency_id),
      agencyName: String(info?.name ?? "Agency"),
      agencySlug: String(info?.slug ?? ""),
      role: String(row.role) as AgencyRole,
    };
  });

  const businessMemberships: BusinessMembershipContext[] = (
    businessMemRes.data ?? []
  )
    .filter((row) => {
      const rel = row.businesses as
        | { archived_at?: string | null }
        | Array<{ archived_at?: string | null }>
        | null;
      const info = Array.isArray(rel) ? rel[0] : rel;
      return !info?.archived_at;
    })
    .map((row) => {
      const rel = row.businesses as
        | { name?: string }
        | Array<{ name?: string }>
        | null;
      const info = Array.isArray(rel) ? rel[0] : rel;
      return {
        agencyId: String(row.agency_id),
        businessId: String(row.business_id),
        businessName: String(info?.name ?? "Storage Business"),
        role: String(row.role) as BusinessRole,
      };
    });

  return {
    userId: user.id,
    email: String(profileRes.data?.email ?? user.email ?? "").toLowerCase(),
    fullName: profileRes.data?.full_name
      ? String(profileRes.data.full_name)
      : null,
    isPlatformAdmin: Boolean(profileRes.data?.is_platform_admin),
    agencyMemberships,
    businessMemberships,
  };
}

export async function requireAuthContext(): Promise<AuthContext> {
  const ctx = await getAuthContext();
  if (!ctx) {
    throw new ServiceHttpError(401, "Authentication required. Please sign in.");
  }
  return ctx;
}

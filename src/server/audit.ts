import "server-only";
import { isSupabaseAdminConfigured } from "@/server/env";
import { createSupabaseAdminClient } from "@/server/supabase/admin";

export interface AuditLogInput {
  actorUserId: string | null;
  agencyId?: string | null;
  businessId?: string | null;
  action: string;
  targetType: string;
  targetId?: string | null;
  metadata?: Record<string, unknown>;
}

/**
 * Records an immutable audit trail entry for sensitive administrative,
 * membership, business configuration, and export operations.
 * Avoid passing raw PII or secrets in `metadata`.
 */
export async function writeAuditLog(input: AuditLogInput): Promise<void> {
  if (!isSupabaseAdminConfigured()) return;

  try {
    const admin = createSupabaseAdminClient();
    await admin.from("audit_logs").insert({
      actor_user_id: input.actorUserId,
      agency_id: input.agencyId ?? null,
      business_id: input.businessId ?? null,
      action: input.action,
      target_type: input.targetType,
      target_id: input.targetId ?? null,
      metadata: input.metadata ?? {},
    });
  } catch {
    // Audit logging failures should never crash user-facing mutations silently without server visibility
    console.error(
      JSON.stringify({
        event: "audit_log_write_failed",
        action: input.action,
        targetType: input.targetType,
      }),
    );
  }
}

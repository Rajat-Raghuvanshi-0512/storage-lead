import type { AgencyRole, BusinessRole } from "@/domain/auth/schema";
import { ServiceHttpError } from "@/server/services/widget-chat";

export interface AgencyMembershipContext {
  agencyId: string;
  agencyName: string;
  agencySlug: string;
  role: AgencyRole;
}

export interface BusinessMembershipContext {
  agencyId: string;
  businessId: string;
  businessName: string;
  role: BusinessRole;
}

export interface AuthContext {
  userId: string;
  email: string;
  fullName: string | null;
  isPlatformAdmin: boolean;
  agencyMemberships: AgencyMembershipContext[];
  businessMemberships: BusinessMembershipContext[];
}

export interface BusinessOwnershipTarget {
  id: string;
  agencyId: string;
}

export function canAccessAgency(ctx: AuthContext, agencyId: string): boolean {
  if (ctx.isPlatformAdmin) return true;
  return ctx.agencyMemberships.some((m) => m.agencyId === agencyId);
}

export function canManageAgency(ctx: AuthContext, agencyId: string): boolean {
  if (ctx.isPlatformAdmin) return true;
  return ctx.agencyMemberships.some(
    (m) =>
      m.agencyId === agencyId &&
      (m.role === "agency_owner" || m.role === "agency_admin"),
  );
}

export function canAccessBusiness(
  ctx: AuthContext,
  business: BusinessOwnershipTarget,
): boolean {
  if (ctx.isPlatformAdmin) return true;
  if (ctx.agencyMemberships.some((m) => m.agencyId === business.agencyId)) {
    return true;
  }
  return ctx.businessMemberships.some((m) => m.businessId === business.id);
}

/**
 * Agency members (for their own agency) and `business_admin` (for their own business)
 * can manage locations, knowledge sources, notifications, and settings.
 * `business_staff` has restricted access (view/update leads & conversations only).
 */
export function canManageBusiness(
  ctx: AuthContext,
  business: BusinessOwnershipTarget,
): boolean {
  if (ctx.isPlatformAdmin) return true;
  if (ctx.agencyMemberships.some((m) => m.agencyId === business.agencyId)) {
    return true;
  }
  return ctx.businessMemberships.some(
    (m) => m.businessId === business.id && m.role === "business_admin",
  );
}

export function canManageBusinessTeam(
  ctx: AuthContext,
  business: BusinessOwnershipTarget,
): boolean {
  if (ctx.isPlatformAdmin) return true;
  if (canManageAgency(ctx, business.agencyId)) return true;
  return ctx.businessMemberships.some(
    (m) => m.businessId === business.id && m.role === "business_admin",
  );
}

export function assertCanAccessAgency(ctx: AuthContext, agencyId: string) {
  if (!canAccessAgency(ctx, agencyId)) {
    throw new ServiceHttpError(
      403,
      "You do not have access to this agency workspace.",
    );
  }
}

export function assertCanManageAgency(ctx: AuthContext, agencyId: string) {
  if (!canManageAgency(ctx, agencyId)) {
    throw new ServiceHttpError(
      403,
      "Agency owner or admin permissions are required for this action.",
    );
  }
}

export function assertCanAccessBusiness(
  ctx: AuthContext,
  business: BusinessOwnershipTarget,
) {
  if (!canAccessBusiness(ctx, business)) {
    throw new ServiceHttpError(
      403,
      "You do not have access to this storage business.",
    );
  }
}

export function assertCanManageBusiness(
  ctx: AuthContext,
  business: BusinessOwnershipTarget,
) {
  if (!canManageBusiness(ctx, business)) {
    throw new ServiceHttpError(
      403,
      "Administrator permissions for this business are required.",
    );
  }
}

export function getDefaultHomeRoute(ctx: AuthContext): string {
  if (ctx.agencyMemberships.length > 0) {
    return "/agency";
  }
  if (ctx.businessMemberships.length > 0) {
    return `/portal/${ctx.businessMemberships[0]!.businessId}`;
  }
  return "/portal";
}

export function validateInvitationAcceptance(params: {
  invitation: {
    email: string;
    acceptedAt: string | null;
    expiresAt: string;
  };
  actorEmail: string;
  now?: Date;
}) {
  const { invitation, actorEmail, now = new Date() } = params;

  if (invitation.acceptedAt) {
    throw new ServiceHttpError(410, "This invitation has already been used.");
  }
  if (new Date(invitation.expiresAt).getTime() < now.getTime()) {
    throw new ServiceHttpError(410, "This invitation has expired.");
  }
  if (invitation.email.trim().toLowerCase() !== actorEmail.trim().toLowerCase()) {
    throw new ServiceHttpError(
      403,
      "This invitation was issued for a different email address.",
    );
  }
}

import { describe, expect, it } from "vitest";
import { createInvitationInputSchema } from "@/domain/auth/schema";
import {
  assertCanAccessAgency,
  assertCanAccessBusiness,
  assertCanManageAgency,
  assertCanManageBusiness,
  canAccessAgency,
  canAccessBusiness,
  canManageBusiness,
  canManageBusinessTeam,
  getDefaultHomeRoute,
  validateInvitationAcceptance,
  type AuthContext,
} from "@/server/auth/permissions";

const AGENCY_A = "11111111-1111-4111-8111-111111111111";
const AGENCY_B = "22222222-2222-4222-8222-222222222222";
const BIZ_A1 = { id: "33333333-3333-4333-8333-333333333331", agencyId: AGENCY_A };
const BIZ_A2 = { id: "33333333-3333-4333-8333-333333333332", agencyId: AGENCY_A };
const BIZ_B1 = { id: "44444444-4444-4444-8444-444444444441", agencyId: AGENCY_B };

const agencyAOwner: AuthContext = {
  userId: "aaaa0001-0000-4000-8000-000000000001",
  email: "owner@agency-a.example",
  fullName: "Agency A Owner",
  isPlatformAdmin: false,
  agencyMemberships: [
    {
      agencyId: AGENCY_A,
      agencyName: "Agency A",
      agencySlug: "agency-a",
      role: "agency_owner",
    },
  ],
  businessMemberships: [],
};

const agencyAMember: AuthContext = {
  ...agencyAOwner,
  userId: "aaaa0002-0000-4000-8000-000000000002",
  email: "staff@agency-a.example",
  agencyMemberships: [
    {
      agencyId: AGENCY_A,
      agencyName: "Agency A",
      agencySlug: "agency-a",
      role: "agency_member",
    },
  ],
};

const operatorA1Admin: AuthContext = {
  userId: "bbbb0001-0000-4000-8000-000000000001",
  email: "admin@biz-a1.example",
  fullName: "Biz A1 Admin",
  isPlatformAdmin: false,
  agencyMemberships: [],
  businessMemberships: [
    {
      agencyId: AGENCY_A,
      businessId: BIZ_A1.id,
      businessName: "Harbourside A1",
      role: "business_admin",
    },
  ],
};

const operatorA1Staff: AuthContext = {
  ...operatorA1Admin,
  userId: "bbbb0002-0000-4000-8000-000000000002",
  email: "staff@biz-a1.example",
  businessMemberships: [
    {
      agencyId: AGENCY_A,
      businessId: BIZ_A1.id,
      businessName: "Harbourside A1",
      role: "business_staff",
    },
  ],
};

describe("Phase 4 multi-tenant authorization boundaries", () => {
  it("blocks cross-agency access between Agency A and Agency B", () => {
    expect(canAccessAgency(agencyAOwner, AGENCY_A)).toBe(true);
    expect(canAccessAgency(agencyAOwner, AGENCY_B)).toBe(false);
    expect(canAccessBusiness(agencyAOwner, BIZ_A1)).toBe(true);
    expect(canAccessBusiness(agencyAOwner, BIZ_B1)).toBe(false);

    expect(() => assertCanAccessAgency(agencyAOwner, AGENCY_B)).toThrow(
      /do not have access/i,
    );
    expect(() => assertCanAccessBusiness(agencyAOwner, BIZ_B1)).toThrow(
      /do not have access/i,
    );
    expect(() => assertCanManageBusiness(agencyAOwner, BIZ_B1)).toThrow(
      /Administrator permissions/i,
    );
  });

  it("blocks cross-business operator access even within the same agency", () => {
    expect(canAccessBusiness(operatorA1Admin, BIZ_A1)).toBe(true);
    expect(canAccessBusiness(operatorA1Admin, BIZ_A2)).toBe(false);
    expect(canAccessBusiness(operatorA1Admin, BIZ_B1)).toBe(false);
    expect(canAccessAgency(operatorA1Admin, AGENCY_A)).toBe(false);

    expect(() => assertCanAccessBusiness(operatorA1Admin, BIZ_A2)).toThrow(
      /do not have access/i,
    );
    expect(() => assertCanAccessAgency(operatorA1Admin, AGENCY_A)).toThrow(
      /do not have access/i,
    );
  });

  it("enforces role boundaries for business_staff vs business_admin vs agency_member", () => {
    // business_staff can access own business (for leads/conversations) but cannot manage settings/knowledge/team
    expect(canAccessBusiness(operatorA1Staff, BIZ_A1)).toBe(true);
    expect(canManageBusiness(operatorA1Staff, BIZ_A1)).toBe(false);
    expect(canManageBusinessTeam(operatorA1Staff, BIZ_A1)).toBe(false);
    expect(() => assertCanManageBusiness(operatorA1Staff, BIZ_A1)).toThrow();

    // business_admin can manage own business & its team, but not sibling business or agency
    expect(canManageBusiness(operatorA1Admin, BIZ_A1)).toBe(true);
    expect(canManageBusinessTeam(operatorA1Admin, BIZ_A1)).toBe(true);
    expect(canManageBusiness(operatorA1Admin, BIZ_A2)).toBe(false);

    // agency_member can manage assigned agency's client businesses, but cannot perform agency_admin actions
    expect(canManageBusiness(agencyAMember, BIZ_A1)).toBe(true);
    expect(() => assertCanManageAgency(agencyAMember, AGENCY_A)).toThrow(
      /Agency owner or admin/i,
    );
  });

  it("routes agency users to /agency and operator users strictly to /portal/[businessId]", () => {
    expect(getDefaultHomeRoute(agencyAOwner)).toBe("/agency");
    expect(getDefaultHomeRoute(operatorA1Admin)).toBe(`/portal/${BIZ_A1.id}`);
    expect(getDefaultHomeRoute(operatorA1Staff)).toBe(`/portal/${BIZ_A1.id}`);
  });
});

describe("Phase 4 invitation validation rules", () => {
  it("requires businessId for operator invites and forbids it for agency invites", () => {
    expect(
      createInvitationInputSchema.safeParse({
        agencyId: AGENCY_A,
        email: "op@storage.example",
        role: "business_admin",
      }).success,
    ).toBe(false);

    expect(
      createInvitationInputSchema.safeParse({
        agencyId: AGENCY_A,
        businessId: BIZ_A1.id,
        email: "staff@agency.example",
        role: "agency_member",
      }).success,
    ).toBe(false);

    expect(
      createInvitationInputSchema.safeParse({
        agencyId: AGENCY_A,
        businessId: BIZ_A1.id,
        email: "op@storage.example",
        role: "business_staff",
      }).success,
    ).toBe(true);
  });

  it("rejects mismatched email, expired invites, and already-accepted invites", () => {
    const future = new Date(Date.now() + 60_000).toISOString();
    const past = new Date(Date.now() - 60_000).toISOString();

    expect(() =>
      validateInvitationAcceptance({
        invitation: {
          email: "invited@example.com",
          acceptedAt: null,
          expiresAt: future,
        },
        actorEmail: "someone-else@example.com",
      }),
    ).toThrow(/different email/i);

    expect(() =>
      validateInvitationAcceptance({
        invitation: {
          email: "invited@example.com",
          acceptedAt: null,
          expiresAt: past,
        },
        actorEmail: "invited@example.com",
      }),
    ).toThrow(/expired/i);

    expect(() =>
      validateInvitationAcceptance({
        invitation: {
          email: "invited@example.com",
          acceptedAt: past,
          expiresAt: future,
        },
        actorEmail: "invited@example.com",
      }),
    ).toThrow(/already been used/i);
  });
});

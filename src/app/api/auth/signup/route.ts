import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { signUpInputSchema } from "@/domain/auth/schema";
import { writeAuditLog } from "@/server/audit";
import { validateInvitationAcceptance } from "@/server/auth/permissions";
import { isSupabaseAdminConfigured, isSupabaseConfigured } from "@/server/env";
import { checkRateLimit, extractClientIp } from "@/server/security/rate-limit";
import { ServiceHttpError } from "@/server/services/widget-chat";
import { createSupabaseAdminClient } from "@/server/supabase/admin";
import { createSupabaseServerClient } from "@/server/supabase/server";

function slugify(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  const suffix = randomBytes(3).toString("hex");
  return `${base || "agency"}-${suffix}`;
}

export async function POST(request: Request) {
  try {
    const clientIp = extractClientIp(request);
    const rate = checkRateLimit({
      key: `auth:signup:${clientIp}`,
      maxRequests: 10,
      windowMs: 15 * 60_000,
    });
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "Too many sign-up attempts. Please wait a few minutes and try again." },
        {
          status: 429,
          headers: { "Retry-After": String(rate.retryAfterSeconds) },
        },
      );
    }

    if (!isSupabaseConfigured() || !isSupabaseAdminConfigured()) {
      return NextResponse.json(
        {
          error:
            "Supabase Auth is not configured. Set NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, and SUPABASE_SERVICE_ROLE_KEY.",
        },
        { status: 503 },
      );
    }

    const body = (await request.json().catch(() => null)) as unknown;
    const parsed = signUpInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid sign-up fields." },
        { status: 400 },
      );
    }

    const { fullName, email, password, agencyName, inviteToken } = parsed.data;
    if (!agencyName && !inviteToken) {
      return NextResponse.json(
        { error: "Please enter your agency name to create a workspace." },
        { status: 400 },
      );
    }

    const admin = createSupabaseAdminClient();

    interface PendingInviteRow {
      id: string;
      agency_id: string;
      business_id: string | null;
      email: string;
      role: string;
      accepted_at: string | null;
      expires_at: string;
    }

    // If signing up via an invite, validate the token BEFORE creating the auth account
    let pendingInvite: PendingInviteRow | null = null;

    if (inviteToken) {
      const { data: inviteRow } = await admin
        .from("invitations")
        .select("*")
        .eq("token", inviteToken)
        .maybeSingle();

      if (!inviteRow) {
        return NextResponse.json(
          { error: "Invitation link not found." },
          { status: 404 },
        );
      }

      validateInvitationAcceptance({
        invitation: {
          email: String(inviteRow.email),
          acceptedAt: inviteRow.accepted_at
            ? String(inviteRow.accepted_at)
            : null,
          expiresAt: String(inviteRow.expires_at),
        },
        actorEmail: email,
      });

      pendingInvite = inviteRow as PendingInviteRow;
    }

    const supabase = await createSupabaseServerClient();
    const { data: signUpData, error: signUpError } = await supabase.auth.signUp(
      {
        email,
        password,
        options: {
          data: { full_name: fullName },
        },
      },
    );

    if (signUpError || !signUpData.user) {
      return NextResponse.json(
        {
          error:
            signUpError?.message ??
            "Unable to create account. Please check your details.",
        },
        { status: 400 },
      );
    }

    // Supabase returns an empty `identities` array when email confirmation is enabled
    // and an account already exists for this email. Reject before mutating tenants/invites.
    if (
      Array.isArray(signUpData.user.identities) &&
      signUpData.user.identities.length === 0
    ) {
      return NextResponse.json(
        {
          error:
            "An account with this email already exists. Please sign in instead.",
        },
        { status: 409 },
      );
    }

    const userId = signUpData.user.id;
    const hasVerifiedSession = Boolean(signUpData.session);

    // Ensure profile row exists immediately before inserting FK memberships
    await admin.from("profiles").upsert(
      {
        id: userId,
        email,
        full_name: fullName,
      },
      { onConflict: "id" },
    );

    let redirectTo = "/agency";

    if (pendingInvite) {
      if (!hasVerifiedSession) {
        // Do NOT grant invited workspace membership or consume the invitation until email is verified.
        redirectTo = `/invite/${inviteToken}`;
      } else {
        const { data: claimedInvite } = await admin
          .from("invitations")
          .update({ accepted_at: new Date().toISOString() })
          .eq("id", pendingInvite.id)
          .is("accepted_at", null)
          .select("id")
          .maybeSingle();

        if (!claimedInvite) {
          return NextResponse.json(
            { error: "This invitation has already been accepted." },
            { status: 409 },
          );
        }

        if (
          pendingInvite.role === "agency_admin" ||
          pendingInvite.role === "agency_member"
        ) {
          await admin.from("agency_memberships").upsert(
            {
              agency_id: pendingInvite.agency_id,
              user_id: userId,
              role: pendingInvite.role,
            },
            { onConflict: "agency_id,user_id" },
          );
          redirectTo = "/agency";
        } else if (pendingInvite.business_id) {
          await admin.from("business_memberships").upsert(
            {
              agency_id: pendingInvite.agency_id,
              business_id: pendingInvite.business_id,
              user_id: userId,
              role: pendingInvite.role,
            },
            { onConflict: "business_id,user_id" },
          );
          redirectTo = `/portal/${pendingInvite.business_id}`;
        }

        await writeAuditLog({
          actorUserId: userId,
          agencyId: pendingInvite.agency_id,
          businessId: pendingInvite.business_id,
          action: "invitation.accepted",
          targetType: "invitation",
          targetId: pendingInvite.id,
          metadata: { role: pendingInvite.role },
        });
      }
    } else if (agencyName) {
      const { data: agencyRow, error: agencyErr } = await admin
        .from("agencies")
        .insert({
          name: agencyName,
          slug: slugify(agencyName),
        })
        .select("id")
        .single();

      if (agencyErr || !agencyRow) {
        return NextResponse.json(
          { error: "Account created, but failed to initialize agency workspace." },
          { status: 500 },
        );
      }

      await admin.from("agency_memberships").insert({
        agency_id: agencyRow.id,
        user_id: userId,
        role: "agency_owner",
      });

      await writeAuditLog({
        actorUserId: userId,
        agencyId: String(agencyRow.id),
        action: "agency.created",
        targetType: "agency",
        targetId: String(agencyRow.id),
      });
    }

    return NextResponse.json(
      {
        userId,
        requiresEmailConfirmation: !signUpData.session,
        redirectTo,
      },
      { status: 201 },
    );
  } catch (error) {
    if (error instanceof ServiceHttpError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode },
      );
    }
    return NextResponse.json(
      { error: "Unable to complete sign up right now." },
      { status: 500 },
    );
  }
}

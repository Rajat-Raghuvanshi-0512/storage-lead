"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, Loader2, ShieldCheck } from "lucide-react";
import { StorageLeadLogo } from "@/components/brand/logo";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";

export function LoginForm({ nextPath }: { nextPath?: string }) {
  const router = useRouter();
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError(null);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const payload = (await response.json()) as {
        redirectTo?: string;
        error?: string;
      };
      if (!response.ok) {
        throw new Error(payload.error ?? "Unable to sign in.");
      }
      const target =
        nextPath && nextPath.startsWith("/")
          ? nextPath
          : (payload.redirectTo ?? "/agency");
      router.push(target);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to sign in.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card className="w-full max-w-md shadow-md">
      <CardHeader className="space-y-3 text-center">
        <div className="mx-auto">
          <StorageLeadLogo variant="dark" showTag />
        </div>
        <div>
          <CardTitle className="text-xl text-brand-navy">
            Sign in to your workspace
          </CardTitle>
          <CardDescription>
            Access your agency dashboard or restricted operator portal.
          </CardDescription>
        </div>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          {error ? (
            <Alert variant="destructive">
              <AlertCircle className="size-4" aria-hidden="true" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : null}

          <div className="space-y-1.5">
            <Label htmlFor="login-email">Work email</Label>
            <Input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@agency.example"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="login-password">Password</Label>
            <Input
              id="login-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
            />
          </div>

          <Button
            type="submit"
            variant="highlight"
            size="lg"
            disabled={submitting}
            className="h-10 w-full"
          >
            {submitting ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Signing in...
              </>
            ) : (
              "Sign in"
            )}
          </Button>
        </form>
      </CardContent>

      <CardFooter className="flex flex-col gap-2 text-center text-xs text-muted-foreground">
        <p>
          New agency partner?{" "}
          <Link
            href="/signup"
            className="font-medium text-brand-blue hover:underline"
          >
            Create an agency workspace
          </Link>
        </p>
        <Link href="/demo" className="hover:text-foreground">
          Or explore the public demonstration without signing in
        </Link>
      </CardFooter>
    </Card>
  );
}

export function SignUpForm({
  inviteToken,
  prefilledEmail,
  inviteSummary,
}: {
  inviteToken?: string;
  prefilledEmail?: string;
  inviteSummary?: string;
}) {
  const router = useRouter();
  const [fullName, setFullName] = React.useState("");
  const [agencyName, setAgencyName] = React.useState("");
  const [email, setEmail] = React.useState(prefilledEmail ?? "");
  const [password, setPassword] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [confirmationNeeded, setConfirmationNeeded] = React.useState(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError(null);

    try {
      const response = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          email,
          password,
          agencyName: inviteToken ? undefined : agencyName,
          inviteToken,
        }),
      });
      const payload = (await response.json()) as {
        requiresEmailConfirmation?: boolean;
        redirectTo?: string;
        error?: string;
      };
      if (!response.ok) {
        throw new Error(payload.error ?? "Unable to create account.");
      }
      if (payload.requiresEmailConfirmation) {
        setConfirmationNeeded(true);
        return;
      }
      router.push(payload.redirectTo ?? "/agency");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to sign up.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card className="w-full max-w-md shadow-md">
      <CardHeader className="space-y-3 text-center">
        <div className="mx-auto">
          <StorageLeadLogo variant="dark" showTag />
        </div>
        <div>
          <CardTitle className="text-xl text-brand-navy">
            {inviteToken ? "Accept invitation" : "Create your agency workspace"}
          </CardTitle>
          <CardDescription>
            {inviteSummary ??
              "Register your digital agency to manage self-storage client businesses, locations, and enquiries."}
          </CardDescription>
        </div>
      </CardHeader>

      <CardContent>
        {confirmationNeeded ? (
          <Alert className="border-green-600/25 bg-green-50/70">
            <CheckCircle2 className="size-4 text-success" aria-hidden="true" />
            <AlertTitle className="text-brand-navy">
              Check your email to confirm your account
            </AlertTitle>
            <AlertDescription className="mt-1 space-y-3 text-muted-foreground">
              <p>
                Your workspace has been initialized. Once you confirm your email
                address, sign in to access it.
              </p>
              <Link
                href="/login"
                className={buttonVariants({ variant: "default", size: "sm" })}
              >
                Go to sign in
              </Link>
            </AlertDescription>
          </Alert>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error ? (
              <Alert variant="destructive">
                <AlertCircle className="size-4" aria-hidden="true" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            ) : null}

            <div className="space-y-1.5">
              <Label htmlFor="signup-name">Full name</Label>
              <Input
                id="signup-name"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Alex Morgan"
              />
            </div>

            {!inviteToken ? (
              <div className="space-y-1.5">
                <Label htmlFor="signup-agency">Agency name</Label>
                <Input
                  id="signup-agency"
                  required
                  value={agencyName}
                  onChange={(e) => setAgencyName(e.target.value)}
                  placeholder="Northstar Digital Agency"
                />
              </div>
            ) : null}

            <div className="space-y-1.5">
              <Label htmlFor="signup-email">Work email</Label>
              <Input
                id="signup-email"
                type="email"
                required
                readOnly={Boolean(prefilledEmail)}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="alex@agency.example"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="signup-password">Password</Label>
              <Input
                id="signup-password"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 8 characters"
              />
            </div>

            <Button
              type="submit"
              variant="highlight"
              size="lg"
              disabled={submitting}
              className="h-10 w-full"
            >
              {submitting ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Creating workspace...
                </>
              ) : inviteToken ? (
                "Create account & join"
              ) : (
                "Create agency workspace"
              )}
            </Button>
          </form>
        )}
      </CardContent>

      <CardFooter className="justify-center text-xs text-muted-foreground">
        Already have an account?{" "}
        <Link
          href="/login"
          className="ml-1 font-medium text-brand-blue hover:underline"
        >
          Sign in
        </Link>
      </CardFooter>
    </Card>
  );
}

interface InvitePreview {
  email: string;
  role: string;
  agencyName: string;
  businessName: string | null;
  status: "valid" | "expired" | "accepted";
}

export function InviteAcceptView({ token }: { token: string }) {
  const router = useRouter();
  const [invite, setInvite] = React.useState<InvitePreview | null>(null);
  const [currentUserEmail, setCurrentUserEmail] = React.useState<string | null>(
    null,
  );
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [accepting, setAccepting] = React.useState(false);

  React.useEffect(() => {
    let active = true;
    Promise.all([
      fetch(`/api/invitations/${encodeURIComponent(token)}`, {
        cache: "no-store",
      }).then(async (res) => {
        const data = (await res.json()) as {
          invitation?: InvitePreview;
          error?: string;
        };
        if (!res.ok || !data.invitation) {
          throw new Error(data.error ?? "Invitation not found.");
        }
        return data.invitation;
      }),
      fetch("/api/auth/me", { cache: "no-store" })
        .then((res) => res.json())
        .then((data: { user?: { email?: string } | null }) =>
          data.user?.email ? String(data.user.email) : null,
        )
        .catch(() => null),
    ])
      .then(([inv, email]) => {
        if (!active) return;
        setInvite(inv);
        setCurrentUserEmail(email);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(
          err instanceof Error ? err.message : "Unable to load invitation.",
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [token]);

  const handleAcceptSignedIn = async () => {
    setAccepting(true);
    setError(null);
    try {
      const response = await fetch(
        `/api/invitations/${encodeURIComponent(token)}/accept`,
        { method: "POST" },
      );
      const payload = (await response.json()) as {
        redirectTo?: string;
        error?: string;
      };
      if (!response.ok) {
        throw new Error(payload.error ?? "Unable to accept invitation.");
      }
      router.push(payload.redirectTo ?? "/portal");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to accept invitation.",
      );
    } finally {
      setAccepting(false);
    }
  };

  if (loading) {
    return <Skeleton className="h-80 w-full max-w-md rounded-xl" />;
  }

  if (error || !invite) {
    return (
      <Card className="w-full max-w-md shadow-md">
        <CardHeader>
          <CardTitle className="text-brand-navy">Invitation error</CardTitle>
        </CardHeader>
        <CardContent>
          <Alert variant="destructive">
            <AlertCircle className="size-4" aria-hidden="true" />
            <AlertDescription>{error ?? "Invitation invalid."}</AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    );
  }

  if (invite.status !== "valid") {
    return (
      <Card className="w-full max-w-md shadow-md">
        <CardHeader>
          <CardTitle className="text-brand-navy">
            Invitation {invite.status}
          </CardTitle>
          <CardDescription>
            {invite.status === "accepted"
              ? "This invitation has already been accepted. Sign in to access your workspace."
              : "This invitation link has expired. Ask your agency admin for a new invite."}
          </CardDescription>
        </CardHeader>
        <CardFooter>
          <Link href="/login" className={buttonVariants({ variant: "default" })}>
            Go to sign in
          </Link>
        </CardFooter>
      </Card>
    );
  }

  const targetName = invite.businessName
    ? `${invite.businessName} (Operator Portal)`
    : `${invite.agencyName} (Agency Workspace)`;

  if (currentUserEmail) {
    return (
      <Card className="w-full max-w-md shadow-md">
        <CardHeader className="space-y-2 text-center">
          <div className="mx-auto">
            <StorageLeadLogo variant="dark" showTag />
          </div>
          <CardTitle className="text-brand-navy">Join {targetName}</CardTitle>
          <CardDescription>
            Invited as{" "}
            <Badge variant="secondary" className="capitalize">
              {invite.role.replace("_", " ")}
            </Badge>
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Alert className="border-brand-blue/25 bg-brand-blue-tint/60">
            <ShieldCheck className="size-4 text-brand-blue" aria-hidden="true" />
            <AlertDescription className="text-xs text-muted-foreground">
              Signed in as <strong>{currentUserEmail}</strong>. Invitation
              issued for <strong>{invite.email}</strong>.
            </AlertDescription>
          </Alert>

          <Button
            variant="highlight"
            size="lg"
            disabled={accepting}
            onClick={() => void handleAcceptSignedIn()}
            className="h-10 w-full"
          >
            {accepting ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Accepting...
              </>
            ) : (
              "Accept invitation"
            )}
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <SignUpForm
      inviteToken={token}
      prefilledEmail={invite.email}
      inviteSummary={`You were invited to join ${targetName} as ${invite.role.replace("_", " ")}.`}
    />
  );
}

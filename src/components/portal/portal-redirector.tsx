"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

interface MeResponse {
  user: {
    agencyMemberships: Array<{ agencyId: string; agencyName: string }>;
    businessMemberships: Array<{
      businessId: string;
      businessName: string;
      role: string;
    }>;
  } | null;
}

export function PortalRedirector({
  fallback,
}: {
  fallback: React.ReactNode;
}) {
  const router = useRouter();
  const [loading, setLoading] = React.useState(true);
  const [businesses, setBusinesses] = React.useState<
    Array<{ businessId: string; businessName: string; role: string }>
  >([]);

  React.useEffect(() => {
    let active = true;
    fetch("/api/auth/me", { cache: "no-store" })
      .then((res) => res.json() as Promise<MeResponse>)
      .then((payload) => {
        if (!active) return;
        const user = payload.user;
        if (!user) {
          router.replace("/login?next=/portal");
          return;
        }
        if (user.businessMemberships.length === 1) {
          router.replace(`/portal/${user.businessMemberships[0]!.businessId}`);
          return;
        }
        if (
          user.businessMemberships.length === 0 &&
          user.agencyMemberships.length > 0
        ) {
          router.replace("/agency");
          return;
        }
        setBusinesses(user.businessMemberships);
        setLoading(false);
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [router]);

  if (loading) {
    return <Skeleton className="h-56 w-full rounded-xl" />;
  }

  if (businesses.length === 0) {
    return <>{fallback}</>;
  }

  return (
    <Card className="shadow-sm">
      <CardHeader>
        <CardTitle className="text-brand-navy">
          Select a storage business
        </CardTitle>
        <CardDescription>
          Choose which storage business portal you want to open.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-2.5">
        {businesses.map((biz) => (
          <Link
            key={biz.businessId}
            href={`/portal/${biz.businessId}`}
            className="flex items-center justify-between rounded-xl border border-border bg-background px-4 py-3 text-sm font-medium text-brand-navy transition-colors hover:bg-brand-blue-tint/50"
          >
            <span>{biz.businessName}</span>
            <span className={buttonVariants({ variant: "ghost", size: "xs" })}>
              Open <ArrowRight className="size-3.5" />
            </span>
          </Link>
        ))}
      </CardContent>
    </Card>
  );
}

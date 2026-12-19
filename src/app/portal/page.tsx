import type { Metadata } from "next";
import Link from "next/link";
import { Building2 } from "lucide-react";
import { SiteHeader } from "@/components/marketing/site-header";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PortalRedirector } from "@/components/portal/portal-redirector";

export const metadata: Metadata = {
  title: "Operator Portal",
  description: "Restricted self-storage operator portal.",
};

export default function PortalIndexPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center px-4 py-12">
        <PortalRedirector
          fallback={
            <Card className="shadow-xs">
              <CardHeader>
                <CardTitle className="text-brand-navy">
                  Operator Portal
                </CardTitle>
              </CardHeader>
              <CardContent>
                <EmptyState
                  icon={<Building2 className="size-5" />}
                  title="No storage business assigned yet"
                  description="Ask your agency administrator for an operator invitation link, or sign in with an invited account."
                  action={
                    <Link
                      href="/login"
                      className={buttonVariants({ variant: "default" })}
                    >
                      Sign in
                    </Link>
                  }
                />
              </CardContent>
            </Card>
          }
        />
      </main>
    </div>
  );
}

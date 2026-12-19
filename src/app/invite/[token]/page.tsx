import type { Metadata } from "next";
import { Suspense } from "react";
import { InviteAcceptView } from "@/components/auth/auth-forms";
import { SiteHeader } from "@/components/marketing/site-header";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Accept Workspace Invitation",
};

async function InviteLoader({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  return <InviteAcceptView token={token} />;
}

export default function InvitePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <SiteHeader />
      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <Suspense
          fallback={<Skeleton className="h-80 w-full max-w-md rounded-xl" />}
        >
          <InviteLoader params={params} />
        </Suspense>
      </main>
    </div>
  );
}

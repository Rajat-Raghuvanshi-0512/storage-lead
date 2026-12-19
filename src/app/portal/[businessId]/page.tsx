import type { Metadata } from "next";
import { Suspense } from "react";
import { OperatorPortal } from "@/components/portal/operator-portal";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Operator Portal",
  description: "Restricted self-storage operator portal.",
};

async function PortalBusinessLoader({
  params,
}: {
  params: Promise<{ businessId: string }>;
}) {
  const { businessId } = await params;
  return <OperatorPortal businessId={businessId} />;
}

export default function PortalBusinessPage({
  params,
}: {
  params: Promise<{ businessId: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="p-8">
          <Skeleton className="h-96 w-full rounded-xl" />
        </div>
      }
    >
      <PortalBusinessLoader params={params} />
    </Suspense>
  );
}

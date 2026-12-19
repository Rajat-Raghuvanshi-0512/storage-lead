import type { Metadata } from "next";
import { Suspense } from "react";
import { EmbedWidgetClient } from "@/components/widget/embed-widget-client";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Storage Enquiry Assistant",
  robots: { index: false, follow: false },
};

async function EmbedLoader({
  params,
  searchParams,
}: {
  params: Promise<{ publicWidgetId: string }>;
  searchParams: Promise<{ hostOrigin?: string }>;
}) {
  const [{ publicWidgetId }, query] = await Promise.all([params, searchParams]);
  return (
    <EmbedWidgetClient
      publicWidgetId={publicWidgetId}
      hostOrigin={query.hostOrigin}
    />
  );
}

export default function EmbedWidgetPage({
  params,
  searchParams,
}: {
  params: Promise<{ publicWidgetId: string }>;
  searchParams: Promise<{ hostOrigin?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="p-4">
          <Skeleton className="h-[540px] w-full rounded-xl" />
        </div>
      }
    >
      <EmbedLoader params={params} searchParams={searchParams} />
    </Suspense>
  );
}

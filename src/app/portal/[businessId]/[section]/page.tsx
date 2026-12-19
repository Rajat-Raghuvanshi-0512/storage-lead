import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import {
  OperatorPortal,
  type PortalSection,
} from "@/components/portal/operator-portal";
import { Skeleton } from "@/components/ui/skeleton";

const VALID_SECTIONS = new Set<PortalSection>([
  "leads",
  "conversations",
  "locations",
  "knowledge",
  "widget",
  "settings",
]);

export const metadata: Metadata = {
  title: "Operator Portal",
};

async function PortalSectionLoader({
  params,
}: {
  params: Promise<{ businessId: string; section: string }>;
}) {
  const { businessId, section } = await params;
  if (!VALID_SECTIONS.has(section as PortalSection)) {
    notFound();
  }
  return (
    <OperatorPortal
      businessId={businessId}
      section={section as PortalSection}
    />
  );
}

export default function PortalSectionPage({
  params,
}: {
  params: Promise<{ businessId: string; section: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="p-8">
          <Skeleton className="h-96 w-full rounded-xl" />
        </div>
      }
    >
      <PortalSectionLoader params={params} />
    </Suspense>
  );
}

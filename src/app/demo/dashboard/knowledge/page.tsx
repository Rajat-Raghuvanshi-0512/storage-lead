import type { Metadata } from "next";
import { DemoDashboardShell } from "@/components/dashboard/demo-shell";

export const metadata: Metadata = {
  title: "Knowledge Base — Demo Dashboard",
};

export default function DemoDashboardKnowledgePage() {
  return <DemoDashboardShell activeSection="knowledge" />;
}

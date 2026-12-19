import type { Metadata } from "next";
import { DemoDashboardShell } from "@/components/dashboard/demo-shell";

export const metadata: Metadata = {
  title: "Widget & Embed — Demo Dashboard",
};

export default function DemoDashboardWidgetPage() {
  return <DemoDashboardShell activeSection="widget" />;
}

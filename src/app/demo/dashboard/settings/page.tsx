import type { Metadata } from "next";
import { DemoDashboardShell } from "@/components/dashboard/demo-shell";

export const metadata: Metadata = {
  title: "Usage & Settings — Demo Dashboard",
};

export default function DemoDashboardSettingsPage() {
  return <DemoDashboardShell activeSection="settings" />;
}

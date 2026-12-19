import type { Metadata } from "next";
import { DemoDashboardShell } from "@/components/dashboard/demo-shell";

export const metadata: Metadata = {
  title: "Conversations — Demo Dashboard",
};

export default function DemoDashboardConversationsPage() {
  return <DemoDashboardShell activeSection="conversations" />;
}

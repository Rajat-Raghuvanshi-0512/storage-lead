import type { Metadata } from "next";
import { DemoDashboardShell } from "@/components/dashboard/demo-shell";

export const metadata: Metadata = {
  title: "Demo Dashboard",
  description:
    "Preview of the StorageLead AI deep-navy navigation shell and leads workspace.",
};

export default function DemoDashboardPage() {
  return <DemoDashboardShell />;
}

import type { Metadata } from "next";
import { AgencyWorkspace } from "@/components/agency/agency-workspace";

export const metadata: Metadata = {
  title: "Agency Workspace",
  description:
    "Multi-tenant agency dashboard for managing self-storage client businesses, locations, usage, and operator users.",
};

export default function AgencyPage() {
  return <AgencyWorkspace />;
}

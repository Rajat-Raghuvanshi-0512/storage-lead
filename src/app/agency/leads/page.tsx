import type { Metadata } from "next";
import { AgencyWorkspace } from "@/components/agency/agency-workspace";

export const metadata: Metadata = {
  title: "Leads — Agency",
};

export default function AgencyLeadsPage() {
  return <AgencyWorkspace section="leads" />;
}

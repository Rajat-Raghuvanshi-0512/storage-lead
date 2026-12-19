import type { Metadata } from "next";
import { AgencyWorkspace } from "@/components/agency/agency-workspace";

export const metadata: Metadata = {
  title: "Client Businesses — Agency",
};

export default function AgencyBusinessesPage() {
  return <AgencyWorkspace section="businesses" />;
}

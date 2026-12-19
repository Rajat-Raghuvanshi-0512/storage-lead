import type { Metadata } from "next";
import { AgencyWorkspace } from "@/components/agency/agency-workspace";

export const metadata: Metadata = {
  title: "Locations — Agency",
};

export default function AgencyLocationsPage() {
  return <AgencyWorkspace section="locations" />;
}

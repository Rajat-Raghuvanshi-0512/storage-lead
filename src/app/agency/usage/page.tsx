import type { Metadata } from "next";
import { AgencyWorkspace } from "@/components/agency/agency-workspace";

export const metadata: Metadata = {
  title: "Usage — Agency",
};

export default function AgencyUsagePage() {
  return <AgencyWorkspace section="usage" />;
}

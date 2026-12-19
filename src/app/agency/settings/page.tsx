import type { Metadata } from "next";
import { AgencyWorkspace } from "@/components/agency/agency-workspace";

export const metadata: Metadata = {
  title: "Settings — Agency",
};

export default function AgencySettingsPage() {
  return <AgencyWorkspace section="settings" />;
}

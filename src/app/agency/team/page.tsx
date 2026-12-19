import type { Metadata } from "next";
import { AgencyWorkspace } from "@/components/agency/agency-workspace";

export const metadata: Metadata = {
  title: "Team & Invites — Agency",
};

export default function AgencyTeamPage() {
  return <AgencyWorkspace section="team" />;
}

import type { Metadata } from "next";
import { SignUpForm } from "@/components/auth/auth-forms";
import { SiteHeader } from "@/components/marketing/site-header";

export const metadata: Metadata = {
  title: "Create Agency Workspace",
  description:
    "Register your agency on StorageLead AI to onboard and manage self-storage client businesses.",
};

export default function SignUpPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <SiteHeader />
      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <SignUpForm />
      </main>
    </div>
  );
}

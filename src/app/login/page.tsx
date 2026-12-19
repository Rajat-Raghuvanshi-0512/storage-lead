import type { Metadata } from "next";
import { LoginForm } from "@/components/auth/auth-forms";
import { SiteHeader } from "@/components/marketing/site-header";

export const metadata: Metadata = {
  title: "Sign In",
  description: "Sign in to your StorageLead AI agency or operator workspace.",
};

export default function LoginPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <SiteHeader />
      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <LoginForm />
      </main>
    </div>
  );
}

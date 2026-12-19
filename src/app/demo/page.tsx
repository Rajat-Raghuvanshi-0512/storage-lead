import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { DemoChatExperience } from "@/components/demo/demo-chat-experience";
import { SiteHeader } from "@/components/marketing/site-header";

export const metadata: Metadata = {
  title: "Interactive Demo",
  description:
    "Live Milestone 1 demonstration of StorageLead AI grounded FAQ chat and structured enquiry capture.",
};

export default function DemoPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <SiteHeader />

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8">
        <div>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-blue hover:underline"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Back to overview
          </Link>
          <h1 className="mt-2.5 text-2xl font-semibold tracking-tight text-brand-navy sm:text-3xl">
            Harbourside Self Storage — Enquiry Assistant Demo
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Test grounded FAQ answering, transparent uncertainty when pricing or
            live availability is absent, and consented lead capture.
          </p>
        </div>

        <DemoChatExperience />
      </main>
    </div>
  );
}

"use client";

import {
  CheckCircle2,
  FileText,
  MessageSquareText,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export function WorkflowPreview() {
  return (
    <Card className="overflow-hidden border-border bg-card shadow-xl shadow-brand-navy/5 ring-1 ring-brand-navy/8">
      {/* Marine navy (#182C46) sleek preview header */}
      <div className="flex items-center justify-between border-b border-white/10 bg-brand-navy px-5 py-3.5 text-white">
        <div className="flex items-center gap-2.5">
          <span
            className="flex size-2.5 rounded-full bg-brand-orange"
            aria-hidden="true"
          />
          <span className="text-sm font-medium tracking-tight">
            Harbourside Self Storage
          </span>
          <span className="text-xs text-slate-300">· Bristol Harbour</span>
        </div>
        <Badge
          variant="outline"
          className="border-white/20 bg-white/10 text-[11px] font-medium text-slate-100"
        >
          Synthetic preview
        </Badge>
      </div>

      <CardContent className="p-5">
        <Tabs defaultValue="chat" className="w-full">
          <TabsList className="grid h-9 w-full grid-cols-3 bg-muted p-1">
            <TabsTrigger value="chat" className="text-xs font-medium">
              <MessageSquareText className="size-3.5" aria-hidden="true" />
              Visitor chat
            </TabsTrigger>
            <TabsTrigger value="lead" className="text-xs font-medium">
              <Sparkles className="size-3.5" aria-hidden="true" />
              Structured lead
            </TabsTrigger>
            <TabsTrigger value="sources" className="text-xs font-medium">
              <FileText className="size-3.5" aria-hidden="true" />
              Sources
            </TabsTrigger>
          </TabsList>

          {/* Tab 1: Grounded conversation */}
          <TabsContent value="chat" className="mt-4 space-y-3.5">
            <div className="ml-8 rounded-2xl rounded-tr-sm bg-brand-blue px-4 py-3 text-sm leading-relaxed text-white shadow-xs">
              Do you offer 24-hour access at your Bristol Harbour site, and do
              you have a 50 sq ft unit free next Friday?
            </div>

            <div className="mr-4 rounded-2xl rounded-tl-sm border border-border bg-background px-4 py-3.5 text-sm leading-relaxed text-foreground">
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-brand-blue">
                  Storage Assistant
                </span>
                <Badge
                  variant="secondary"
                  className="bg-brand-blue-tint text-[11px] text-brand-navy"
                >
                  <ShieldCheck
                    className="size-3 text-brand-blue"
                    aria-hidden="true"
                  />
                  Grounded reply
                </Badge>
              </div>
              <p>
                Standard PIN-gate access at <strong>Bristol Harbour</strong> is{" "}
                <strong>06:00–22:00 daily</strong> according to our approved
                site policy.
              </p>
              <p className="mt-2 text-muted-foreground">
                I can&apos;t confirm live 50 sq ft availability or exact pricing
                for next Friday from the information available. If you&apos;d
                like to share your contact details, I can pass your enquiry
                straight to the Bristol Harbour team.
              </p>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-brand-orange/35 bg-brand-orange-tint/70 px-3.5 py-2.5 text-xs">
              <span className="font-medium text-brand-navy">
                Next step: collect duration &amp; contact consent
              </span>
              <span className="font-semibold text-brand-orange-ink">
                No invented quotes
              </span>
            </div>
          </TabsContent>

          {/* Tab 2: Validated structured lead fields */}
          <TabsContent value="lead" className="mt-4 space-y-3.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Validated enquiry schema
              </span>
              <Badge
                variant="secondary"
                className="bg-brand-orange-tint text-brand-orange-ink"
              >
                <CheckCircle2 className="size-3" aria-hidden="true" />
                Consent recorded
              </Badge>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="rounded-xl border border-border bg-background p-3">
                <p className="text-muted-foreground">Location</p>
                <p className="mt-0.5 font-medium text-foreground">
                  Bristol Harbour
                </p>
              </div>
              <div className="rounded-xl border border-border bg-background p-3">
                <p className="text-muted-foreground">Space estimate</p>
                <p className="mt-0.5 font-medium text-foreground">50 sq ft</p>
              </div>
              <div className="rounded-xl border border-border bg-background p-3">
                <p className="text-muted-foreground">Move-in timing</p>
                <p className="mt-0.5 font-medium text-foreground">
                  Next Friday
                </p>
              </div>
              <div className="rounded-xl border border-border bg-background p-3">
                <p className="text-muted-foreground">Expected duration</p>
                <p className="mt-0.5 font-mono text-muted-foreground">null</p>
              </div>
            </div>

            <Separator />

            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Unknown fields remain null — never fabricated</span>
              <span className="font-mono font-medium text-brand-navy">
                status: new
              </span>
            </div>
          </TabsContent>

          {/* Tab 3: Tenant-scoped sources */}
          <TabsContent value="sources" className="mt-4 space-y-3">
            <div className="rounded-xl border border-border bg-background p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-foreground">
                  FAQ · Bristol Harbour Access Hours
                </span>
                <Badge
                  variant="secondary"
                  className="bg-brand-blue-tint text-[11px] text-brand-blue"
                >
                  Approved
                </Badge>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                &ldquo;Customers have keypad PIN access from 06:00 to 22:00, 7
                days a week. Reception is staffed Mon–Sat 08:30–17:30.&rdquo;
              </p>
            </div>

            <div className="rounded-xl border border-dashed border-border bg-muted/60 p-3.5 text-xs text-muted-foreground">
              <p className="font-medium text-foreground">
                Missing from approved knowledge:
              </p>
              <p className="mt-1">
                Live unit availability and bespoke weekly pricing are not
                configured — assistant automatically routes to staff follow-up.
              </p>
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}

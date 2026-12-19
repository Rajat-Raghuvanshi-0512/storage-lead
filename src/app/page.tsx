import Link from "next/link";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  ClipboardList,
  Lock,
  ShieldCheck,
  Users,
} from "lucide-react";
import { StorageLeadLogo } from "@/components/brand/logo";
import { SiteHeader } from "@/components/marketing/site-header";
import { WorkflowPreview } from "@/components/marketing/workflow-preview";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";

const WORKFLOW_PILLARS = [
  {
    icon: ShieldCheck,
    title: "Grounded in approved information",
    description:
      "Answers FAQs and policies exclusively from content approved for each storage business. When live availability or custom pricing isn't available, it states so clearly and offers staff follow-up.",
  },
  {
    icon: ClipboardList,
    title: "Storage-specific qualification",
    description:
      "Captures preferred location, household or business stock, space estimate, move-in timing, and duration with explicit consent recorded before storing contact details.",
  },
  {
    icon: Building2,
    title: "Agency-first multi-tenancy",
    description:
      "Manage multiple client storage businesses and locations from one workspace while enforcing strict server-side and PostgreSQL RLS tenant boundaries.",
  },
];

const B2B2B_LAYERS = [
  {
    step: "01",
    role: "Digital or marketing agency",
    tag: "Wholesale customer",
    summary:
      "Configures client storage businesses, locations, approved FAQs, allowed website domains, and widget branding from one agency dashboard.",
  },
  {
    step: "02",
    role: "Self-storage operator",
    tag: "Restricted portal",
    summary:
      "Receives structured lead notifications by email and accesses a restricted portal showing only their own locations, enquiries, and transcripts.",
  },
  {
    step: "03",
    role: "Website visitor",
    tag: "Public widget",
    summary:
      "Gets straightforward answers from approved site information outside office hours and submits an enquiry without creating an account.",
  },
];

const ACCESS_MATRIX = [
  {
    role: "Agency owner / admin",
    scope: "All businesses & locations under their agency",
    restriction: "Cannot access any other agency's clients or leads",
  },
  {
    role: "Storage operator admin",
    scope: "Own business locations, FAQs, leads & conversations",
    restriction: "Cannot view other operators or agency wholesale settings",
  },
  {
    role: "Website visitor",
    scope: "Single widget conversation & enquiry submission",
    restriction: "Cannot browse dashboards, prompts, or other conversations",
  },
];

const SAFETY_BOUNDARIES = [
  "Every retrieval query and lead write is scoped to the server-resolved business and location.",
  "Never invents prices, discounts, live availability, insurance terms, or booking confirmations.",
  "Human staff remain responsible for quotes, availability checks, and bookings.",
  "Requires explicit plain-English contact consent with a stored timestamp on every lead.",
];

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <SiteHeader />

      <main className="flex-1">
        {/* Energetic, airy hero section */}
        <section className="relative overflow-hidden border-b border-border bg-card">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-architectural-grid [mask-image:linear-gradient(to_bottom,white,transparent_85%)]"
          />
          <div className="relative mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:items-center lg:gap-12 lg:py-22 lg:px-8">
            <div className="lg:col-span-6">
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-brand-orange/35 bg-brand-orange-tint px-3 py-1 text-xs font-semibold text-brand-orange-ink">
                <span
                  className="size-1.5 rounded-full bg-brand-orange"
                  aria-hidden="true"
                />
                White-label SaaS for self-storage agencies
              </div>

              <h1 className="text-4xl font-semibold tracking-tight text-brand-navy sm:text-5xl sm:leading-[1.1]">
                Turn storage enquiries into actionable leads.
              </h1>

              <p className="mt-5 text-base leading-relaxed text-muted-foreground sm:text-lg">
                StorageLead AI lets digital, web, and marketing agencies deploy
                a grounded website enquiry assistant for their self-storage
                clients—without replacing existing booking platforms or making
                unsupported promises.
              </p>

              {/* Orange reserved strictly for the primary focal action */}
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  href="/demo"
                  className={cn(
                    buttonVariants({ variant: "highlight", size: "lg" }),
                    "h-11 px-5 text-sm",
                  )}
                >
                  Explore interactive demo
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/demo/dashboard"
                  className={cn(
                    buttonVariants({ variant: "outline", size: "lg" }),
                    "h-11 px-5 text-sm",
                  )}
                >
                  Inspect leads dashboard
                </Link>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="size-1.5 rounded-full bg-brand-blue"
                    aria-hidden="true"
                  />
                  Synthetic demonstration data only
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="size-1.5 rounded-full bg-brand-orange"
                    aria-hidden="true"
                  />
                  Built for UK founding agency pilots
                </span>
              </div>
            </div>

            <div className="lg:col-span-6">
              <WorkflowPreview />
            </div>
          </div>
        </section>

        {/* Core capabilities */}
        <section
          id="how-it-works"
          className="mx-auto max-w-6xl px-4 py-18 sm:px-6 lg:px-8"
        >
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-blue">
              How it works
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-brand-navy sm:text-3xl">
              Built for real self-storage enquiries, not generic chat demos
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
              Every part of the product is engineered for grounded responses,
              transparent staff handoffs, and strict tenant separation.
            </p>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {WORKFLOW_PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <Card
                  key={pillar.title}
                  className="shadow-2xs transition-shadow hover:shadow-md"
                >
                  <CardHeader>
                    <div className="mb-3 flex size-10 items-center justify-center rounded-xl bg-brand-blue-tint text-brand-blue">
                      <Icon className="size-5" aria-hidden="true" />
                    </div>
                    <CardTitle className="text-base font-semibold text-brand-navy">
                      {pillar.title}
                    </CardTitle>
                    <CardDescription className="mt-1 leading-relaxed">
                      {pillar.description}
                    </CardDescription>
                  </CardHeader>
                </Card>
              );
            })}
          </div>
        </section>

        {/* B2B2B agency delivery */}
        <section
          id="for-agencies"
          className="border-y border-border bg-card"
        >
          <div className="mx-auto max-w-6xl px-4 py-18 sm:px-6 lg:px-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div className="max-w-2xl">
                <p className="text-xs font-semibold uppercase tracking-wider text-brand-blue">
                  B2B2B agency distribution
                </p>
                <h2 className="mt-2 text-2xl font-semibold tracking-tight text-brand-navy sm:text-3xl">
                  One platform for your agency and every storage location you
                  manage
                </h2>
              </div>
              <Badge
                variant="secondary"
                className="w-fit bg-brand-blue-tint px-3 py-1 text-brand-navy"
              >
                <Users
                  className="size-3.5 text-brand-blue"
                  aria-hidden="true"
                />
                Agency + Operator workspaces
              </Badge>
            </div>

            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {B2B2B_LAYERS.map((layer) => (
                <Card
                  key={layer.step}
                  className="bg-background shadow-none ring-border"
                >
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-semibold text-brand-blue tabular-nums">
                        {layer.step}
                      </span>
                      <Badge
                        variant="outline"
                        className="bg-card text-[11px] text-muted-foreground"
                      >
                        {layer.tag}
                      </Badge>
                    </div>
                    <CardTitle className="mt-2 text-base font-semibold text-brand-navy">
                      {layer.role}
                    </CardTitle>
                    <CardDescription className="mt-1 leading-relaxed">
                      {layer.summary}
                    </CardDescription>
                  </CardHeader>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* Multi-tenant role & isolation table */}
        <section
          id="access-model"
          className="mx-auto max-w-6xl px-4 py-18 sm:px-6 lg:px-8"
        >
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-blue">
              Multi-tenant security model
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-brand-navy sm:text-3xl">
              Clear boundaries across every role
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground sm:text-base">
              Authorization is enforced on the server and at the PostgreSQL Row
              Level Security (RLS) layer—never solely in client UI state.
            </p>
          </div>

          <Card className="mt-8 overflow-hidden p-0 shadow-2xs">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/70 hover:bg-muted/70">
                  <TableHead className="w-56">Role</TableHead>
                  <TableHead>Authorised scope</TableHead>
                  <TableHead>Enforced boundary</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {ACCESS_MATRIX.map((row) => (
                  <TableRow key={row.role}>
                    <TableCell className="font-medium text-brand-navy">
                      {row.role}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {row.scope}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {row.restriction}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </section>

        {/* Marine navy (#182C46) guardrails banner with warm orange accents */}
        <section
          id="guardrails"
          className="mx-auto max-w-6xl px-4 pb-20 sm:px-6 lg:px-8"
        >
          <Card className="overflow-hidden border-brand-navy bg-brand-navy text-white shadow-lg ring-1 ring-white/10">
            <CardContent className="grid gap-8 p-6 sm:p-10 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-5">
                <div className="inline-flex items-center gap-2 rounded-full border border-brand-orange/40 bg-brand-orange/15 px-3 py-1 text-xs font-medium text-brand-orange">
                  <Lock className="size-3.5" aria-hidden="true" />
                  Operational &amp; AI safety guardrails
                </div>
                <h2 className="mt-4 text-2xl font-semibold tracking-tight text-white">
                  Predictable limits protect both agency and operator
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-slate-300">
                  StorageLead AI qualifies enquiries and delivers complete
                  context to staff. It does not process payments, confirm unit
                  bookings, or guess missing policy terms.
                </p>
              </div>

              <ul className="space-y-3.5 lg:col-span-7">
                {SAFETY_BOUNDARIES.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-3 rounded-xl border border-white/10 bg-brand-navy-soft/80 px-4 py-3 text-sm text-slate-100"
                  >
                    <CheckCircle2
                      className="mt-0.5 size-4 shrink-0 text-brand-orange"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </section>
      </main>

      <footer className="border-t border-border bg-card">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <StorageLeadLogo variant="dark" />
              <Separator
                orientation="vertical"
                className="hidden h-4 sm:block"
              />
              <span className="text-xs text-muted-foreground">
                White-label enquiry qualification for self-storage operators.
              </span>
            </div>
            <div className="flex items-center gap-5 text-xs font-medium text-muted-foreground">
              <Link
                href="/demo"
                className="transition-colors hover:text-brand-blue"
              >
                Interactive demo
              </Link>
              <Link
                href="/demo/dashboard"
                className="transition-colors hover:text-brand-blue"
              >
                Demo dashboard
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

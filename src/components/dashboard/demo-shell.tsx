"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Database,
  ExternalLink,
  FileText,
  Gauge,
  Inbox,
  Loader2,
  MapPin,
  Menu,
  MessageSquareText,
  Palette,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import type {
  ConversationRecord,
  MessageRecord,
} from "@/domain/conversations/schema";
import {
  LEAD_STATUSES,
  type LeadRecord,
  type LeadStatus,
} from "@/domain/leads/schema";
import type { Location } from "@/domain/tenant/types";
import { StorageLeadLogo } from "@/components/brand/logo";
import { DemoWidgetPanel } from "@/components/dashboard/demo-widget-panel";
import { KnowledgePanel } from "@/components/dashboard/knowledge-panel";
import { SettingsUsagePanel } from "@/components/dashboard/settings-usage-panel";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

interface DemoDashboardPayload {
  business: {
    id: string;
    name: string;
    isDemo: boolean;
  } | null;
  locations: Location[];
  leads: LeadRecord[];
  conversations: ConversationRecord[];
  runtime: {
    aiMode: "live_openai" | "deterministic_demo";
    emailMode: "resend" | "dev_log";
    persistenceMode: "supabase" | "local_demo";
  };
}

export type DemoDashboardSection =
  | "overview"
  | "conversations"
  | "knowledge"
  | "widget"
  | "settings";

const REQUIREMENT_LABELS: Record<string, string> = {
  household_goods: "Household goods",
  business_stock: "Business stock",
  vehicle: "Vehicle / caravan",
  student_storage: "Student storage",
  archive_documents: "Archive documents",
  other: "Other",
};

const LEAD_STATUS_LABELS: Record<LeadStatus, string> = {
  new: "New",
  contacted: "Contacted",
  qualified: "Qualified",
  closed: "Closed",
  not_a_fit: "Not a fit",
};

const LEAD_STATUS_STYLES: Record<LeadStatus, string> = {
  new: "bg-brand-orange-tint text-brand-orange-ink",
  contacted: "bg-brand-blue-tint text-brand-navy",
  qualified: "bg-green-50 text-green-800",
  closed: "bg-muted text-muted-foreground",
  not_a_fit: "bg-red-50 text-red-800",
};

function formatTimestamp(iso: string | null): string {
  if (!iso) return "Not recorded";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function SidebarContent({
  activeSection,
  leadCount,
  conversationCount,
}: {
  activeSection: DemoDashboardSection;
  leadCount: number;
  conversationCount: number;
}) {
  const navItems: Array<{
    key: DemoDashboardSection;
    href: string;
    label: string;
    icon: typeof Inbox;
    badge: string | null;
  }> = [
    {
      key: "overview",
      href: "/demo/dashboard",
      label: "Leads & Overview",
      icon: Inbox,
      badge: String(leadCount),
    },
    {
      key: "conversations",
      href: "/demo/dashboard/conversations",
      label: "Conversations",
      icon: MessageSquareText,
      badge: String(conversationCount),
    },
    {
      key: "knowledge",
      href: "/demo/dashboard/knowledge",
      label: "Knowledge Base",
      icon: BookOpen,
      badge: null,
    },
    {
      key: "widget",
      href: "/demo/dashboard/widget",
      label: "Widget & Embed",
      icon: Palette,
      badge: null,
    },
    {
      key: "settings",
      href: "/demo/dashboard/settings",
      label: "Usage & Settings",
      icon: Gauge,
      badge: null,
    },
  ];

  return (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      <div className="flex h-16 items-center border-b border-sidebar-border px-5">
        <Link href="/">
          <StorageLeadLogo variant="light" showTag />
        </Link>
      </div>

      <div className="px-4 pt-4">
        <div className="rounded-xl border border-sidebar-border bg-sidebar-accent/70 px-3.5 py-2.5">
          <p className="text-[11px] font-medium uppercase tracking-wider text-slate-300">
            Demo Business
          </p>
          <div className="mt-0.5 flex items-center gap-2">
            <span
              className="size-2 rounded-full bg-brand-orange"
              aria-hidden="true"
            />
            <p className="truncate text-sm font-medium text-white">
              Harbourside Storage
            </p>
          </div>
        </div>
      </div>

      <nav aria-label="Dashboard navigation" className="flex-1 space-y-1 p-3">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.key;
          return (
            <Link
              key={item.key}
              href={item.href}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "relative flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                isActive
                  ? "bg-sidebar-accent text-white shadow-2xs"
                  : "text-slate-300/80 hover:bg-white/5 hover:text-white",
              )}
            >
              {isActive ? (
                <span
                  aria-hidden="true"
                  className="absolute inset-y-1.5 left-0 w-1 rounded-r-full bg-brand-orange"
                />
              ) : null}
              <span className="flex items-center gap-3">
                <Icon className="size-4" aria-hidden="true" />
                <span>{item.label}</span>
              </span>
              {item.badge ? (
                <span className="rounded-md bg-white/10 px-1.5 py-0.5 font-mono text-[11px] text-slate-200 tabular-nums">
                  {item.badge}
                </span>
              ) : null}
            </Link>
          );
        })}
      </nav>

      <Separator className="bg-sidebar-border" />
      <div className="flex items-center gap-3 p-4">
        <Avatar className="size-8 border border-white/15">
          <AvatarFallback className="bg-brand-blue text-xs font-semibold text-white">
            HS
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-medium text-white">
            Demo Operator View
          </p>
          <p className="truncate text-[11px] text-slate-300">
            Synthetic data only
          </p>
        </div>
      </div>
    </div>
  );
}

const SECTION_TITLES: Record<DemoDashboardSection, string> = {
  overview: "Leads & Enquiries",
  conversations: "Conversation History",
  knowledge: "Knowledge Base & Indexing",
  widget: "Embeddable Widget & Preview",
  settings: "Usage Metering & Notifications",
};

export function DemoDashboardShell({
  activeSection = "overview",
}: {
  activeSection?: DemoDashboardSection;
}) {
  const [data, setData] = React.useState<DemoDashboardPayload | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [locationFilter, setLocationFilter] = React.useState<string>("all");

  const [selectedLead, setSelectedLead] = React.useState<LeadRecord | null>(
    null,
  );
  const [draftLeadStatus, setDraftLeadStatus] =
    React.useState<LeadStatus>("new");
  const [draftInternalNotes, setDraftInternalNotes] = React.useState("");
  const [savingLeadUpdate, setSavingLeadUpdate] = React.useState(false);

  const [selectedConversationId, setSelectedConversationId] = React.useState<
    string | null
  >(null);
  const [transcript, setTranscript] = React.useState<MessageRecord[]>([]);
  const [loadingTranscript, setLoadingTranscript] = React.useState(false);

  const fetchDashboardPayload = React.useCallback(async () => {
    const response = await fetch("/api/demo/leads", { cache: "no-store" });
    const payload = (await response.json()) as DemoDashboardPayload & {
      error?: string;
    };
    if (!response.ok) {
      throw new Error(payload.error ?? "Unable to load demo dashboard.");
    }
    return payload;
  }, []);

  const fetchDashboard = async () => {
    setLoading(true);
    setError(null);
    try {
      const payload = await fetchDashboardPayload();
      setData(payload);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load demo dashboard.",
      );
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    let active = true;
    fetchDashboardPayload()
      .then((payload) => {
        if (!active) return;
        setData(payload);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(
          err instanceof Error ? err.message : "Unable to load demo dashboard.",
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchDashboardPayload]);

  const loadTranscript = React.useCallback(async (conversationId: string) => {
    setLoadingTranscript(true);
    setTranscript([]);
    try {
      const response = await fetch(
        `/api/demo/conversations/${encodeURIComponent(conversationId)}`,
        { cache: "no-store" },
      );
      if (!response.ok) return;
      const payload = (await response.json()) as { messages?: MessageRecord[] };
      setTranscript(payload.messages ?? []);
    } finally {
      setLoadingTranscript(false);
    }
  }, []);

  const openLeadDetail = (lead: LeadRecord) => {
    setSelectedLead(lead);
    setDraftLeadStatus(lead.leadStatus);
    setDraftInternalNotes(lead.internalNotes ?? "");
    setSelectedConversationId(lead.conversationId);
    if (lead.conversationId) {
      void loadTranscript(lead.conversationId);
    } else {
      setTranscript([]);
    }
  };

  const openConversationDetail = (conversationId: string) => {
    setSelectedLead(null);
    setSelectedConversationId(conversationId);
    void loadTranscript(conversationId);
  };

  const closeDetailDrawer = () => {
    setSelectedLead(null);
    setSelectedConversationId(null);
    setTranscript([]);
  };

  const handleSaveLeadWorkflow = async (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();
    if (!selectedLead || savingLeadUpdate) return;
    setSavingLeadUpdate(true);

    try {
      const response = await fetch(
        `/api/demo/leads/${encodeURIComponent(selectedLead.id)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            leadStatus: draftLeadStatus,
            internalNotes: draftInternalNotes,
          }),
        },
      );
      const payload = (await response.json()) as {
        lead?: LeadRecord;
        error?: string;
      };
      if (!response.ok || !payload.lead) {
        throw new Error(payload.error ?? "Unable to update lead.");
      }

      setSelectedLead(payload.lead);
      setData((prev) =>
        prev
          ? {
              ...prev,
              leads: prev.leads.map((item) =>
                item.id === payload.lead!.id ? payload.lead! : item,
              ),
            }
          : prev,
      );
      toast.success("Lead workflow updated.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Unable to save lead.");
    } finally {
      setSavingLeadUpdate(false);
    }
  };

  const locationsById = React.useMemo(() => {
    const map = new Map<string, string>();
    for (const loc of data?.locations ?? []) {
      map.set(loc.id, loc.name);
    }
    return map;
  }, [data?.locations]);

  const leads = React.useMemo(() => data?.leads ?? [], [data?.leads]);
  const conversations = data?.conversations ?? [];
  const locations = data?.locations ?? [];

  const locationFilteredLeads = React.useMemo(() => {
    if (locationFilter === "all") return leads;
    if (locationFilter === "unspecified") {
      return leads.filter((l) => l.locationId === null);
    }
    return leads.filter((l) => l.locationId === locationFilter);
  }, [leads, locationFilter]);

  const renderLeadRows = (filteredLeads: LeadRecord[]) => {
    if (filteredLeads.length === 0) {
      return (
        <TableRow className="hover:bg-transparent">
          <TableCell colSpan={6} className="p-6">
            <EmptyState
              icon={<Inbox className="size-5" aria-hidden="true" />}
              title="No matching enquiries"
              description="Open the interactive demo assistant, ask a storage question, and submit a consented enquiry to see it appear here live."
              action={
                <Link
                  href="/demo"
                  className={buttonVariants({ variant: "highlight" })}
                >
                  Open demo assistant
                </Link>
              }
            />
          </TableCell>
        </TableRow>
      );
    }

    return filteredLeads.map((lead) => {
      const locationLabel = lead.locationId
        ? (locationsById.get(lead.locationId) ?? "Specified site")
        : "Not specified";
      return (
        <TableRow
          key={lead.id}
          className="cursor-pointer"
          onClick={() => openLeadDetail(lead)}
        >
          <TableCell>
            <p className="font-medium text-brand-navy">
              {lead.visitorName ?? "Unnamed visitor"}
            </p>
            <p className="text-xs text-muted-foreground">
              {lead.email ?? lead.phone ?? "No contact"}
            </p>
          </TableCell>
          <TableCell className="text-sm text-foreground">
            {locationLabel}
          </TableCell>
          <TableCell className="text-sm text-muted-foreground">
            {lead.storageRequirement
              ? (REQUIREMENT_LABELS[lead.storageRequirement] ??
                lead.storageRequirement)
              : "Not specified"}
            {lead.propertyOrSpaceSize ? ` · ${lead.propertyOrSpaceSize}` : ""}
          </TableCell>
          <TableCell className="text-sm text-muted-foreground">
            {lead.moveInDate ?? "Not specified"}
          </TableCell>
          <TableCell>
            {lead.consentToContact ? (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-green-800">
                <CheckCircle2 className="size-3.5 text-success" />
                {formatTimestamp(lead.consentTimestamp)}
              </span>
            ) : (
              <span className="text-xs text-muted-foreground">None</span>
            )}
          </TableCell>
          <TableCell className="text-right">
            <Badge
              variant="secondary"
              className={LEAD_STATUS_STYLES[lead.leadStatus]}
            >
              {LEAD_STATUS_LABELS[lead.leadStatus]}
            </Badge>
          </TableCell>
        </TableRow>
      );
    });
  };

  return (
    <div className="flex min-h-screen bg-background">
      {/* Desktop marine sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-sidebar-border md:block">
        <div className="sticky top-0 h-screen">
          <SidebarContent
            activeSection={activeSection}
            leadCount={leads.length}
            conversationCount={conversations.length}
          />
        </div>
      </aside>

      {/* Main workspace */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-card/90 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="md:hidden">
              <Sheet>
                <SheetTrigger
                  render={
                    <Button
                      variant="outline"
                      size="icon"
                      aria-label="Open dashboard menu"
                    />
                  }
                >
                  <Menu className="size-4" aria-hidden="true" />
                </SheetTrigger>
                <SheetContent
                  side="left"
                  className="w-64 border-r border-sidebar-border bg-sidebar p-0 text-sidebar-foreground"
                >
                  <SheetHeader className="sr-only">
                    <SheetTitle>Dashboard navigation</SheetTitle>
                  </SheetHeader>
                  <SidebarContent
                    activeSection={activeSection}
                    leadCount={leads.length}
                    conversationCount={conversations.length}
                  />
                </SheetContent>
              </Sheet>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-base font-semibold tracking-tight text-brand-navy">
                {SECTION_TITLES[activeSection]}
              </h1>
              <Badge
                variant="secondary"
                className="bg-brand-orange-tint text-brand-orange-ink"
              >
                Demo
              </Badge>
              {data ? (
                <Badge
                  variant="outline"
                  className="hidden text-xs text-muted-foreground sm:inline-flex"
                >
                  <Database className="size-3" aria-hidden="true" />
                  {data.runtime.persistenceMode === "supabase"
                    ? "Supabase PostgreSQL"
                    : "Local Demo Store"}
                </Badge>
              ) : null}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => void fetchDashboard()}
              disabled={loading}
            >
              <RefreshCw
                className={cn("size-3.5", loading && "animate-spin")}
                aria-hidden="true"
              />
              Refresh
            </Button>
            <Link
              href="/demo"
              className={buttonVariants({ variant: "default", size: "sm" })}
            >
              Open demo chat
              <ExternalLink className="size-3.5" aria-hidden="true" />
            </Link>
          </div>
        </header>

        <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 p-4 sm:p-6 lg:p-8">
          {error ? (
            <Alert variant="destructive">
              <AlertCircle className="size-4" aria-hidden="true" />
              <AlertTitle>Unable to load demo workspace</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : null}

          {activeSection === "overview" ? (
            <>
              {/* KPI metric cards */}
              <div className="grid gap-4 sm:grid-cols-3">
                <Card className="shadow-2xs">
                  <CardHeader className="flex flex-row items-center justify-between pb-2">
                    <CardDescription className="text-xs font-medium uppercase tracking-wide">
                      Captured leads
                    </CardDescription>
                    <div className="flex size-8 items-center justify-center rounded-lg bg-brand-blue-tint text-brand-blue">
                      <Inbox className="size-4" aria-hidden="true" />
                    </div>
                  </CardHeader>
                  <CardContent>
                    {loading ? (
                      <Skeleton className="h-8 w-16" />
                    ) : (
                      <p className="text-3xl font-semibold tracking-tight text-brand-navy tabular-nums">
                        {leads.length}
                      </p>
                    )}
                    <p className="mt-1 text-xs text-muted-foreground">
                      Validated with explicit contact consent
                    </p>
                  </CardContent>
                </Card>

                <Card className="shadow-2xs">
                  <CardHeader className="flex flex-row items-center justify-between pb-2">
                    <CardDescription className="text-xs font-medium uppercase tracking-wide">
                      Active locations
                    </CardDescription>
                    <div className="flex size-8 items-center justify-center rounded-lg bg-brand-blue-tint text-brand-blue">
                      <MapPin className="size-4" aria-hidden="true" />
                    </div>
                  </CardHeader>
                  <CardContent>
                    {loading ? (
                      <Skeleton className="h-8 w-16" />
                    ) : (
                      <p className="text-3xl font-semibold tracking-tight text-brand-navy tabular-nums">
                        {locations.length}
                      </p>
                    )}
                    <p className="mt-1 text-xs text-muted-foreground">
                      {locations.map((loc) => loc.name).join(" · ") ||
                        "Seeded locations"}
                    </p>
                  </CardContent>
                </Card>

                <Card className="shadow-2xs">
                  <CardHeader className="flex flex-row items-center justify-between pb-2">
                    <CardDescription className="text-xs font-medium uppercase tracking-wide">
                      Conversations
                    </CardDescription>
                    <div className="flex size-8 items-center justify-center rounded-lg bg-brand-blue-tint text-brand-blue">
                      <MessageSquareText className="size-4" aria-hidden="true" />
                    </div>
                  </CardHeader>
                  <CardContent>
                    {loading ? (
                      <Skeleton className="h-8 w-16" />
                    ) : (
                      <p className="text-3xl font-semibold tracking-tight text-brand-navy tabular-nums">
                        {conversations.length}
                      </p>
                    )}
                    <p className="mt-1 text-xs text-muted-foreground">
                      {data?.runtime.aiMode === "live_openai"
                        ? "Live OpenAI Responses API"
                        : "Deterministic Demo Mode"}
                    </p>
                  </CardContent>
                </Card>
              </div>

              <Card className="shadow-2xs">
                <CardHeader className="border-b border-border pb-4">
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <div>
                      <CardTitle className="text-brand-navy">
                        Submitted storage enquiries
                      </CardTitle>
                      <CardDescription>
                        Click any lead to update status, save staff follow-up
                        notes, and review the full chat transcript.
                      </CardDescription>
                    </div>
                    <div className="flex items-center gap-2">
                      <Label
                        htmlFor="dashboard-location-filter"
                        className="sr-only"
                      >
                        Filter by location
                      </Label>
                      <select
                        id="dashboard-location-filter"
                        value={locationFilter}
                        onChange={(e) => setLocationFilter(e.target.value)}
                        className="flex h-8 rounded-lg border border-input bg-card px-2.5 text-xs text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                      >
                        <option value="all">All locations</option>
                        {locations.map((loc) => (
                          <option key={loc.id} value={loc.id}>
                            {loc.name}
                          </option>
                        ))}
                        <option value="unspecified">Location unspecified</option>
                      </select>
                      <Badge variant="outline" className="font-mono text-xs">
                        {locationFilteredLeads.length}
                      </Badge>
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="pt-4">
                  {loading ? (
                    <div className="space-y-3">
                      <Skeleton className="h-10 w-full" />
                      <Skeleton className="h-12 w-full" />
                      <Skeleton className="h-12 w-full" />
                    </div>
                  ) : (
                    <Tabs defaultValue="all">
                      <TabsList className="flex-wrap">
                        <TabsTrigger value="all">
                          All ({locationFilteredLeads.length})
                        </TabsTrigger>
                        {LEAD_STATUSES.map((status) => (
                          <TabsTrigger key={status} value={status}>
                            {LEAD_STATUS_LABELS[status]} (
                            {
                              locationFilteredLeads.filter(
                                (l) => l.leadStatus === status,
                              ).length
                            }
                            )
                          </TabsTrigger>
                        ))}
                      </TabsList>

                      {(["all", ...LEAD_STATUSES] as const).map((tab) => {
                        const subset =
                          tab === "all"
                            ? locationFilteredLeads
                            : locationFilteredLeads.filter(
                                (l) => l.leadStatus === tab,
                              );
                        return (
                          <TabsContent key={tab} value={tab} className="mt-4">
                            <div className="overflow-hidden rounded-lg border border-border">
                              <Table>
                                <TableHeader>
                                  <TableRow className="bg-muted/60 hover:bg-muted/60">
                                    <TableHead>Visitor</TableHead>
                                    <TableHead>Location</TableHead>
                                    <TableHead>Requirement</TableHead>
                                    <TableHead>Move-in</TableHead>
                                    <TableHead>Consent</TableHead>
                                    <TableHead className="text-right">
                                      Status
                                    </TableHead>
                                  </TableRow>
                                </TableHeader>
                                <TableBody>{renderLeadRows(subset)}</TableBody>
                              </Table>
                            </div>
                          </TabsContent>
                        );
                      })}
                    </Tabs>
                  )}
                </CardContent>
              </Card>
            </>
          ) : activeSection === "conversations" ? (
            <Card className="shadow-2xs">
              <CardHeader className="border-b border-border pb-4">
                <CardTitle className="text-brand-navy">
                  Widget conversations
                </CardTitle>
                <CardDescription>
                  All conversations scoped to Harbourside Self Storage (Demo).
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-4">
                {conversations.length === 0 ? (
                  <EmptyState
                    icon={
                      <MessageSquareText className="size-5" aria-hidden="true" />
                    }
                    title="No conversations started yet"
                    description="Start a chat in the interactive demo to inspect transcripts and cited approved knowledge sources."
                    action={
                      <Link
                        href="/demo"
                        className={buttonVariants({ variant: "highlight" })}
                      >
                        Start demo conversation
                      </Link>
                    }
                  />
                ) : (
                  <div className="overflow-hidden rounded-lg border border-border">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-muted/60 hover:bg-muted/60">
                          <TableHead>Conversation ID</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Started</TableHead>
                          <TableHead className="text-right">Action</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {conversations.map((conv) => (
                          <TableRow key={conv.id}>
                            <TableCell className="font-mono text-xs text-brand-navy">
                              {conv.id.slice(0, 8)}
                            </TableCell>
                            <TableCell>
                              <Badge variant="secondary" className="capitalize">
                                {conv.status.replace("_", " ")}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-xs text-muted-foreground">
                              {formatTimestamp(conv.createdAt)}
                            </TableCell>
                            <TableCell className="text-right">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => openConversationDetail(conv.id)}
                              >
                                View transcript
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          ) : activeSection === "knowledge" ? (
            <KnowledgePanel />
          ) : activeSection === "widget" ? (
            <DemoWidgetPanel />
          ) : (
            <SettingsUsagePanel />
          )}
        </main>
      </div>

      {/* Lead Workflow & Conversation Transcript Slide-over Drawer */}
      <Sheet
        open={Boolean(selectedLead || selectedConversationId)}
        onOpenChange={(open) => {
          if (!open) closeDetailDrawer();
        }}
      >
        <SheetContent
          side="right"
          className="w-full overflow-y-auto bg-card sm:max-w-xl"
        >
          <SheetHeader className="border-b border-border pb-4">
            <SheetTitle className="text-brand-navy">
              {selectedLead
                ? (selectedLead.visitorName ?? "Storage Enquiry")
                : "Conversation Transcript"}
            </SheetTitle>
            <SheetDescription>
              {selectedLead
                ? `Submitted ${formatTimestamp(selectedLead.createdAt)}`
                : "Messages and cited approved sources scoped to Harbourside Self Storage (Demo)."}
            </SheetDescription>
          </SheetHeader>

          <div className="space-y-6 p-4">
            {selectedLead ? (
              <div className="space-y-5">
                {/* Staff Lead Workflow Controls */}
                <form
                  onSubmit={handleSaveLeadWorkflow}
                  className="space-y-3 rounded-xl border border-border bg-background p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <Label
                      htmlFor="drawer-lead-status"
                      className="text-xs font-semibold uppercase tracking-wide text-brand-navy"
                    >
                      Lead status &amp; staff notes
                    </Label>
                    <Badge
                      variant="secondary"
                      className={LEAD_STATUS_STYLES[selectedLead.leadStatus]}
                    >
                      {LEAD_STATUS_LABELS[selectedLead.leadStatus]}
                    </Badge>
                  </div>

                  <select
                    id="drawer-lead-status"
                    value={draftLeadStatus}
                    onChange={(e) =>
                      setDraftLeadStatus(e.target.value as LeadStatus)
                    }
                    className="flex h-9 w-full rounded-lg border border-input bg-card px-3 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                  >
                    {LEAD_STATUSES.map((status) => (
                      <option key={status} value={status}>
                        {LEAD_STATUS_LABELS[status]}
                      </option>
                    ))}
                  </select>

                  <Textarea
                    aria-label="Internal staff follow-up notes"
                    rows={2}
                    value={draftInternalNotes}
                    onChange={(e) => setDraftInternalNotes(e.target.value)}
                    placeholder="Record staff callback notes, quoted unit size, or outcome..."
                    className="bg-card text-xs"
                  />

                  <Button
                    type="submit"
                    size="sm"
                    disabled={savingLeadUpdate}
                    className="w-full"
                  >
                    {savingLeadUpdate ? (
                      <>
                        <Loader2 className="size-3.5 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      "Save status & notes"
                    )}
                  </Button>
                </form>

                {/* Structured fields */}
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="rounded-xl border border-border bg-background p-3">
                    <p className="text-muted-foreground">Email</p>
                    <p className="mt-0.5 font-medium text-foreground">
                      {selectedLead.email ?? "Not provided"}
                    </p>
                  </div>
                  <div className="rounded-xl border border-border bg-background p-3">
                    <p className="text-muted-foreground">Phone</p>
                    <p className="mt-0.5 font-medium text-foreground">
                      {selectedLead.phone ?? "Not provided"}
                    </p>
                  </div>
                  <div className="rounded-xl border border-border bg-background p-3">
                    <p className="text-muted-foreground">Preferred location</p>
                    <p className="mt-0.5 font-medium text-foreground">
                      {selectedLead.locationId
                        ? (locationsById.get(selectedLead.locationId) ??
                          "Specified")
                        : "Not provided"}
                    </p>
                  </div>
                  <div className="rounded-xl border border-border bg-background p-3">
                    <p className="text-muted-foreground">Storage requirement</p>
                    <p className="mt-0.5 font-medium text-foreground">
                      {selectedLead.storageRequirement
                        ? (REQUIREMENT_LABELS[
                            selectedLead.storageRequirement
                          ] ?? selectedLead.storageRequirement)
                        : "Not provided"}
                    </p>
                  </div>
                  <div className="rounded-xl border border-border bg-background p-3">
                    <p className="text-muted-foreground">
                      Space / property size
                    </p>
                    <p className="mt-0.5 font-medium text-foreground">
                      {selectedLead.propertyOrSpaceSize ?? "Not provided"}
                    </p>
                  </div>
                  <div className="rounded-xl border border-border bg-background p-3">
                    <p className="text-muted-foreground">Move-in timing</p>
                    <p className="mt-0.5 font-medium text-foreground">
                      {selectedLead.moveInDate ?? "Not provided"}
                    </p>
                  </div>
                  <div className="rounded-xl border border-border bg-background p-3">
                    <p className="text-muted-foreground">Expected duration</p>
                    <p className="mt-0.5 font-medium text-foreground">
                      {selectedLead.expectedDuration ?? "Not provided"}
                    </p>
                  </div>
                  <div className="rounded-xl border border-border bg-background p-3">
                    <p className="text-muted-foreground">Contact consent</p>
                    <p className="mt-0.5 font-medium text-green-800">
                      {selectedLead.consentToContact
                        ? `Yes · ${formatTimestamp(selectedLead.consentTimestamp)}`
                        : "No"}
                    </p>
                  </div>
                </div>

                {selectedLead.additionalNotes ? (
                  <div className="rounded-xl border border-border bg-background p-3 text-xs">
                    <p className="text-muted-foreground">Visitor notes</p>
                    <p className="mt-1 whitespace-pre-line text-foreground">
                      {selectedLead.additionalNotes}
                    </p>
                  </div>
                ) : null}

                <Separator />
              </div>
            ) : null}

            {/* Linked Conversation History */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-brand-navy">
                  Conversation transcript
                </h3>
                {selectedConversationId ? (
                  <Badge variant="outline" className="font-mono text-[11px]">
                    {selectedConversationId.slice(0, 8)}
                  </Badge>
                ) : null}
              </div>

              {loadingTranscript ? (
                <div className="space-y-2.5">
                  <Skeleton className="h-14 w-full" />
                  <Skeleton className="h-20 w-full" />
                </div>
              ) : !selectedConversationId ? (
                <p className="rounded-xl border border-dashed border-border p-4 text-xs text-muted-foreground">
                  This enquiry was submitted directly through the form without a
                  prior chat transcript.
                </p>
              ) : transcript.length === 0 ? (
                <p className="rounded-xl border border-dashed border-border p-4 text-xs text-muted-foreground">
                  No messages found for this conversation.
                </p>
              ) : (
                <div className="space-y-3">
                  {transcript.map((msg) => (
                    <div
                      key={msg.id}
                      className={cn(
                        "rounded-xl border p-3.5 text-xs leading-relaxed",
                        msg.role === "visitor"
                          ? "border-brand-blue/25 bg-brand-blue-tint/60 text-brand-navy"
                          : "border-border bg-background text-foreground",
                      )}
                    >
                      <div className="mb-1 flex items-center justify-between text-[11px] text-muted-foreground">
                        <span className="font-semibold uppercase tracking-wide text-brand-navy">
                          {msg.role === "visitor" ? "Visitor" : "Assistant"}
                        </span>
                        <span>{formatTimestamp(msg.createdAt)}</span>
                      </div>
                      <p className="whitespace-pre-line">{msg.content}</p>
                      {msg.sourceReferences.length > 0 ? (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {msg.sourceReferences.map((ref) => (
                            <Badge
                              key={ref.chunkId}
                              variant="secondary"
                              className="bg-brand-blue-tint text-[10px] text-brand-navy"
                            >
                              <FileText
                                className="size-2.5 text-brand-blue"
                                aria-hidden="true"
                              />
                              {ref.sourceTitle}
                            </Badge>
                          ))}
                        </div>
                      ) : null}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 rounded-xl border border-border bg-muted/40 px-3.5 py-2.5 text-[11px] text-muted-foreground">
              <ShieldCheck
                className="size-3.5 shrink-0 text-brand-blue"
                aria-hidden="true"
              />
              <span>
                Strictly scoped to Harbourside Self Storage (Demo). Other
                tenants&apos; records cannot be queried from this view.
              </span>
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}

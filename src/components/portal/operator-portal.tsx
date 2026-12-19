"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  FileText,
  Inbox,
  LayoutDashboard,
  Loader2,
  LogOut,
  Mail,
  MapPin,
  Menu,
  MessageSquareText,
  Palette,
  Pencil,
  Plus,
  RefreshCw,
  Settings,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import { LEAD_STATUSES, type LeadStatus } from "@/domain/leads/schema";
import { StorageLeadLogo } from "@/components/brand/logo";
import { PrivacySettingsPanel } from "@/components/portal/privacy-settings-panel";
import { WidgetSettingsPanel } from "@/components/widget/widget-settings-panel";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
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
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

export type PortalSection =
  | "overview"
  | "leads"
  | "conversations"
  | "locations"
  | "knowledge"
  | "widget"
  | "settings";

interface PortalLeadRow {
  id: string;
  location_id: string | null;
  conversation_id: string | null;
  visitor_name: string | null;
  email: string | null;
  phone: string | null;
  storage_requirement: string | null;
  property_or_space_size: string | null;
  move_in_date: string | null;
  expected_duration: string | null;
  consent_to_contact: boolean;
  consent_timestamp: string | null;
  additional_notes: string | null;
  internal_notes: string | null;
  lead_status: LeadStatus;
  created_at: string;
}

interface PortalOverviewPayload {
  business: {
    id: string;
    name: string;
    contactEmail: string;
    timezone: string;
    monthlyConversationLimit: number;
    dataRetentionDays?: number;
  };
  permissions: {
    canManage: boolean;
    isAgencyUser: boolean;
  };
  locations: Array<{
    id: string;
    name: string;
    address_summary: string | null;
    timezone: string;
  }>;
  widgets: Array<{
    id: string;
    public_widget_id: string;
    assistant_name: string;
    welcome_message: string;
    suggested_questions: string[];
    primary_color: string;
    logo_url: string | null;
    allowed_origins: string[];
  }>;
  leads: PortalLeadRow[];
  conversations: Array<{
    id: string;
    location_id?: string | null;
    status: string;
    created_at: string;
    updated_at?: string;
  }>;
  knowledgeSources: Array<{
    id: string;
    location_id?: string | null;
    title: string;
    content: string;
    source_type: string;
    status: string;
    is_active: boolean;
  }>;
  notificationDestinations?: Array<{
    id: string;
    location_id?: string | null;
    recipient_email: string;
    is_active: boolean;
  }>;
  usage: {
    conversationsThisMonth: number;
    monthlyConversationLimit: number;
  };
}

const PORTAL_NAV: Array<{
  key: PortalSection;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { key: "overview", label: "Overview", icon: LayoutDashboard },
  { key: "leads", label: "Leads", icon: Inbox },
  { key: "conversations", label: "Conversations", icon: MessageSquareText },
  { key: "locations", label: "Locations", icon: MapPin },
  { key: "knowledge", label: "Knowledge", icon: BookOpen },
  { key: "widget", label: "Widget & Embed", icon: Palette },
  { key: "settings", label: "Settings", icon: Settings },
];

function PortalSidebar({
  businessId,
  businessName,
  isAgencyUser,
  activeSection,
  onLogout,
}: {
  businessId: string;
  businessName: string;
  isAgencyUser: boolean;
  activeSection: PortalSection;
  onLogout: () => void;
}) {
  const getHref = (key: PortalSection) =>
    key === "overview" ? `/portal/${businessId}` : `/portal/${businessId}/${key}`;

  return (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      <div className="flex h-16 items-center border-b border-sidebar-border px-5">
        <Link href="/">
          <StorageLeadLogo variant="light" showTag />
        </Link>
      </div>

      <div className="px-4 pt-4 space-y-2">
        {isAgencyUser ? (
          <Link
            href="/agency"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 hover:text-white"
          >
            <ArrowLeft className="size-3.5" />
            Back to Agency Workspace
          </Link>
        ) : null}
        <div className="rounded-xl border border-sidebar-border bg-sidebar-accent/70 px-3.5 py-2.5">
          <p className="text-[11px] font-medium uppercase tracking-wider text-slate-300">
            Operator Portal
          </p>
          <p className="mt-0.5 truncate text-sm font-medium text-white">
            {businessName}
          </p>
        </div>
      </div>

      <nav aria-label="Operator navigation" className="flex-1 space-y-1 p-3">
        {PORTAL_NAV.map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.key;
          return (
            <Link
              key={item.key}
              href={getHref(item.key)}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "relative flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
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
              <Icon className="size-4" aria-hidden="true" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <Separator className="bg-sidebar-border" />
      <div className="p-3">
        <button
          type="button"
          onClick={onLogout}
          className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
        >
          <LogOut className="size-4" aria-hidden="true" />
          Sign out
        </button>
      </div>
    </div>
  );
}

export function OperatorPortal({
  businessId,
  section = "overview",
}: {
  businessId: string;
  section?: PortalSection;
}) {
  const router = useRouter();
  const [data, setData] = React.useState<PortalOverviewPayload | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const [selectedLead, setSelectedLead] = React.useState<PortalLeadRow | null>(
    null,
  );
  const [draftStatus, setDraftStatus] = React.useState<LeadStatus>("new");
  const [draftNotes, setDraftNotes] = React.useState("");
  const [savingLead, setSavingLead] = React.useState(false);

  const [transcript, setTranscript] = React.useState<
    Array<{ id: string; role: string; content: string; created_at: string }>
  >([]);
  const [loadingTranscript, setLoadingTranscript] = React.useState(false);

  // Conversation transcript drawer (from Conversations tab)
  const [selectedConversation, setSelectedConversation] = React.useState<{
    id: string;
    status: string;
    created_at: string;
  } | null>(null);
  const [convTranscript, setConvTranscript] = React.useState<
    Array<{ id: string; role: string; content: string; created_at: string }>
  >([]);
  const [loadingConvTranscript, setLoadingConvTranscript] =
    React.useState(false);

  // Add / Edit knowledge source dialog
  const [ksDialogOpen, setKsDialogOpen] = React.useState(false);
  const [editingKsId, setEditingKsId] = React.useState<string | null>(null);
  const [ksTitle, setKsTitle] = React.useState("");
  const [ksContent, setKsContent] = React.useState("");
  const [ksType, setKsType] = React.useState<"faq" | "policy" | "location_info">(
    "faq",
  );
  const [ksStatus, setKsStatus] = React.useState<"approved" | "draft">(
    "approved",
  );
  const [ksLocationId, setKsLocationId] = React.useState("");
  const [savingKs, setSavingKs] = React.useState(false);
  const [busyKsId, setBusyKsId] = React.useState<string | null>(null);

  // Add location dialog
  const [locDialogOpen, setLocDialogOpen] = React.useState(false);
  const [locName, setLocName] = React.useState("");
  const [locAddress, setLocAddress] = React.useState("");
  const [savingLoc, setSavingLoc] = React.useState(false);

  const fetchPortalPayload = React.useCallback(async () => {
    const response = await fetch(
      `/api/businesses/${encodeURIComponent(businessId)}/overview`,
      { cache: "no-store" },
    );
    if (response.status === 401) {
      router.push(`/login?next=/portal/${businessId}`);
      throw new Error("Please sign in.");
    }
    const payload = (await response.json()) as PortalOverviewPayload & {
      error?: string;
    };
    if (!response.ok) {
      throw new Error(payload.error ?? "Unable to load operator portal.");
    }
    return payload;
  }, [businessId, router]);

  React.useEffect(() => {
    let active = true;
    fetchPortalPayload()
      .then((payload) => {
        if (!active) return;
        setData(payload);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load operator portal.",
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchPortalPayload]);

  const reload = async () => {
    setLoading(true);
    try {
      const payload = await fetchPortalPayload();
      setData(payload);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to refresh.");
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  };

  const openLead = async (lead: PortalLeadRow) => {
    setSelectedLead(lead);
    setDraftStatus(lead.lead_status);
    setDraftNotes(lead.internal_notes ?? "");
    setTranscript([]);

    if (lead.conversation_id) {
      setLoadingTranscript(true);
      try {
        const res = await fetch(
          `/api/businesses/${encodeURIComponent(businessId)}/conversations/${encodeURIComponent(lead.conversation_id)}`,
          { cache: "no-store" },
        );
        if (res.ok) {
          const payload = (await res.json()) as {
            messages?: Array<{
              id: string;
              role: string;
              content: string;
              created_at: string;
            }>;
          };
          setTranscript(payload.messages ?? []);
        }
      } finally {
        setLoadingTranscript(false);
      }
    }
  };

  const handleUpdateLead = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedLead || savingLead) return;
    setSavingLead(true);
    try {
      const res = await fetch(
        `/api/businesses/${encodeURIComponent(businessId)}/leads/${encodeURIComponent(selectedLead.id)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            leadStatus: draftStatus,
            internalNotes: draftNotes,
          }),
        },
      );
      if (!res.ok) throw new Error("Unable to save lead.");
      toast.success("Lead updated.");
      setSelectedLead(null);
      await reload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Unable to save lead.");
    } finally {
      setSavingLead(false);
    }
  };

  const openConversation = async (conv: {
    id: string;
    status: string;
    created_at: string;
  }) => {
    setSelectedConversation(conv);
    setConvTranscript([]);
    setLoadingConvTranscript(true);
    try {
      const res = await fetch(
        `/api/businesses/${encodeURIComponent(businessId)}/conversations/${encodeURIComponent(conv.id)}`,
        { cache: "no-store" },
      );
      if (res.ok) {
        const payload = (await res.json()) as {
          messages?: Array<{
            id: string;
            role: string;
            content: string;
            created_at: string;
          }>;
        };
        setConvTranscript(payload.messages ?? []);
      }
    } finally {
      setLoadingConvTranscript(false);
    }
  };

  const openAddKnowledge = () => {
    setEditingKsId(null);
    setKsTitle("");
    setKsContent("");
    setKsType("faq");
    setKsStatus("approved");
    setKsLocationId("");
    setKsDialogOpen(true);
  };

  const openEditKnowledge = (
    src: PortalOverviewPayload["knowledgeSources"][number],
  ) => {
    setEditingKsId(src.id);
    setKsTitle(src.title);
    setKsContent(src.content);
    setKsType(
      src.source_type === "policy" || src.source_type === "location_info"
        ? src.source_type
        : "faq",
    );
    setKsStatus(src.status === "draft" ? "draft" : "approved");
    setKsLocationId(src.location_id ?? "");
    setKsDialogOpen(true);
  };

  const handleSaveKnowledge = async (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();
    if (savingKs) return;
    setSavingKs(true);
    try {
      const url = editingKsId
        ? `/api/businesses/${encodeURIComponent(businessId)}/knowledge/${encodeURIComponent(editingKsId)}`
        : `/api/businesses/${encodeURIComponent(businessId)}/knowledge`;

      const res = await fetch(url, {
        method: editingKsId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sourceType: ksType,
          title: ksTitle,
          content: ksContent,
          status: ksStatus,
          locationId: ksLocationId || null,
        }),
      });
      const payload = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(payload.error ?? "Unable to save knowledge.");
      setKsDialogOpen(false);
      setEditingKsId(null);
      setKsTitle("");
      setKsContent("");
      toast.success(
        editingKsId
          ? "Knowledge source updated and re-indexed."
          : "Knowledge source added and indexed.",
      );
      await reload();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Unable to save knowledge.",
      );
    } finally {
      setSavingKs(false);
    }
  };

  const handleQuickPatchKnowledge = async (
    sourceId: string,
    patch: { status?: "approved" | "draft"; isActive?: boolean },
    successMessage: string,
  ) => {
    setBusyKsId(sourceId);
    try {
      const res = await fetch(
        `/api/businesses/${encodeURIComponent(businessId)}/knowledge/${encodeURIComponent(sourceId)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(patch),
        },
      );
      if (!res.ok) {
        const payload = (await res.json().catch(() => ({}))) as {
          error?: string;
        };
        throw new Error(payload.error ?? "Unable to update knowledge source.");
      }
      toast.success(successMessage);
      await reload();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Unable to update knowledge.",
      );
    } finally {
      setBusyKsId(null);
    }
  };

  const handleReindexKnowledge = async (sourceId: string) => {
    setBusyKsId(sourceId);
    try {
      const res = await fetch(
        `/api/businesses/${encodeURIComponent(businessId)}/knowledge/${encodeURIComponent(sourceId)}/reindex`,
        { method: "POST" },
      );
      if (!res.ok) throw new Error("Unable to re-index knowledge source.");
      toast.success("Knowledge source re-indexed.");
      await reload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Re-index failed.");
    } finally {
      setBusyKsId(null);
    }
  };

  const handleAddLocation = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (savingLoc) return;
    setSavingLoc(true);
    try {
      const res = await fetch(
        `/api/agency/businesses/${encodeURIComponent(businessId)}/locations`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: locName,
            addressSummary: locAddress || null,
            timezone: data?.business.timezone ?? "Europe/London",
          }),
        },
      );
      const payload = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(payload.error ?? "Unable to add location.");
      setLocDialogOpen(false);
      setLocName("");
      setLocAddress("");
      toast.success("Storage location added.");
      await reload();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Unable to add location.",
      );
    } finally {
      setSavingLoc(false);
    }
  };

  const canManage = Boolean(data?.permissions.canManage);
  const locationMap = new Map(
    (data?.locations ?? []).map((loc) => [loc.id, loc.name]),
  );

  return (
    <div className="flex min-h-screen bg-background">
      <aside className="hidden w-64 shrink-0 border-r border-sidebar-border md:block">
        <div className="sticky top-0 h-screen">
          <PortalSidebar
            businessId={businessId}
            businessName={data?.business.name ?? "Storage Portal"}
            isAgencyUser={Boolean(data?.permissions.isAgencyUser)}
            activeSection={section}
            onLogout={() => void handleLogout()}
          />
        </div>
      </aside>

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
                      aria-label="Open portal menu"
                    />
                  }
                >
                  <Menu className="size-4" />
                </SheetTrigger>
                <SheetContent
                  side="left"
                  className="w-64 border-r border-sidebar-border bg-sidebar p-0"
                >
                  <SheetHeader className="sr-only">
                    <SheetTitle>Operator navigation</SheetTitle>
                  </SheetHeader>
                  <PortalSidebar
                    businessId={businessId}
                    businessName={data?.business.name ?? "Storage Portal"}
                    isAgencyUser={Boolean(data?.permissions.isAgencyUser)}
                    activeSection={section}
                    onLogout={() => void handleLogout()}
                  />
                </SheetContent>
              </Sheet>
            </div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-semibold tracking-tight text-brand-navy">
                {data?.business.name ?? "Operator Portal"}
              </h1>
              <Badge variant="outline" className="text-xs">
                {canManage ? "Admin access" : "Staff access"}
              </Badge>
            </div>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={() => void reload()}
            disabled={loading}
          >
            <RefreshCw
              className={cn("size-3.5", loading && "animate-spin")}
            />
            Refresh
          </Button>
        </header>

        <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 p-4 sm:p-6 lg:p-8">
          {error ? (
            <Alert variant="destructive">
              <AlertCircle className="size-4" />
              <AlertTitle>Access error</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : loading && !data ? (
            <Skeleton className="h-72 rounded-xl" />
          ) : section === "overview" || section === "leads" ? (
            <>
              <div className="grid gap-4 sm:grid-cols-3">
                <Card className="shadow-2xs">
                  <CardHeader className="pb-2">
                    <CardDescription className="text-xs font-medium uppercase tracking-wide">
                      Enquiries captured
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p className="text-3xl font-semibold text-brand-navy tabular-nums">
                      {data?.leads.length ?? 0}
                    </p>
                  </CardContent>
                </Card>
                <Card className="shadow-2xs">
                  <CardHeader className="pb-2">
                    <CardDescription className="text-xs font-medium uppercase tracking-wide">
                      Conversations (this month)
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p className="text-3xl font-semibold text-brand-navy tabular-nums">
                      {data?.usage.conversationsThisMonth ?? 0} /{" "}
                      {data?.usage.monthlyConversationLimit ?? 500}
                    </p>
                  </CardContent>
                </Card>
                <Card className="shadow-2xs">
                  <CardHeader className="pb-2">
                    <CardDescription className="text-xs font-medium uppercase tracking-wide">
                      Approved FAQs
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p className="text-3xl font-semibold text-brand-navy tabular-nums">
                      {(data?.knowledgeSources ?? []).filter(
                        (s) => s.status === "approved" && s.is_active,
                      ).length}
                    </p>
                  </CardContent>
                </Card>
              </div>

              <Card className="shadow-2xs">
                <CardHeader className="border-b border-border pb-4">
                  <CardTitle className="text-brand-navy">
                    Business enquiries
                  </CardTitle>
                  <CardDescription>
                    Click any lead to review requirements, update status, and
                    read the chat transcript.
                  </CardDescription>
                </CardHeader>
                <CardContent className="pt-4">
                  {(data?.leads ?? []).length === 0 ? (
                    <EmptyState
                      icon={<Inbox className="size-5" />}
                      title="No enquiries yet"
                      description="Website enquiries submitted for this storage business will appear here."
                    />
                  ) : (
                    <div className="overflow-hidden rounded-lg border border-border">
                      <Table>
                        <TableHeader>
                          <TableRow className="bg-muted/60">
                            <TableHead>Visitor</TableHead>
                            <TableHead>Location</TableHead>
                            <TableHead>Requirement</TableHead>
                            <TableHead>Consent</TableHead>
                            <TableHead className="text-right">Status</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {(data?.leads ?? []).map((lead) => (
                            <TableRow
                              key={lead.id}
                              className="cursor-pointer"
                              onClick={() => void openLead(lead)}
                            >
                              <TableCell>
                                <p className="font-medium text-brand-navy">
                                  {lead.visitor_name ?? "Unnamed visitor"}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                  {lead.email ?? lead.phone}
                                </p>
                              </TableCell>
                              <TableCell>
                                {lead.location_id
                                  ? (locationMap.get(lead.location_id) ?? "Site")
                                  : "Not specified"}
                              </TableCell>
                              <TableCell className="text-xs text-muted-foreground">
                                {lead.storage_requirement ?? "Not specified"}
                              </TableCell>
                              <TableCell>
                                {lead.consent_to_contact ? (
                                  <CheckCircle2 className="size-4 text-success" />
                                ) : (
                                  "—"
                                )}
                              </TableCell>
                              <TableCell className="text-right">
                                <Badge variant="secondary" className="capitalize">
                                  {lead.lead_status.replace("_", " ")}
                                </Badge>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  )}
                </CardContent>
              </Card>
            </>
          ) : section === "conversations" ? (
            <Card className="shadow-2xs">
              <CardHeader className="border-b border-border pb-4">
                <CardTitle className="text-brand-navy">
                  Conversations
                </CardTitle>
                <CardDescription>
                  Select any conversation to inspect the full visitor and assistant transcript.
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-4">
                {(data?.conversations ?? []).length === 0 ? (
                  <EmptyState
                    icon={<MessageSquareText className="size-5" />}
                    title="No conversations yet"
                    description="Visitor chat conversations for this business will be listed here."
                  />
                ) : (
                  <div className="space-y-2">
                    {(data?.conversations ?? []).map((conv) => (
                      <button
                        key={conv.id}
                        type="button"
                        onClick={() => void openConversation(conv)}
                        className="flex w-full cursor-pointer items-center justify-between rounded-lg border border-border bg-card px-4 py-3 text-left text-xs transition-colors hover:border-brand-blue/40 hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <div className="space-y-0.5">
                          <p className="font-mono font-medium text-brand-navy">
                            Conversation #{conv.id.slice(0, 8)}
                          </p>
                          <p className="text-[11px] text-muted-foreground">
                            {new Date(conv.created_at).toLocaleString("en-GB", {
                              dateStyle: "medium",
                              timeStyle: "short",
                            })}
                            {conv.location_id && locationMap.get(conv.location_id)
                              ? ` · ${locationMap.get(conv.location_id)}`
                              : ""}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant="secondary" className="capitalize">
                            {conv.status.replace("_", " ")}
                          </Badge>
                          <span className="text-[11px] font-medium text-brand-blue">
                            View transcript →
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          ) : section === "locations" ? (
            <Card className="shadow-2xs">
              <CardHeader className="border-b border-border pb-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <CardTitle className="text-brand-navy">Locations</CardTitle>
                    <CardDescription>
                      Storage sites linked to {data?.business.name}.
                    </CardDescription>
                  </div>
                  {canManage ? (
                    <Button
                      variant="highlight"
                      size="sm"
                      onClick={() => setLocDialogOpen(true)}
                    >
                      <Plus className="size-4" />
                      Add location
                    </Button>
                  ) : null}
                </div>
              </CardHeader>
              <CardContent className="space-y-2.5 pt-4">
                {(data?.locations ?? []).length === 0 ? (
                  <EmptyState
                    icon={<MapPin className="size-5" />}
                    title="No storage locations configured"
                    description="Add your storage sites so visitors can choose a preferred location during enquiry qualification."
                  />
                ) : (
                  (data?.locations ?? []).map((loc) => (
                    <div
                      key={loc.id}
                      className="rounded-xl border border-border bg-background p-4"
                    >
                      <p className="font-semibold text-brand-navy">{loc.name}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {loc.address_summary ?? "No address summary configured"} ·{" "}
                        {loc.timezone}
                      </p>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          ) : section === "knowledge" ? (
            <Card className="shadow-2xs">
              <CardHeader className="border-b border-border pb-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <CardTitle className="text-brand-navy">
                      Approved knowledge sources
                    </CardTitle>
                    <CardDescription>
                      {canManage
                        ? "Add, approve, edit, and re-index approved FAQs used to answer visitor enquiries."
                        : "Read-only view (business administrator permissions required to edit knowledge)."}
                    </CardDescription>
                  </div>
                  {canManage ? (
                    <Button
                      variant="highlight"
                      size="sm"
                      onClick={openAddKnowledge}
                    >
                      <Plus className="size-4" />
                      Add business information
                    </Button>
                  ) : null}
                </div>
              </CardHeader>
              <CardContent className="space-y-3 pt-4">
                {(data?.knowledgeSources ?? []).length === 0 ? (
                  <EmptyState
                    icon={<BookOpen className="size-5" />}
                    title="No approved FAQs added yet"
                    description="Add opening hours, unit size guides, security policies, and insurance rules so the assistant can answer accurately."
                  />
                ) : (
                  (data?.knowledgeSources ?? []).map((src) => {
                    const isBusy = busyKsId === src.id;
                    return (
                      <div
                        key={src.id}
                        className="rounded-xl border border-border bg-background p-4"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <p className="text-sm font-semibold text-brand-navy">
                              {src.title}
                            </p>
                            <p className="mt-0.5 text-[11px] text-muted-foreground">
                              {src.source_type.replace("_", " ")} ·{" "}
                              {src.location_id
                                ? (locationMap.get(src.location_id) ?? "Site-specific")
                                : "All locations"}
                            </p>
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Badge
                              variant={
                                src.status === "approved" && src.is_active
                                  ? "default"
                                  : "secondary"
                              }
                              className="capitalize"
                            >
                              {src.status}
                            </Badge>
                            {!src.is_active ? (
                              <Badge variant="outline">Disabled</Badge>
                            ) : null}
                          </div>
                        </div>
                        <p className="mt-2 whitespace-pre-line text-xs leading-relaxed text-muted-foreground">
                          {src.content}
                        </p>
                        {canManage ? (
                          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-border/70 pt-3">
                            <Button
                              type="button"
                              variant="outline"
                              size="xs"
                              disabled={isBusy}
                              onClick={() => openEditKnowledge(src)}
                            >
                              <Pencil className="size-3" />
                              Edit
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="xs"
                              disabled={isBusy}
                              onClick={() =>
                                void handleQuickPatchKnowledge(
                                  src.id,
                                  {
                                    status:
                                      src.status === "approved"
                                        ? "draft"
                                        : "approved",
                                  },
                                  src.status === "approved"
                                    ? "Moved to draft (hidden from assistant)."
                                    : "Approved for assistant responses.",
                                )
                              }
                            >
                              {src.status === "approved"
                                ? "Move to draft"
                                : "Approve"}
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="xs"
                              disabled={isBusy}
                              onClick={() =>
                                void handleQuickPatchKnowledge(
                                  src.id,
                                  { isActive: !src.is_active },
                                  src.is_active
                                    ? "Source disabled."
                                    : "Source re-enabled.",
                                )
                              }
                            >
                              {src.is_active ? "Disable" : "Enable"}
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="xs"
                              disabled={isBusy}
                              onClick={() => void handleReindexKnowledge(src.id)}
                            >
                              <RefreshCw
                                className={cn("size-3", isBusy && "animate-spin")}
                              />
                              Re-index
                            </Button>
                          </div>
                        ) : null}
                      </div>
                    );
                  })
                )}
              </CardContent>
            </Card>
          ) : section === "widget" ? (
            data?.widgets[0] ? (
              <WidgetSettingsPanel
                businessId={businessId}
                canEdit={canManage}
                onSaved={reload}
                widget={{
                  id: data.widgets[0].id,
                  publicWidgetId: data.widgets[0].public_widget_id,
                  assistantName: data.widgets[0].assistant_name,
                  welcomeMessage: data.widgets[0].welcome_message,
                  suggestedQuestions: Array.isArray(
                    data.widgets[0].suggested_questions,
                  )
                    ? data.widgets[0].suggested_questions
                    : [],
                  primaryColor: data.widgets[0].primary_color ?? "#3878EE",
                  logoUrl: data.widgets[0].logo_url ?? null,
                  allowedOrigins: data.widgets[0].allowed_origins ?? [],
                }}
              />
            ) : (
              <EmptyState
                icon={<Palette className="size-5" />}
                title="No widget configured"
                description="No active widget was found for this storage business."
              />
            )
          ) : (
            <div className="space-y-6">
              <Card className="shadow-2xs">
                <CardHeader>
                  <CardTitle className="text-brand-navy">
                    Business settings
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-xs">
                  <div className="rounded-xl border border-border bg-background p-4 space-y-1">
                    <p className="font-semibold text-brand-navy">
                      {data?.business.name}
                    </p>
                    <p className="text-muted-foreground">
                      Enquiries email: {data?.business.contactEmail}
                    </p>
                    <p className="text-muted-foreground">
                      Public widget ID:{" "}
                      <code className="font-mono">
                        {data?.widgets[0]?.public_widget_id ?? "—"}
                      </code>
                    </p>
                  </div>

                  {(data?.notificationDestinations ?? []).length > 0 ? (
                    <div className="rounded-xl border border-border bg-background p-4 space-y-2">
                      <p className="flex items-center gap-1.5 font-semibold text-brand-navy">
                        <Mail className="size-3.5 text-brand-blue" />
                        Active lead notification recipients
                      </p>
                      <div className="space-y-1">
                        {(data?.notificationDestinations ?? []).map((dest) => (
                          <div
                            key={dest.id}
                            className="flex items-center justify-between text-muted-foreground"
                          >
                            <span>{dest.recipient_email}</span>
                            <Badge variant="outline" className="text-[10px]">
                              {dest.is_active ? "Active" : "Paused"}
                            </Badge>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : null}

                  <div className="flex items-center gap-2 text-muted-foreground">
                    <ShieldCheck className="size-4 text-brand-blue" />
                    <span>
                      Strict tenant isolation active — only records belonging to{" "}
                      {data?.business.name} are accessible in this portal.
                    </span>
                  </div>
                </CardContent>
              </Card>

              {data?.business ? (
                <PrivacySettingsPanel
                  businessId={businessId}
                  businessName={data.business.name}
                  initialRetentionDays={data.business.dataRetentionDays ?? 365}
                  canManage={canManage}
                  onMutated={reload}
                />
              ) : null}
            </div>
          )}
        </main>
      </div>

      {/* Lead Detail Drawer */}
      <Sheet
        open={Boolean(selectedLead)}
        onOpenChange={(open) => {
          if (!open) setSelectedLead(null);
        }}
      >
        <SheetContent
          side="right"
          className="w-full overflow-y-auto bg-card sm:max-w-lg"
        >
          <SheetHeader className="border-b border-border pb-4">
            <SheetTitle className="text-brand-navy">
              {selectedLead?.visitor_name ?? "Storage Enquiry"}
            </SheetTitle>
            <SheetDescription>
              {selectedLead?.email ?? selectedLead?.phone}
            </SheetDescription>
          </SheetHeader>

          {selectedLead ? (
            <div className="space-y-5 p-4">
              <form
                onSubmit={handleUpdateLead}
                className="space-y-3 rounded-xl border border-border bg-background p-4"
              >
                <Label htmlFor="portal-lead-status" className="text-xs">
                  Status &amp; follow-up notes
                </Label>
                <select
                  id="portal-lead-status"
                  value={draftStatus}
                  onChange={(e) => setDraftStatus(e.target.value as LeadStatus)}
                  className="flex h-9 w-full rounded-lg border border-input bg-card px-3 text-sm"
                >
                  {LEAD_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s.replace("_", " ")}
                    </option>
                  ))}
                </select>
                <Textarea
                  rows={2}
                  value={draftNotes}
                  onChange={(e) => setDraftNotes(e.target.value)}
                  placeholder="Staff follow-up notes..."
                  className="bg-card text-xs"
                />
                <Button
                  type="submit"
                  size="sm"
                  disabled={savingLead}
                  className="w-full"
                >
                  {savingLead ? (
                    <>
                      <Loader2 className="size-3.5 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    "Save changes"
                  )}
                </Button>
              </form>

              <div className="space-y-2">
                <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  <FileText className="size-3.5" />
                  Conversation transcript
                </h3>
                {loadingTranscript ? (
                  <Skeleton className="h-20 w-full" />
                ) : transcript.length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    No linked chat messages.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {transcript.map((m) => (
                      <div
                        key={m.id}
                        className="rounded-lg border border-border bg-background p-3 text-xs"
                      >
                        <p className="font-semibold uppercase text-brand-navy">
                          {m.role}
                        </p>
                        <p className="mt-1 whitespace-pre-line">{m.content}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : null}
        </SheetContent>
      </Sheet>

      {/* Conversation Transcript Drawer */}
      <Sheet
        open={Boolean(selectedConversation)}
        onOpenChange={(open) => {
          if (!open) setSelectedConversation(null);
        }}
      >
        <SheetContent
          side="right"
          className="w-full overflow-y-auto bg-card sm:max-w-lg"
        >
          <SheetHeader className="border-b border-border pb-4">
            <SheetTitle className="text-brand-navy">
              Conversation #{selectedConversation?.id.slice(0, 8)}
            </SheetTitle>
            <SheetDescription>
              Status:{" "}
              {selectedConversation?.status.replace("_", " ") ?? "active"}
            </SheetDescription>
          </SheetHeader>
          <div className="space-y-3 p-4">
            {loadingConvTranscript ? (
              <Skeleton className="h-24 w-full" />
            ) : convTranscript.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                No messages recorded in this conversation yet.
              </p>
            ) : (
              convTranscript.map((m) => (
                <div
                  key={m.id}
                  className="rounded-lg border border-border bg-background p-3 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-semibold uppercase text-brand-navy">
                      {m.role}
                    </p>
                    <span className="text-[10px] text-muted-foreground">
                      {new Date(m.created_at).toLocaleTimeString("en-GB", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                  <p className="mt-1 whitespace-pre-line">{m.content}</p>
                </div>
              ))
            )}
          </div>
        </SheetContent>
      </Sheet>

      {/* Add / Edit Knowledge Source Dialog */}
      <Dialog open={ksDialogOpen} onOpenChange={setKsDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-brand-navy">
              {editingKsId
                ? "Edit business information"
                : "Add approved business information"}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveKnowledge} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="portal-ks-type">Category</Label>
                <select
                  id="portal-ks-type"
                  value={ksType}
                  onChange={(e) =>
                    setKsType(
                      e.target.value as "faq" | "policy" | "location_info",
                    )
                  }
                  className="flex h-9 w-full rounded-lg border border-input bg-card px-3 text-sm"
                >
                  <option value="faq">FAQ</option>
                  <option value="policy">Policy</option>
                  <option value="location_info">Location Info</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="portal-ks-status">Approval status</Label>
                <select
                  id="portal-ks-status"
                  value={ksStatus}
                  onChange={(e) =>
                    setKsStatus(e.target.value as "approved" | "draft")
                  }
                  className="flex h-9 w-full rounded-lg border border-input bg-card px-3 text-sm"
                >
                  <option value="approved">Approved (Live)</option>
                  <option value="draft">Draft (Hidden)</option>
                </select>
              </div>
            </div>
            {(data?.locations ?? []).length > 0 ? (
              <div className="space-y-1.5">
                <Label htmlFor="portal-ks-location">Location scope</Label>
                <select
                  id="portal-ks-location"
                  value={ksLocationId}
                  onChange={(e) => setKsLocationId(e.target.value)}
                  className="flex h-9 w-full rounded-lg border border-input bg-card px-3 text-sm"
                >
                  <option value="">All locations</option>
                  {(data?.locations ?? []).map((loc) => (
                    <option key={loc.id} value={loc.id}>
                      {loc.name}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}
            <div className="space-y-1.5">
              <Label htmlFor="portal-ks-title">Title</Label>
              <Input
                id="portal-ks-title"
                required
                value={ksTitle}
                onChange={(e) => setKsTitle(e.target.value)}
                placeholder="e.g. Access & Gate Hours"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="portal-ks-content">Approved content</Label>
              <Textarea
                id="portal-ks-content"
                required
                rows={5}
                value={ksContent}
                onChange={(e) => setKsContent(e.target.value)}
                placeholder="Exact approved FAQ wording..."
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setKsDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" variant="highlight" disabled={savingKs}>
                {savingKs ? "Saving..." : "Save & index"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Add Location Dialog */}
      <Dialog open={locDialogOpen} onOpenChange={setLocDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-brand-navy">
              Add storage location
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleAddLocation} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="portal-loc-name">Location name</Label>
              <Input
                id="portal-loc-name"
                required
                value={locName}
                onChange={(e) => setLocName(e.target.value)}
                placeholder="e.g. East Dock Facility"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="portal-loc-address">Address summary</Label>
              <Input
                id="portal-loc-address"
                value={locAddress}
                onChange={(e) => setLocAddress(e.target.value)}
                placeholder="e.g. Unit 4, Harbour Road, Bristol BS1"
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setLocDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" variant="highlight" disabled={savingLoc}>
                {savingLoc ? "Adding..." : "Add location"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

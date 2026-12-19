"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Archive,
  Building2,
  Copy,
  ExternalLink,
  Gauge,
  Inbox,
  LayoutDashboard,
  Loader2,
  LogOut,
  MapPin,
  Menu,
  Plus,
  RefreshCw,
  Settings,
  UserPlus,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import type { InvitableRole } from "@/domain/auth/schema";
import { StorageLeadLogo } from "@/components/brand/logo";
import { AuditLogPanel } from "@/components/agency/audit-log-panel";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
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
  DialogDescription,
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
import { cn } from "@/lib/utils";

export type AgencySection =
  | "overview"
  | "businesses"
  | "locations"
  | "leads"
  | "usage"
  | "team"
  | "settings";

interface AgencyBusinessRow {
  id: string;
  agency_id: string;
  name: string;
  contact_email: string;
  timezone: string;
  default_currency: string;
  monthly_conversation_limit: number;
  is_demo: boolean;
  archived_at: string | null;
  created_at: string;
}

interface AgencyLocationRow {
  id: string;
  business_id: string;
  name: string;
  address_summary: string | null;
  timezone: string;
  is_active: boolean;
}

interface AgencyWidgetRow {
  id: string;
  business_id: string;
  public_widget_id: string;
  assistant_name: string;
  is_active: boolean;
}

interface AgencyLeadRow {
  id: string;
  business_id: string;
  visitor_name: string | null;
  email: string | null;
  phone: string | null;
  storage_requirement: string | null;
  move_in_date: string | null;
  lead_status: string;
  created_at: string;
}

interface UsageByBusinessRow {
  businessId: string;
  businessName: string;
  conversationsThisMonth: number;
  monthlyConversationLimit: number;
  chatTurnsThisMonth: number;
  leadsCount: number;
  inputTokens: number;
  outputTokens: number;
}

interface AgencyOverviewPayload {
  agency: { id: string; name: string; slug: string; created_at: string } | null;
  permissions: { canManageAgency: boolean };
  businesses: AgencyBusinessRow[];
  locations: AgencyLocationRow[];
  widgets: AgencyWidgetRow[];
  leads: AgencyLeadRow[];
  usageByBusiness: UsageByBusinessRow[];
  agencyMembers: Array<{
    id: string;
    role: string;
    profiles?:
      | { email?: string; full_name?: string | null }
      | Array<{ email?: string; full_name?: string | null }>
      | null;
  }>;
  businessMembers: Array<{
    id: string;
    business_id: string;
    role: string;
    profiles?:
      | { email?: string; full_name?: string | null }
      | Array<{ email?: string; full_name?: string | null }>
      | null;
    businesses?: { name?: string } | Array<{ name?: string }> | null;
  }>;
  pendingInvitations: Array<{
    id: string;
    token: string;
    email: string;
    role: string;
    expires_at: string;
    businesses?: { name?: string } | Array<{ name?: string }> | null;
  }>;
}

const NAV_ITEMS: Array<{
  key: AgencySection;
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { key: "overview", href: "/agency", label: "Overview", icon: LayoutDashboard },
  {
    key: "businesses",
    href: "/agency/businesses",
    label: "Businesses",
    icon: Building2,
  },
  {
    key: "locations",
    href: "/agency/locations",
    label: "Locations",
    icon: MapPin,
  },
  { key: "leads", href: "/agency/leads", label: "Leads", icon: Inbox },
  { key: "usage", href: "/agency/usage", label: "Usage", icon: Gauge },
  {
    key: "team",
    href: "/agency/team",
    label: "Team & Invites",
    icon: Users,
  },
  {
    key: "settings",
    href: "/agency/settings",
    label: "Settings",
    icon: Settings,
  },
];

function unwrapSingle<T>(val: T | T[] | null | undefined): T | null {
  if (!val) return null;
  return Array.isArray(val) ? (val[0] ?? null) : val;
}

function SidebarNav({
  agencyName,
  activeSection,
  onLogout,
}: {
  agencyName: string;
  activeSection: AgencySection;
  onLogout: () => void;
}) {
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
            Agency Workspace
          </p>
          <div className="mt-0.5 flex items-center gap-2">
            <span
              className="size-2 rounded-full bg-brand-orange"
              aria-hidden="true"
            />
            <p className="truncate text-sm font-medium text-white">
              {agencyName}
            </p>
          </div>
        </div>
      </div>

      <nav aria-label="Agency navigation" className="flex-1 space-y-1 p-3">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.key;
          return (
            <Link
              key={item.key}
              href={item.href}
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

export function AgencyWorkspace({
  section = "overview",
}: {
  section?: AgencySection;
}) {
  const router = useRouter();
  const [data, setData] = React.useState<AgencyOverviewPayload | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  // Create Business Dialog
  const [bizDialogOpen, setBizDialogOpen] = React.useState(false);
  const [bizName, setBizName] = React.useState("");
  const [bizEmail, setBizEmail] = React.useState("");
  const [bizFirstLocation, setBizFirstLocation] = React.useState("Main Site");
  const [bizFirstAddress, setBizFirstAddress] = React.useState("");
  const [creatingBiz, setCreatingBiz] = React.useState(false);

  // Add Location Dialog
  const [locDialogOpen, setLocDialogOpen] = React.useState(false);
  const [locBusinessId, setLocBusinessId] = React.useState("");
  const [locName, setLocName] = React.useState("");
  const [locAddress, setLocAddress] = React.useState("");
  const [creatingLoc, setCreatingLoc] = React.useState(false);

  // Invite User Dialog
  const [inviteDialogOpen, setInviteDialogOpen] = React.useState(false);
  const [inviteEmail, setInviteEmail] = React.useState("");
  const [inviteRole, setInviteRole] =
    React.useState<InvitableRole>("business_admin");
  const [inviteBusinessId, setInviteBusinessId] = React.useState("");
  const [creatingInvite, setCreatingInvite] = React.useState(false);
  const [latestInvitePath, setLatestInvitePath] = React.useState<string | null>(
    null,
  );

  const fetchOverviewPayload = React.useCallback(async () => {
    const response = await fetch("/api/agency/overview", { cache: "no-store" });
    if (response.status === 401) {
      router.push("/login?next=/agency");
      throw new Error("Please sign in.");
    }
    const payload = (await response.json()) as AgencyOverviewPayload & {
      error?: string;
    };
    if (!response.ok) {
      throw new Error(payload.error ?? "Unable to load agency workspace.");
    }
    return payload;
  }, [router]);

  React.useEffect(() => {
    let active = true;
    fetchOverviewPayload()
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
            : "Unable to load agency workspace.",
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchOverviewPayload]);

  const reload = async () => {
    setLoading(true);
    try {
      const payload = await fetchOverviewPayload();
      setData(payload);
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to refresh workspace.",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  };

  const handleCreateBusiness = async (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();
    if (!data?.agency || creatingBiz) return;
    setCreatingBiz(true);
    try {
      const response = await fetch("/api/agency/businesses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          agencyId: data.agency.id,
          name: bizName,
          contactEmail: bizEmail,
          firstLocationName: bizFirstLocation,
          firstLocationAddress: bizFirstAddress || null,
        }),
      });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) {
        throw new Error(payload.error ?? "Unable to create client business.");
      }
      setBizDialogOpen(false);
      setBizName("");
      setBizEmail("");
      setBizFirstLocation("Main Site");
      setBizFirstAddress("");
      toast.success("Client storage business created with default widget.");
      await reload();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Unable to create business.",
      );
    } finally {
      setCreatingBiz(false);
    }
  };

  const handleArchiveToggle = async (biz: AgencyBusinessRow) => {
    try {
      const response = await fetch(
        `/api/agency/businesses/${encodeURIComponent(biz.id)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ archived: !biz.archived_at }),
        },
      );
      if (!response.ok) {
        const payload = (await response.json().catch(() => ({}))) as {
          error?: string;
        };
        throw new Error(payload.error ?? "Unable to update business.");
      }
      toast.success(
        biz.archived_at ? "Business restored." : "Business archived.",
      );
      await reload();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Unable to update business.",
      );
    }
  };

  const handleCreateLocation = async (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();
    if (!locBusinessId || creatingLoc) return;
    setCreatingLoc(true);
    try {
      const response = await fetch(
        `/api/agency/businesses/${encodeURIComponent(locBusinessId)}/locations`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: locName,
            addressSummary: locAddress || null,
          }),
        },
      );
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) {
        throw new Error(payload.error ?? "Unable to add location.");
      }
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
      setCreatingLoc(false);
    }
  };

  const handleCreateInvitation = async (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();
    if (!data?.agency || creatingInvite) return;
    setCreatingInvite(true);
    try {
      const isBusinessRole =
        inviteRole === "business_admin" || inviteRole === "business_staff";
      const response = await fetch("/api/agency/invitations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          agencyId: data.agency.id,
          businessId: isBusinessRole ? inviteBusinessId || null : null,
          email: inviteEmail,
          role: inviteRole,
        }),
      });
      const payload = (await response.json()) as {
        invitePath?: string;
        error?: string;
      };
      if (!response.ok || !payload.invitePath) {
        throw new Error(payload.error ?? "Unable to create invitation.");
      }
      setLatestInvitePath(payload.invitePath);
      setInviteEmail("");
      toast.success("Invitation created. Copy the invite link to share.");
      await reload();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Unable to create invitation.",
      );
    } finally {
      setCreatingInvite(false);
    }
  };

  const copyInviteUrl = async (invitePath: string) => {
    const fullUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}${invitePath}`
        : invitePath;
    await navigator.clipboard.writeText(fullUrl);
    toast.success("Invite link copied to clipboard.");
  };

  const businesses = data?.businesses ?? [];
  const activeBusinesses = businesses.filter((b) => !b.archived_at);
  const locations = data?.locations ?? [];
  const widgets = data?.widgets ?? [];
  const leads = data?.leads ?? [];
  const businessNameById = new Map(businesses.map((b) => [b.id, b.name]));

  return (
    <div className="flex min-h-screen bg-background">
      <aside className="hidden w-64 shrink-0 border-r border-sidebar-border md:block">
        <div className="sticky top-0 h-screen">
          <SidebarNav
            agencyName={data?.agency?.name ?? "Agency"}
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
                      aria-label="Open agency menu"
                    />
                  }
                >
                  <Menu className="size-4" aria-hidden="true" />
                </SheetTrigger>
                <SheetContent
                  side="left"
                  className="w-64 border-r border-sidebar-border bg-sidebar p-0"
                >
                  <SheetHeader className="sr-only">
                    <SheetTitle>Agency navigation</SheetTitle>
                  </SheetHeader>
                  <SidebarNav
                    agencyName={data?.agency?.name ?? "Agency"}
                    activeSection={section}
                    onLogout={() => void handleLogout()}
                  />
                </SheetContent>
              </Sheet>
            </div>
            <h1 className="text-base font-semibold tracking-tight text-brand-navy">
              {NAV_ITEMS.find((i) => i.key === section)?.label ?? "Overview"}
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => void reload()}
              disabled={loading}
            >
              <RefreshCw
                className={cn("size-3.5", loading && "animate-spin")}
                aria-hidden="true"
              />
              Refresh
            </Button>
            <Button
              variant="highlight"
              size="sm"
              onClick={() => setBizDialogOpen(true)}
            >
              <Plus className="size-4" aria-hidden="true" />
              New client business
            </Button>
          </div>
        </header>

        <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 p-4 sm:p-6 lg:p-8">
          {error ? (
            <Alert variant="destructive">
              <AlertCircle className="size-4" aria-hidden="true" />
              <AlertTitle>Workspace error</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : null}

          {loading && !data ? (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-3">
                <Skeleton className="h-28 rounded-xl" />
                <Skeleton className="h-28 rounded-xl" />
                <Skeleton className="h-28 rounded-xl" />
              </div>
              <Skeleton className="h-72 rounded-xl" />
            </div>
          ) : section === "overview" || section === "businesses" ? (
            <>
              <div className="grid gap-4 sm:grid-cols-3">
                <Card className="shadow-2xs">
                  <CardHeader className="pb-2">
                    <CardDescription className="text-xs font-medium uppercase tracking-wide">
                      Active client businesses
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p className="text-3xl font-semibold text-brand-navy tabular-nums">
                      {activeBusinesses.length}
                    </p>
                  </CardContent>
                </Card>
                <Card className="shadow-2xs">
                  <CardHeader className="pb-2">
                    <CardDescription className="text-xs font-medium uppercase tracking-wide">
                      Active storage locations
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p className="text-3xl font-semibold text-brand-navy tabular-nums">
                      {locations.filter((l) => l.is_active).length}
                    </p>
                  </CardContent>
                </Card>
                <Card className="shadow-2xs">
                  <CardHeader className="pb-2">
                    <CardDescription className="text-xs font-medium uppercase tracking-wide">
                      Recent leads captured
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p className="text-3xl font-semibold text-brand-navy tabular-nums">
                      {leads.length}
                    </p>
                  </CardContent>
                </Card>
              </div>

              <Card className="shadow-2xs">
                <CardHeader className="border-b border-border pb-4">
                  <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                    <div>
                      <CardTitle className="text-brand-navy">
                        Self-storage client businesses
                      </CardTitle>
                      <CardDescription>
                        Each client is strictly isolated with its own locations,
                        knowledge base, widget ID, and optional operator login.
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="pt-4">
                  {businesses.length === 0 ? (
                    <EmptyState
                      icon={<Building2 className="size-5" aria-hidden="true" />}
                      title="No storage businesses yet"
                      description="Create your first self-storage client business to provision its site locations, approved FAQs, and public widget."
                      action={
                        <Button
                          variant="highlight"
                          onClick={() => setBizDialogOpen(true)}
                        >
                          Add client business
                        </Button>
                      }
                    />
                  ) : (
                    <div className="overflow-hidden rounded-lg border border-border">
                      <Table>
                        <TableHeader>
                          <TableRow className="bg-muted/60 hover:bg-muted/60">
                            <TableHead>Business</TableHead>
                            <TableHead>Locations</TableHead>
                            <TableHead>Public Widget ID</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {businesses.map((biz) => {
                            const locCount = locations.filter(
                              (l) => l.business_id === biz.id,
                            ).length;
                            const wid = widgets.find(
                              (w) => w.business_id === biz.id,
                            );
                            return (
                              <TableRow key={biz.id}>
                                <TableCell>
                                  <p className="font-medium text-brand-navy">
                                    {biz.name}
                                  </p>
                                  <p className="text-xs text-muted-foreground">
                                    {biz.contact_email}
                                  </p>
                                </TableCell>
                                <TableCell className="tabular-nums">
                                  {locCount}
                                </TableCell>
                                <TableCell className="font-mono text-xs text-muted-foreground">
                                  {wid?.public_widget_id ?? "—"}
                                </TableCell>
                                <TableCell>
                                  <Badge
                                    variant="secondary"
                                    className={
                                      biz.archived_at
                                        ? "bg-muted text-muted-foreground"
                                        : "bg-green-50 text-green-800"
                                    }
                                  >
                                    {biz.archived_at ? "Archived" : "Active"}
                                  </Badge>
                                </TableCell>
                                <TableCell className="text-right">
                                  <div className="flex justify-end gap-2">
                                    <Link
                                      href={`/portal/${biz.id}`}
                                      className={buttonVariants({
                                        variant: "outline",
                                        size: "xs",
                                      })}
                                    >
                                      Open portal
                                      <ExternalLink className="size-3" />
                                    </Link>
                                    <Button
                                      variant="ghost"
                                      size="xs"
                                      onClick={() =>
                                        void handleArchiveToggle(biz)
                                      }
                                    >
                                      <Archive className="size-3" />
                                      {biz.archived_at ? "Restore" : "Archive"}
                                    </Button>
                                  </div>
                                </TableCell>
                              </TableRow>
                            );
                          })}
                        </TableBody>
                      </Table>
                    </div>
                  )}
                </CardContent>
              </Card>
            </>
          ) : section === "locations" ? (
            <Card className="shadow-2xs">
              <CardHeader className="border-b border-border pb-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <CardTitle className="text-brand-navy">
                      Storage locations
                    </CardTitle>
                    <CardDescription>
                      Sites managed across your agency&apos;s active storage
                      operators.
                    </CardDescription>
                  </div>
                  <Button
                    variant="highlight"
                    size="sm"
                    disabled={activeBusinesses.length === 0}
                    onClick={() => {
                      setLocBusinessId(activeBusinesses[0]?.id ?? "");
                      setLocDialogOpen(true);
                    }}
                  >
                    <Plus className="size-4" />
                    Add location
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="pt-4">
                {locations.length === 0 ? (
                  <EmptyState
                    icon={<MapPin className="size-5" />}
                    title="No locations configured"
                    description="Create a client business first, then add one or more storage sites."
                  />
                ) : (
                  <div className="overflow-hidden rounded-lg border border-border">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-muted/60">
                          <TableHead>Location</TableHead>
                          <TableHead>Business</TableHead>
                          <TableHead>Address</TableHead>
                          <TableHead>Timezone</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {locations.map((loc) => (
                          <TableRow key={loc.id}>
                            <TableCell className="font-medium text-brand-navy">
                              {loc.name}
                            </TableCell>
                            <TableCell>
                              {businessNameById.get(loc.business_id) ?? "—"}
                            </TableCell>
                            <TableCell className="text-xs text-muted-foreground">
                              {loc.address_summary ?? "Not specified"}
                            </TableCell>
                            <TableCell className="text-xs text-muted-foreground">
                              {loc.timezone}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          ) : section === "leads" ? (
            <Card className="shadow-2xs">
              <CardHeader className="border-b border-border pb-4">
                <CardTitle className="text-brand-navy">
                  Recent enquiries across client businesses
                </CardTitle>
                <CardDescription>
                  Scoped strictly to businesses owned by {data?.agency?.name}.
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-4">
                {leads.length === 0 ? (
                  <EmptyState
                    icon={<Inbox className="size-5" />}
                    title="No client enquiries yet"
                    description="Leads submitted through your client businesses' widgets appear here."
                  />
                ) : (
                  <div className="overflow-hidden rounded-lg border border-border">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-muted/60">
                          <TableHead>Business</TableHead>
                          <TableHead>Visitor</TableHead>
                          <TableHead>Requirement</TableHead>
                          <TableHead>Status</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {leads.map((lead) => (
                          <TableRow key={lead.id}>
                            <TableCell className="font-medium text-brand-navy">
                              <Link
                                href={`/portal/${lead.business_id}`}
                                className="hover:underline"
                              >
                                {businessNameById.get(lead.business_id) ?? "—"}
                              </Link>
                            </TableCell>
                            <TableCell>
                              {lead.visitor_name ??
                                lead.email ??
                                lead.phone ??
                                "Visitor"}
                            </TableCell>
                            <TableCell className="text-xs text-muted-foreground">
                              {lead.storage_requirement ?? "Not specified"}
                            </TableCell>
                            <TableCell>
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
          ) : section === "usage" ? (
            <Card className="shadow-2xs">
              <CardHeader className="border-b border-border pb-4">
                <CardTitle className="text-brand-navy">
                  Agency monthly usage by client business
                </CardTitle>
                <CardDescription>
                  Tracks conversations against monthly limits and token volume
                  to protect unit economics.
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-4">
                <div className="overflow-hidden rounded-lg border border-border">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-muted/60">
                        <TableHead>Business</TableHead>
                        <TableHead>Conversations (month)</TableHead>
                        <TableHead>Chat turns</TableHead>
                        <TableHead>Leads</TableHead>
                        <TableHead className="text-right">
                          Tokens (in / out)
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {(data?.usageByBusiness ?? []).map((row) => (
                        <TableRow key={row.businessId}>
                          <TableCell className="font-medium text-brand-navy">
                            {row.businessName}
                          </TableCell>
                          <TableCell className="tabular-nums">
                            {row.conversationsThisMonth} /{" "}
                            {row.monthlyConversationLimit}
                          </TableCell>
                          <TableCell className="tabular-nums">
                            {row.chatTurnsThisMonth}
                          </TableCell>
                          <TableCell className="tabular-nums">
                            {row.leadsCount}
                          </TableCell>
                          <TableCell className="text-right font-mono text-xs tabular-nums">
                            {row.inputTokens.toLocaleString()} /{" "}
                            {row.outputTokens.toLocaleString()}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          ) : section === "team" ? (
            <div className="space-y-6">
              <Card className="shadow-2xs">
                <CardHeader className="border-b border-border pb-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <CardTitle className="text-brand-navy">
                        Agency team &amp; restricted operator users
                      </CardTitle>
                      <CardDescription>
                        Invite agency colleagues or restrict storage operators
                        strictly to their own business portal.
                      </CardDescription>
                    </div>
                    {data?.permissions.canManageAgency ? (
                      <Button
                        variant="highlight"
                        size="sm"
                        onClick={() => {
                          setLatestInvitePath(null);
                          setInviteBusinessId(activeBusinesses[0]?.id ?? "");
                          setInviteDialogOpen(true);
                        }}
                      >
                        <UserPlus className="size-4" />
                        Invite user
                      </Button>
                    ) : null}
                  </div>
                </CardHeader>
                <CardContent className="space-y-6 pt-5">
                  <div>
                    <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Agency members
                    </h3>
                    <div className="space-y-2">
                      {(data?.agencyMembers ?? []).map((m) => {
                        const profile = unwrapSingle(m.profiles);
                        return (
                          <div
                            key={m.id}
                            className="flex items-center justify-between rounded-lg border border-border bg-background px-4 py-2.5 text-sm"
                          >
                            <div>
                              <p className="font-medium text-brand-navy">
                                {profile?.full_name ?? profile?.email ?? "User"}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {profile?.email}
                              </p>
                            </div>
                            <Badge variant="secondary" className="capitalize">
                              {m.role.replace("_", " ")}
                            </Badge>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Restricted storage-operator users
                    </h3>
                    {(data?.businessMembers ?? []).length === 0 ? (
                      <p className="text-xs text-muted-foreground">
                        No storage-operator logins invited yet.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {(data?.businessMembers ?? []).map((m) => {
                          const profile = unwrapSingle(m.profiles);
                          const biz = unwrapSingle(m.businesses);
                          return (
                            <div
                              key={m.id}
                              className="flex items-center justify-between rounded-lg border border-border bg-background px-4 py-2.5 text-sm"
                            >
                              <div>
                                <p className="font-medium text-brand-navy">
                                  {profile?.full_name ?? profile?.email}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                  {profile?.email} · Scoped to{" "}
                                  <strong>{biz?.name ?? "Business"}</strong>
                                </p>
                              </div>
                              <Badge variant="outline" className="capitalize">
                                {m.role.replace("_", " ")}
                              </Badge>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {(data?.pendingInvitations ?? []).length > 0 ? (
                    <div>
                      <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        Pending invitations
                      </h3>
                      <div className="space-y-2">
                        {(data?.pendingInvitations ?? []).map((inv) => {
                          const biz = unwrapSingle(inv.businesses);
                          return (
                            <div
                              key={inv.id}
                              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-dashed border-border bg-card px-4 py-2.5 text-xs"
                            >
                              <div>
                                <p className="font-medium text-brand-navy">
                                  {inv.email}
                                </p>
                                <p className="text-muted-foreground">
                                  {inv.role.replace("_", " ")}
                                  {biz?.name ? ` · ${biz.name}` : ""}
                                </p>
                              </div>
                              <Button
                                variant="outline"
                                size="xs"
                                onClick={() =>
                                  void copyInviteUrl(`/invite/${inv.token}`)
                                }
                              >
                                <Copy className="size-3" />
                                Copy invite link
                              </Button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ) : null}
                </CardContent>
              </Card>
            </div>
          ) : (
            <div className="space-y-6">
              <Card className="shadow-2xs">
                <CardHeader>
                  <CardTitle className="text-brand-navy">
                    Agency settings
                  </CardTitle>
                  <CardDescription>
                    Workspace identity and multi-tenant isolation summary.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3 text-sm">
                  <div className="rounded-xl border border-border bg-background p-4">
                    <p className="text-xs text-muted-foreground">Agency name</p>
                    <p className="mt-0.5 font-semibold text-brand-navy">
                      {data?.agency?.name}
                    </p>
                    <p className="mt-2 text-xs text-muted-foreground">
                      Workspace slug:{" "}
                      <code className="font-mono">{data?.agency?.slug}</code>
                    </p>
                  </div>
                </CardContent>
              </Card>

              {data?.permissions.canManageAgency ? (
                <AuditLogPanel agencyId={data.agency?.id} />
              ) : null}
            </div>
          )}
        </main>
      </div>

      {/* Create Client Business Dialog */}
      <Dialog open={bizDialogOpen} onOpenChange={setBizDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-brand-navy">
              Create client storage business
            </DialogTitle>
            <DialogDescription>
              Automatically provisions an initial storage location, public
              widget ID, and email notification destination.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateBusiness} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="new-biz-name">Business name</Label>
              <Input
                id="new-biz-name"
                required
                value={bizName}
                onChange={(e) => setBizName(e.target.value)}
                placeholder="e.g. Severn Valley Self Storage"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="new-biz-email">Primary enquiries email</Label>
              <Input
                id="new-biz-email"
                type="email"
                required
                value={bizEmail}
                onChange={(e) => setBizEmail(e.target.value)}
                placeholder="enquiries@operator.example"
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="new-biz-loc">First location name</Label>
                <Input
                  id="new-biz-loc"
                  required
                  value={bizFirstLocation}
                  onChange={(e) => setBizFirstLocation(e.target.value)}
                  placeholder="Bristol South"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="new-biz-addr">Address (optional)</Label>
                <Input
                  id="new-biz-addr"
                  value={bizFirstAddress}
                  onChange={(e) => setBizFirstAddress(e.target.value)}
                  placeholder="Unit 2, Dockside Park"
                />
              </div>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setBizDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" variant="highlight" disabled={creatingBiz}>
                {creatingBiz ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    Creating...
                  </>
                ) : (
                  "Create business"
                )}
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
          <form onSubmit={handleCreateLocation} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="loc-biz-select">Client business</Label>
              <select
                id="loc-biz-select"
                value={locBusinessId}
                onChange={(e) => setLocBusinessId(e.target.value)}
                className="flex h-9 w-full rounded-lg border border-input bg-card px-3 text-sm"
              >
                {activeBusinesses.map((biz) => (
                  <option key={biz.id} value={biz.id}>
                    {biz.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="loc-name-input">Location name</Label>
              <Input
                id="loc-name-input"
                required
                value={locName}
                onChange={(e) => setLocName(e.target.value)}
                placeholder="e.g. Bath Road"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="loc-addr-input">Address summary (optional)</Label>
              <Input
                id="loc-addr-input"
                value={locAddress}
                onChange={(e) => setLocAddress(e.target.value)}
                placeholder="18 Avon Park Way"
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
              <Button type="submit" variant="highlight" disabled={creatingLoc}>
                {creatingLoc ? "Saving..." : "Add location"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Invite User Dialog */}
      <Dialog open={inviteDialogOpen} onOpenChange={setInviteDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-brand-navy">
              Invite agency member or operator user
            </DialogTitle>
            <DialogDescription>
              Storage-operator users see only their assigned business and never
              see sibling clients or agency settings.
            </DialogDescription>
          </DialogHeader>

          {latestInvitePath ? (
            <div className="space-y-4">
              <Alert className="border-green-600/25 bg-green-50/70">
                <AlertTitle className="text-brand-navy">
                  Invitation link ready
                </AlertTitle>
                <AlertDescription className="mt-1 break-all font-mono text-xs">
                  {latestInvitePath}
                </AlertDescription>
              </Alert>
              <div className="flex justify-end gap-2">
                <Button
                  variant="outline"
                  onClick={() => setInviteDialogOpen(false)}
                >
                  Done
                </Button>
                <Button
                  variant="highlight"
                  onClick={() => void copyInviteUrl(latestInvitePath)}
                >
                  <Copy className="size-4" />
                  Copy invite link
                </Button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleCreateInvitation} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="inv-email">Recipient email</Label>
                <Input
                  id="inv-email"
                  type="email"
                  required
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="manager@storage-operator.example"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="inv-role">Role</Label>
                <select
                  id="inv-role"
                  value={inviteRole}
                  onChange={(e) =>
                    setInviteRole(e.target.value as InvitableRole)
                  }
                  className="flex h-9 w-full rounded-lg border border-input bg-card px-3 text-sm"
                >
                  <option value="business_admin">
                    Storage operator admin (single business)
                  </option>
                  <option value="business_staff">
                    Storage operator staff (leads &amp; chats only)
                  </option>
                  <option value="agency_member">Agency team member</option>
                  <option value="agency_admin">Agency administrator</option>
                </select>
              </div>

              {inviteRole === "business_admin" ||
              inviteRole === "business_staff" ? (
                <div className="space-y-1.5">
                  <Label htmlFor="inv-biz">Assigned storage business</Label>
                  <select
                    id="inv-biz"
                    required
                    value={inviteBusinessId}
                    onChange={(e) => setInviteBusinessId(e.target.value)}
                    className="flex h-9 w-full rounded-lg border border-input bg-card px-3 text-sm"
                  >
                    <option value="">Select a business</option>
                    {activeBusinesses.map((biz) => (
                      <option key={biz.id} value={biz.id}>
                        {biz.name}
                      </option>
                    ))}
                  </select>
                </div>
              ) : null}

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setInviteDialogOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="highlight"
                  disabled={creatingInvite}
                >
                  {creatingInvite ? "Creating..." : "Create invite link"}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

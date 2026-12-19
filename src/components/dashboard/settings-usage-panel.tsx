"use client";

import * as React from "react";
import {
  AlertCircle,
  Bell,
  Gauge,
  Loader2,
  Mail,
  Plus,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import type { Location } from "@/domain/tenant/types";
import type {
  BusinessUsageSummary,
  NotificationDestination,
} from "@/domain/usage/schema";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

interface SettingsPayload {
  usage: BusinessUsageSummary;
  destinations: NotificationDestination[];
  locations: Location[];
  runtime: {
    aiMode: "live_openai" | "deterministic_demo";
    emailMode: "resend" | "dev_log";
    persistenceMode: "supabase" | "local_demo";
  };
}

export function SettingsUsagePanel() {
  const [data, setData] = React.useState<SettingsPayload | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const [limitInput, setLimitInput] = React.useState("500");
  const [savingLimit, setSavingLimit] = React.useState(false);

  const [newEmail, setNewEmail] = React.useState("");
  const [newLocationId, setNewLocationId] = React.useState("");
  const [addingDest, setAddingDest] = React.useState(false);
  const [busyDestId, setBusyDestId] = React.useState<string | null>(null);

  const fetchSettingsPayload = React.useCallback(async () => {
    const response = await fetch("/api/demo/settings", { cache: "no-store" });
    const payload = (await response.json()) as SettingsPayload & {
      error?: string;
    };
    if (!response.ok) {
      throw new Error(payload.error ?? "Unable to load usage and settings.");
    }
    return payload;
  }, []);

  React.useEffect(() => {
    let active = true;
    fetchSettingsPayload()
      .then((payload) => {
        if (!active) return;
        setData(payload);
        setLimitInput(String(payload.usage.monthlyConversationLimit));
        setError(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(
          err instanceof Error ? err.message : "Unable to load settings.",
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchSettingsPayload]);

  const handleSaveLimit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const numeric = Number(limitInput);
    if (!Number.isInteger(numeric) || numeric < 1) {
      toast.error("Monthly conversation limit must be a whole number >= 1.");
      return;
    }

    setSavingLimit(true);
    try {
      const response = await fetch("/api/demo/settings/usage-limit", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ monthlyConversationLimit: numeric }),
      });
      const payload = (await response.json()) as {
        usage?: BusinessUsageSummary;
        error?: string;
      };
      if (!response.ok || !payload.usage) {
        throw new Error(payload.error ?? "Unable to update limit.");
      }
      setData((prev) => (prev ? { ...prev, usage: payload.usage! } : prev));
      toast.success(
        `Monthly conversation cap set to ${payload.usage.monthlyConversationLimit}.`,
      );
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Unable to save usage limit.",
      );
    } finally {
      setSavingLimit(false);
    }
  };

  const handleAddDestination = async (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();
    if (!newEmail.trim() || addingDest) return;
    setAddingDest(true);
    try {
      const response = await fetch("/api/demo/settings/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recipientEmail: newEmail.trim(),
          locationId: newLocationId || null,
        }),
      });
      const payload = (await response.json()) as {
        destination?: NotificationDestination;
        error?: string;
      };
      if (!response.ok || !payload.destination) {
        throw new Error(payload.error ?? "Unable to add recipient.");
      }
      setData((prev) =>
        prev
          ? {
              ...prev,
              destinations: [...prev.destinations, payload.destination!],
            }
          : prev,
      );
      setNewEmail("");
      setNewLocationId("");
      toast.success("Notification destination added.");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Unable to add destination.",
      );
    } finally {
      setAddingDest(false);
    }
  };

  const handleToggleDestination = async (dest: NotificationDestination) => {
    setBusyDestId(dest.id);
    try {
      const response = await fetch(
        `/api/demo/settings/notifications/${encodeURIComponent(dest.id)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ isActive: !dest.isActive }),
        },
      );
      const payload = (await response.json()) as {
        destination?: NotificationDestination;
        error?: string;
      };
      if (!response.ok || !payload.destination) {
        throw new Error(payload.error ?? "Unable to update recipient.");
      }
      setData((prev) =>
        prev
          ? {
              ...prev,
              destinations: prev.destinations.map((item) =>
                item.id === dest.id ? payload.destination! : item,
              ),
            }
          : prev,
      );
      toast.success(
        payload.destination.isActive
          ? "Notification destination enabled."
          : "Notification destination paused.",
      );
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Unable to update destination.",
      );
    } finally {
      setBusyDestId(null);
    }
  };

  const handleDeleteDestination = async (dest: NotificationDestination) => {
    setBusyDestId(dest.id);
    try {
      const response = await fetch(
        `/api/demo/settings/notifications/${encodeURIComponent(dest.id)}`,
        { method: "DELETE" },
      );
      if (!response.ok) {
        const payload = (await response.json().catch(() => ({}))) as {
          error?: string;
        };
        throw new Error(payload.error ?? "Unable to delete recipient.");
      }
      setData((prev) =>
        prev
          ? {
              ...prev,
              destinations: prev.destinations.filter(
                (item) => item.id !== dest.id,
              ),
            }
          : prev,
      );
      toast.success("Notification destination removed.");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Unable to remove destination.",
      );
    } finally {
      setBusyDestId(null);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-56 w-full rounded-xl" />
        <Skeleton className="h-56 w-full rounded-xl" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="size-4" aria-hidden="true" />
        <AlertTitle>Unable to load usage &amp; settings</AlertTitle>
        <AlertDescription>{error}</AlertDescription>
      </Alert>
    );
  }

  const { usage, destinations, locations, runtime } = data;
  const percentUsed = Math.min(
    100,
    Math.round(
      (usage.conversationsThisMonth / usage.monthlyConversationLimit) * 100,
    ),
  );
  const locationMap = new Map(locations.map((loc) => [loc.id, loc.name]));

  return (
    <div className="space-y-6">
      {/* Usage Metering & Monthly Conversation Cap */}
      <Card className="shadow-2xs">
        <CardHeader className="border-b border-border pb-4">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
            <div>
              <CardTitle className="flex items-center gap-2 text-brand-navy">
                <Gauge className="size-4 text-brand-blue" aria-hidden="true" />
                Monthly usage &amp; conversation cap ({usage.monthLabel})
              </CardTitle>
              <CardDescription>
                Protects unit economics by pausing new AI conversations when the
                monthly allowance is reached while keeping the human enquiry
                form open.
              </CardDescription>
            </div>
            <Badge
              variant="secondary"
              className={cn(
                usage.limitReached
                  ? "bg-brand-orange-tint text-brand-orange-ink"
                  : "bg-brand-blue-tint text-brand-navy",
              )}
            >
              {usage.limitReached
                ? "Monthly limit reached"
                : `${usage.remainingConversations} remaining`}
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="space-y-6 pt-5">
          {/* Progress bar */}
          <div className="space-y-2">
            <div className="flex items-baseline justify-between text-sm">
              <span className="font-medium text-brand-navy tabular-nums">
                {usage.conversationsThisMonth} / {usage.monthlyConversationLimit}{" "}
                conversations
              </span>
              <span className="text-xs text-muted-foreground tabular-nums">
                {percentUsed}% used
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
              <div
                className={cn(
                  "h-full rounded-full transition-all",
                  percentUsed >= 80 ? "bg-brand-orange" : "bg-brand-blue",
                )}
                style={{ width: `${percentUsed}%` }}
              />
            </div>
          </div>

          {/* Usage stats */}
          <div className="grid gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-border bg-background p-3.5">
              <p className="text-xs text-muted-foreground">Chat turns</p>
              <p className="mt-1 text-xl font-semibold text-brand-navy tabular-nums">
                {usage.chatTurnsThisMonth}
              </p>
            </div>
            <div className="rounded-xl border border-border bg-background p-3.5">
              <p className="text-xs text-muted-foreground">Leads captured</p>
              <p className="mt-1 text-xl font-semibold text-brand-navy tabular-nums">
                {usage.leadsCapturedThisMonth}
              </p>
            </div>
            <div className="rounded-xl border border-border bg-background p-3.5">
              <p className="text-xs text-muted-foreground">
                Tokens (in / out)
              </p>
              <p className="mt-1 text-base font-semibold text-brand-navy tabular-nums">
                {usage.inputTokensThisMonth.toLocaleString()} /{" "}
                {usage.outputTokensThisMonth.toLocaleString()}
              </p>
            </div>
            <div className="rounded-xl border border-border bg-background p-3.5">
              <p className="text-xs text-muted-foreground">
                Est. AI cost (USD)
              </p>
              <p className="mt-1 text-xl font-semibold text-brand-navy tabular-nums">
                ${usage.estimatedAiCostUsd.toFixed(4)}
              </p>
            </div>
          </div>

          {/* Update monthly cap form */}
          <form
            onSubmit={handleSaveLimit}
            className="flex flex-col gap-3 rounded-xl border border-border bg-background p-4 sm:flex-row sm:items-end"
          >
            <div className="flex-1 space-y-1.5">
              <Label htmlFor="monthly-limit-input">
                Monthly conversation allowance
              </Label>
              <Input
                id="monthly-limit-input"
                type="number"
                min={1}
                max={100000}
                value={limitInput}
                onChange={(e) => setLimitInput(e.target.value)}
                className="max-w-xs bg-card tabular-nums"
              />
              <p className="text-xs text-muted-foreground">
                Tip: set this to 1 to test the limit-reached visitor handoff
                experience in <code>/demo</code>.
              </p>
            </div>
            <Button type="submit" disabled={savingLimit}>
              {savingLimit ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Saving...
                </>
              ) : (
                "Update limit"
              )}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Notification Destinations */}
      <Card className="shadow-2xs">
        <CardHeader className="border-b border-border pb-4">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
            <div>
              <CardTitle className="flex items-center gap-2 text-brand-navy">
                <Bell className="size-4 text-brand-blue" aria-hidden="true" />
                Lead notification destinations
              </CardTitle>
              <CardDescription>
                Configure which staff email addresses receive new enquiry alerts
                for all sites or a specific storage location.
              </CardDescription>
            </div>
            <Badge variant="outline" className="w-fit text-xs">
              {runtime.emailMode === "resend"
                ? "Resend email active"
                : "Dev log mode (no RESEND_API_KEY)"}
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="space-y-5 pt-5">
          <div className="space-y-2.5">
            {destinations.map((dest) => {
              const isBusy = busyDestId === dest.id;
              const locLabel = dest.locationId
                ? (locationMap.get(dest.locationId) ?? "Location")
                : "All locations";

              return (
                <div
                  key={dest.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3 sm:flex-row sm:items-center"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex size-8 items-center justify-center rounded-lg bg-brand-blue-tint text-brand-blue">
                      <Mail className="size-4" aria-hidden="true" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-brand-navy">
                        {dest.recipientEmail}
                      </p>
                      <div className="mt-0.5 flex items-center gap-2 text-xs text-muted-foreground">
                        <span>Scope: {locLabel}</span>
                        <span>·</span>
                        <span>{dest.isActive ? "Active" : "Paused"}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="xs"
                      disabled={isBusy}
                      onClick={() => void handleToggleDestination(dest)}
                    >
                      {dest.isActive ? "Pause" : "Enable"}
                    </Button>
                    <Button
                      variant="destructive"
                      size="xs"
                      disabled={isBusy}
                      aria-label={`Remove ${dest.recipientEmail}`}
                      onClick={() => void handleDeleteDestination(dest)}
                    >
                      <Trash2 className="size-3" aria-hidden="true" />
                      Remove
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>

          <form
            onSubmit={handleAddDestination}
            className="grid gap-3 rounded-xl border border-border bg-background p-4 sm:grid-cols-12 sm:items-end"
          >
            <div className="space-y-1.5 sm:col-span-5">
              <Label htmlFor="notif-email">Staff email address</Label>
              <Input
                id="notif-email"
                type="email"
                required
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="site-manager@harbourside-storage.example"
                className="bg-card"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-4">
              <Label htmlFor="notif-location">Location filter</Label>
              <select
                id="notif-location"
                value={newLocationId}
                onChange={(e) => setNewLocationId(e.target.value)}
                className="flex h-9 w-full rounded-lg border border-input bg-card px-3 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <option value="">All locations</option>
                {locations.map((loc) => (
                  <option key={loc.id} value={loc.id}>
                    {loc.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-3">
              <Button
                type="submit"
                variant="highlight"
                disabled={addingDest}
                className="h-9 w-full"
              >
                <Plus className="size-4" aria-hidden="true" />
                Add email
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

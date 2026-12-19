"use client";

import * as React from "react";
import {
  AlertTriangle,
  Download,
  Loader2,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Alert, AlertDescription } from "@/components/ui/alert";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function PrivacySettingsPanel({
  businessId,
  businessName,
  initialRetentionDays,
  canManage,
  onMutated,
}: {
  businessId: string;
  businessName: string;
  initialRetentionDays: number;
  canManage: boolean;
  onMutated: () => Promise<void> | void;
}) {
  const [retentionDays, setRetentionDays] = React.useState(
    String(initialRetentionDays),
  );
  const [savingRetention, setSavingRetention] = React.useState(false);

  const [purgeDialogOpen, setPurgeDialogOpen] = React.useState(false);
  const [confirmationName, setConfirmationName] = React.useState("");
  const [purging, setPurging] = React.useState(false);

  const handleSaveRetention = async (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();
    const days = Number(retentionDays);
    if (!Number.isInteger(days) || days < 30 || days > 2555) {
      toast.error("Retention period must be between 30 and 2,555 days.");
      return;
    }

    setSavingRetention(true);
    try {
      const res = await fetch(
        `/api/businesses/${encodeURIComponent(businessId)}/privacy/retention`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ dataRetentionDays: days }),
        },
      );
      const payload = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(payload.error ?? "Unable to update retention period.");
      }
      toast.success(`Data retention policy updated to ${days} days.`);
      await onMutated();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Unable to update retention.",
      );
    } finally {
      setSavingRetention(false);
    }
  };

  const handlePurgeEnquiries = async (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();
    if (purging) return;
    setPurging(true);
    try {
      const res = await fetch(
        `/api/businesses/${encodeURIComponent(businessId)}/privacy/purge`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            confirmationName,
            scope: "enquiries_only",
          }),
        },
      );
      const payload = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(payload.error ?? "Unable to purge enquiries.");
      }
      setPurgeDialogOpen(false);
      setConfirmationName("");
      toast.success(
        "All leads, conversations, and messages for this business have been permanently deleted.",
      );
      await onMutated();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Unable to purge data.",
      );
    } finally {
      setPurging(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Data Export Card */}
      <Card className="shadow-2xs">
        <CardHeader className="border-b border-border pb-4">
          <CardTitle className="flex items-center gap-2 text-brand-navy">
            <Download className="size-4 text-brand-blue" aria-hidden="true" />
            Export enquiries &amp; business data
          </CardTitle>
          <CardDescription>
            Download leads for reporting or fulfill data-portability requests.
            Every export is recorded in the agency audit log.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3 pt-4">
          <a
            href={`/api/businesses/${encodeURIComponent(businessId)}/export/leads?format=csv`}
            className={buttonVariants({ variant: "default", size: "sm" })}
          >
            <Download className="size-3.5" />
            Export leads (CSV)
          </a>
          <a
            href={`/api/businesses/${encodeURIComponent(businessId)}/export/leads?format=json`}
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            <Download className="size-3.5" />
            Export leads (JSON)
          </a>
          {canManage ? (
            <a
              href={`/api/businesses/${encodeURIComponent(businessId)}/export/full`}
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              <ShieldCheck className="size-3.5 text-brand-blue" />
              Export full business archive (JSON)
            </a>
          ) : null}
        </CardContent>
      </Card>

      {/* Retention & Deletion Controls (Admin only) */}
      {canManage ? (
        <Card className="shadow-2xs">
          <CardHeader className="border-b border-border pb-4">
            <CardTitle className="text-brand-navy">
              Data retention &amp; erasure
            </CardTitle>
            <CardDescription>
              Configure retention period defaults for enquiries and transcripts,
              or purge personal enquiry data on request.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5 pt-4">
            <form
              onSubmit={handleSaveRetention}
              className="flex flex-col gap-3 rounded-xl border border-border bg-background p-4 sm:flex-row sm:items-end"
            >
              <div className="flex-1 space-y-1.5">
                <Label htmlFor="retention-days-input">
                  Enquiry &amp; transcript retention period (days)
                </Label>
                <Input
                  id="retention-days-input"
                  type="number"
                  min={30}
                  max={2555}
                  value={retentionDays}
                  onChange={(e) => setRetentionDays(e.target.value)}
                  className="max-w-xs bg-card tabular-nums"
                />
                <p className="text-xs text-muted-foreground">
                  Default is 365 days (configurable between 30 and 2,555 days).
                </p>
              </div>
              <Button type="submit" size="sm" disabled={savingRetention}>
                {savingRetention ? (
                  <>
                    <Loader2 className="size-3.5 animate-spin" />
                    Saving...
                  </>
                ) : (
                  "Save retention policy"
                )}
              </Button>
            </form>

            <Alert variant="destructive">
              <AlertTriangle className="size-4" aria-hidden="true" />
              <AlertDescription className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <span className="text-xs">
                  Permanently delete all captured leads, conversations, and
                  visitor messages for <strong>{businessName}</strong> while
                  keeping approved FAQs and widget settings.
                </span>
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  onClick={() => setPurgeDialogOpen(true)}
                  className="shrink-0"
                >
                  <Trash2 className="size-3.5" />
                  Purge enquiry data
                </Button>
              </AlertDescription>
            </Alert>
          </CardContent>
        </Card>
      ) : null}

      <Dialog open={purgeDialogOpen} onOpenChange={setPurgeDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-destructive">
              Confirm permanent enquiry deletion
            </DialogTitle>
            <DialogDescription>
              This permanently deletes all leads, chat conversations, and
              visitor messages for <strong>{businessName}</strong>. Type the
              exact business name to confirm.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handlePurgeEnquiries} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="confirm-purge-name">
                Type &ldquo;{businessName}&rdquo; to confirm
              </Label>
              <Input
                id="confirm-purge-name"
                required
                value={confirmationName}
                onChange={(e) => setConfirmationName(e.target.value)}
                placeholder={businessName}
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setPurgeDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="destructive"
                disabled={
                  purging ||
                  confirmationName.trim().toLowerCase() !==
                    businessName.trim().toLowerCase()
                }
              >
                {purging ? "Deleting..." : "Permanently delete enquiries"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

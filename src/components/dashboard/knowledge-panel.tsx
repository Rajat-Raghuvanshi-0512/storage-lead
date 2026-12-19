"use client";

import * as React from "react";
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Edit3,
  Loader2,
  Plus,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import type {
  KnowledgeSource,
  KnowledgeSourceStatus,
} from "@/domain/knowledge/schema";
import type { Location } from "@/domain/tenant/types";
import { Alert, AlertDescription } from "@/components/ui/alert";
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
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

interface KnowledgeFormState {
  sourceType: "faq" | "policy" | "location_info";
  title: string;
  content: string;
  locationId: string;
  status: "draft" | "approved";
}

const EMPTY_FORM: KnowledgeFormState = {
  sourceType: "faq",
  title: "",
  content: "",
  locationId: "",
  status: "approved",
};

const STATUS_BADGE_STYLES: Record<KnowledgeSourceStatus, string> = {
  approved: "bg-green-50 text-green-800",
  draft: "bg-brand-orange-tint text-brand-orange-ink",
  archived: "bg-muted text-muted-foreground",
};

function formatShortDate(iso: string | null): string {
  if (!iso) return "Not indexed";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

export function KnowledgePanel() {
  const [sources, setSources] = React.useState<KnowledgeSource[]>([]);
  const [locations, setLocations] = React.useState<Location[]>([]);
  const [embeddingsEnabled, setEmbeddingsEnabled] = React.useState(false);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editingSource, setEditingSource] =
    React.useState<KnowledgeSource | null>(null);
  const [form, setForm] = React.useState<KnowledgeFormState>(EMPTY_FORM);
  const [saving, setSaving] = React.useState(false);
  const [formError, setFormError] = React.useState<string | null>(null);
  const [busySourceId, setBusySourceId] = React.useState<string | null>(null);

  const fetchKnowledgePayload = React.useCallback(async () => {
    const response = await fetch("/api/demo/knowledge", { cache: "no-store" });
    const payload = (await response.json()) as {
      sources?: KnowledgeSource[];
      locations?: Location[];
      embeddingsEnabled?: boolean;
      error?: string;
    };
    if (!response.ok) {
      throw new Error(payload.error ?? "Unable to load knowledge sources.");
    }
    return payload;
  }, []);

  React.useEffect(() => {
    let active = true;
    fetchKnowledgePayload()
      .then((payload) => {
        if (!active) return;
        setSources(payload.sources ?? []);
        setLocations(payload.locations ?? []);
        setEmbeddingsEnabled(Boolean(payload.embeddingsEnabled));
        setError(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load knowledge sources.",
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchKnowledgePayload]);

  const reload = async () => {
    setLoading(true);
    setError(null);
    try {
      const payload = await fetchKnowledgePayload();
      setSources(payload.sources ?? []);
      setLocations(payload.locations ?? []);
      setEmbeddingsEnabled(Boolean(payload.embeddingsEnabled));
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load knowledge sources.",
      );
    } finally {
      setLoading(false);
    }
  };

  const openCreateDialog = () => {
    setEditingSource(null);
    setForm(EMPTY_FORM);
    setFormError(null);
    setDialogOpen(true);
  };

  const openEditDialog = (source: KnowledgeSource) => {
    setEditingSource(source);
    setForm({
      sourceType:
        source.sourceType === "website_import" ? "policy" : source.sourceType,
      title: source.title,
      content: source.content,
      locationId: source.locationId ?? "",
      status: source.status === "approved" ? "approved" : "draft",
    });
    setFormError(null);
    setDialogOpen(true);
  };

  const handleSaveSource = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setFormError(null);

    try {
      const url = editingSource
        ? `/api/demo/knowledge/${encodeURIComponent(editingSource.id)}`
        : "/api/demo/knowledge";
      const method = editingSource ? "PATCH" : "POST";

      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sourceType: form.sourceType,
          title: form.title,
          content: form.content,
          locationId: form.locationId || null,
          status: form.status,
        }),
      });

      const payload = (await response.json()) as {
        source?: KnowledgeSource;
        error?: string;
      };
      if (!response.ok || !payload.source) {
        throw new Error(payload.error ?? "Unable to save knowledge source.");
      }

      setDialogOpen(false);
      toast.success(
        editingSource
          ? "Knowledge source updated and re-indexed."
          : "Knowledge source created and indexed.",
      );
      await reload();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Unable to save knowledge source.",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (source: KnowledgeSource) => {
    setBusySourceId(source.id);
    try {
      const response = await fetch(
        `/api/demo/knowledge/${encodeURIComponent(source.id)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ isActive: !source.isActive }),
        },
      );
      const payload = (await response.json()) as {
        source?: KnowledgeSource;
        error?: string;
      };
      if (!response.ok || !payload.source) {
        throw new Error(payload.error ?? "Unable to update source status.");
      }
      setSources((prev) =>
        prev.map((item) => (item.id === source.id ? payload.source! : item)),
      );
      toast.success(
        payload.source.isActive
          ? "Source enabled for assistant answers."
          : "Source disabled (past conversation references preserved).",
      );
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Unable to update source.",
      );
    } finally {
      setBusySourceId(null);
    }
  };

  const handleApproveToggle = async (source: KnowledgeSource) => {
    const nextStatus: KnowledgeSourceStatus =
      source.status === "approved" ? "draft" : "approved";
    setBusySourceId(source.id);
    try {
      const response = await fetch(
        `/api/demo/knowledge/${encodeURIComponent(source.id)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: nextStatus }),
        },
      );
      const payload = (await response.json()) as {
        source?: KnowledgeSource;
        error?: string;
      };
      if (!response.ok || !payload.source) {
        throw new Error(payload.error ?? "Unable to update approval status.");
      }
      setSources((prev) =>
        prev.map((item) => (item.id === source.id ? payload.source! : item)),
      );
      toast.success(
        nextStatus === "approved"
          ? "Knowledge source approved for visitor replies."
          : "Knowledge source moved back to draft.",
      );
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Unable to update approval.",
      );
    } finally {
      setBusySourceId(null);
    }
  };

  const handleReindex = async (source: KnowledgeSource) => {
    setBusySourceId(source.id);
    try {
      const response = await fetch(
        `/api/demo/knowledge/${encodeURIComponent(source.id)}/reindex`,
        { method: "POST" },
      );
      const payload = (await response.json()) as {
        source?: KnowledgeSource;
        chunkCount?: number;
        embeddedCount?: number;
        error?: string;
      };
      if (!response.ok || !payload.source) {
        throw new Error(payload.error ?? "Unable to re-index source.");
      }
      setSources((prev) =>
        prev.map((item) => (item.id === source.id ? payload.source! : item)),
      );
      toast.success(
        `Re-indexed ${payload.chunkCount ?? 0} chunk(s)${
          payload.embeddedCount
            ? ` with ${payload.embeddedCount} pgvector embedding(s)`
            : " (lexical index — add OPENAI_API_KEY for pgvector embeddings)"
        }.`,
      );
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Unable to re-index source.",
      );
    } finally {
      setBusySourceId(null);
    }
  };

  const locationMap = React.useMemo(() => {
    const map = new Map<string, string>();
    for (const loc of locations) map.set(loc.id, loc.name);
    return map;
  }, [locations]);

  return (
    <div className="space-y-6">
      <Card className="shadow-2xs">
        <CardHeader className="border-b border-border pb-4">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <CardTitle className="text-brand-navy">
                Approved business knowledge
              </CardTitle>
              <CardDescription>
                Only <strong>approved</strong> and <strong>active</strong>{" "}
                sources are retrieved when answering visitors. Disabling a
                source keeps past conversation history intact.
              </CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge
                variant="secondary"
                className="bg-brand-blue-tint text-brand-navy"
              >
                <Sparkles
                  className="size-3 text-brand-blue"
                  aria-hidden="true"
                />
                {embeddingsEnabled
                  ? "Hybrid pgvector + lexical"
                  : "Lexical index (add OPENAI_API_KEY for pgvector)"}
              </Badge>
              <Button variant="highlight" size="sm" onClick={openCreateDialog}>
                <Plus className="size-4" aria-hidden="true" />
                Add business information
              </Button>
            </div>
          </div>
        </CardHeader>

        <CardContent className="pt-5">
          {error ? (
            <Alert variant="destructive" className="mb-4">
              <AlertCircle className="size-4" aria-hidden="true" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : null}

          {loading ? (
            <div className="space-y-3">
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-24 w-full" />
            </div>
          ) : sources.length === 0 ? (
            <EmptyState
              icon={<BookOpen className="size-5" aria-hidden="true" />}
              title="No approved knowledge added yet"
              description="Add your self-storage FAQs, access policies, and unit size guides so the assistant can give grounded answers."
              action={
                <Button variant="highlight" onClick={openCreateDialog}>
                  Add your business information
                </Button>
              }
            />
          ) : (
            <div className="space-y-3">
              {sources.map((source) => {
                const isBusy = busySourceId === source.id;
                const scopeLabel = source.locationId
                  ? (locationMap.get(source.locationId) ?? "Single location")
                  : "All locations";

                return (
                  <div
                    key={source.id}
                    className={cn(
                      "rounded-xl border border-border bg-card p-4 transition-colors",
                      !source.isActive && "bg-muted/40 opacity-80",
                    )}
                  >
                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-semibold text-brand-navy">
                            {source.title}
                          </h3>
                          <Badge
                            variant="secondary"
                            className={cn(
                              "capitalize text-[11px]",
                              STATUS_BADGE_STYLES[source.status],
                            )}
                          >
                            {source.status}
                          </Badge>
                          <Badge variant="outline" className="text-[11px]">
                            {scopeLabel}
                          </Badge>
                          {!source.isActive ? (
                            <Badge
                              variant="outline"
                              className="border-amber-300 bg-amber-50 text-[11px] text-amber-800"
                            >
                              Disabled
                            </Badge>
                          ) : null}
                        </div>

                        <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                          {source.content}
                        </p>

                        <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px] text-muted-foreground">
                          <span className="capitalize">
                            Type: {source.sourceType.replace("_", " ")}
                          </span>
                          <span className="tabular-nums">
                            Chunks: {source.chunkCount ?? 0}
                          </span>
                          <span>
                            Indexed: {formatShortDate(source.lastIndexedAt)}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        <Button
                          variant="outline"
                          size="xs"
                          disabled={isBusy}
                          onClick={() => openEditDialog(source)}
                        >
                          <Edit3 className="size-3" aria-hidden="true" />
                          Edit
                        </Button>
                        <Button
                          variant="outline"
                          size="xs"
                          disabled={isBusy}
                          onClick={() => void handleApproveToggle(source)}
                        >
                          <CheckCircle2 className="size-3" aria-hidden="true" />
                          {source.status === "approved"
                            ? "Set draft"
                            : "Approve"}
                        </Button>
                        <Button
                          variant="outline"
                          size="xs"
                          disabled={isBusy}
                          onClick={() => void handleToggleActive(source)}
                        >
                          {source.isActive ? "Disable" : "Enable"}
                        </Button>
                        <Button
                          variant="secondary"
                          size="xs"
                          disabled={isBusy}
                          onClick={() => void handleReindex(source)}
                        >
                          <RefreshCw
                            className={cn("size-3", isBusy && "animate-spin")}
                            aria-hidden="true"
                          />
                          Re-index
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Add / Edit Knowledge Source Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle className="text-brand-navy">
              {editingSource
                ? "Edit knowledge source"
                : "Add approved business information"}
            </DialogTitle>
            <DialogDescription>
              Keep answers factual and specific. Do not include unverified
              pricing or availability promises.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveSource} className="space-y-4">
            {formError ? (
              <Alert variant="destructive">
                <AlertCircle className="size-4" aria-hidden="true" />
                <AlertDescription>{formError}</AlertDescription>
              </Alert>
            ) : null}

            <div className="grid gap-3.5 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="ks-title">Title</Label>
                <Input
                  id="ks-title"
                  required
                  value={form.title}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, title: e.target.value }))
                  }
                  placeholder="e.g. Van Loading & Trolley Access"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="ks-type">Category</Label>
                <select
                  id="ks-type"
                  value={form.sourceType}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      sourceType: e.target.value as
                        | "faq"
                        | "policy"
                        | "location_info",
                    }))
                  }
                  className="flex h-9 w-full rounded-lg border border-input bg-card px-3 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  <option value="faq">FAQ</option>
                  <option value="policy">Policy</option>
                  <option value="location_info">Location information</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="ks-location">Location scope</Label>
                <select
                  id="ks-location"
                  value={form.locationId}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, locationId: e.target.value }))
                  }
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

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="ks-status">Approval status</Label>
                <select
                  id="ks-status"
                  value={form.status}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      status: e.target.value as "draft" | "approved",
                    }))
                  }
                  className="flex h-9 w-full rounded-lg border border-input bg-card px-3 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  <option value="approved">
                    Approved (immediately usable by assistant)
                  </option>
                  <option value="draft">
                    Draft (saved for review, hidden from visitors)
                  </option>
                </select>
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="ks-content">Approved content</Label>
                <Textarea
                  id="ks-content"
                  required
                  rows={6}
                  value={form.content}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, content: e.target.value }))
                  }
                  placeholder="Enter exact approved hours, site access instructions, or policy wording..."
                />
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" variant="highlight" disabled={saving}>
                {saving ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    Saving &amp; indexing...
                  </>
                ) : editingSource ? (
                  "Save & re-index"
                ) : (
                  "Save & index"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

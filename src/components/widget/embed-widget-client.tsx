"use client";

import * as React from "react";
import {
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  FileText,
  Loader2,
  MessageSquareText,
  Send,
  X,
} from "lucide-react";
import type { KnowledgeChunkReference } from "@/domain/knowledge/schema";
import {
  STORAGE_REQUIREMENTS,
  type StorageRequirement,
} from "@/domain/leads/schema";
import { getAccessibleForegroundForHex } from "@/domain/widget/schema";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

interface WidgetPublicConfig {
  widget: {
    publicWidgetId: string;
    assistantName: string;
    welcomeMessage: string;
    suggestedQuestions: string[];
    primaryColor: string;
    logoUrl: string | null;
  };
  business: {
    name: string;
    isDemo: boolean;
  };
  locations: Array<{
    id: string;
    name: string;
    addressSummary: string | null;
  }>;
  limitReached: boolean;
  aiMode: "live_openai" | "deterministic_demo";
}

interface ChatItem {
  id: string;
  role: "visitor" | "assistant";
  content: string;
  sourceReferences: KnowledgeChunkReference[];
  suggestStaffFollowUp?: boolean;
}

const REQUIREMENT_LABELS: Record<StorageRequirement, string> = {
  household_goods: "Household goods",
  business_stock: "Business stock",
  vehicle: "Vehicle / caravan",
  student_storage: "Student storage",
  archive_documents: "Archive documents",
  other: "Other",
};

export function EmbedWidgetClient({
  publicWidgetId,
  hostOrigin,
}: {
  publicWidgetId: string;
  hostOrigin?: string;
}) {
  const [config, setConfig] = React.useState<WidgetPublicConfig | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [configError, setConfigError] = React.useState<string | null>(null);

  const [view, setView] = React.useState<"chat" | "enquiry">("chat");
  const [conversationId, setConversationId] = React.useState<string | null>(
    null,
  );
  const [messages, setMessages] = React.useState<ChatItem[]>([]);
  const [draft, setDraft] = React.useState("");
  const [sending, setSending] = React.useState(false);
  const [chatError, setChatError] = React.useState<string | null>(null);
  const [limitReached, setLimitReached] = React.useState(false);

  // Enquiry form state (only explicitly extracted fields pre-fill)
  const [visitorName, setVisitorName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [locationId, setLocationId] = React.useState("");
  const [storageRequirement, setStorageRequirement] = React.useState<
    StorageRequirement | ""
  >("");
  const [spaceSize, setSpaceSize] = React.useState("");
  const [moveInDate, setMoveInDate] = React.useState("");
  const [duration, setDuration] = React.useState("");
  const [notes, setNotes] = React.useState("");
  const [consent, setConsent] = React.useState(false);
  const [submittingLead, setSubmittingLead] = React.useState(false);
  const [leadError, setLeadError] = React.useState<string | null>(null);
  const [leadSubmittedId, setLeadSubmittedId] = React.useState<string | null>(
    null,
  );

  const counterRef = React.useRef(0);
  const endRef = React.useRef<HTMLDivElement | null>(null);

  const querySuffix = hostOrigin
    ? `?hostOrigin=${encodeURIComponent(hostOrigin)}`
    : "";

  React.useEffect(() => {
    let active = true;
    fetch(
      `/api/widget/${encodeURIComponent(publicWidgetId)}/config${querySuffix}`,
      { cache: "no-store" },
    )
      .then(async (res) => {
        const payload = (await res.json()) as WidgetPublicConfig & {
          error?: string;
        };
        if (!res.ok) {
          throw new Error(payload.error ?? "Unable to load assistant.");
        }
        return payload;
      })
      .then((payload) => {
        if (!active) return;
        setConfig(payload);
        setLimitReached(Boolean(payload.limitReached));
        setMessages([
          {
            id: "welcome",
            role: "assistant",
            content: payload.widget.welcomeMessage,
            sourceReferences: [],
          },
        ]);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setConfigError(
          err instanceof Error ? err.message : "Unable to load assistant.",
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [publicWidgetId, querySuffix]);

  React.useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending]);

  const requestCloseParent = () => {
    if (typeof window !== "undefined" && window.parent !== window) {
      window.parent.postMessage(
        { type: "storagelead:close" },
        hostOrigin || "*",
      );
    }
  };

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || !config || sending) return;

    setChatError(null);
    setSending(true);
    setDraft("");

    counterRef.current += 1;
    setMessages((prev) => [
      ...prev,
      {
        id: `v-${counterRef.current}`,
        role: "visitor",
        content: trimmed,
        sourceReferences: [],
      },
    ]);

    try {
      const res = await fetch(
        `/api/widget/${encodeURIComponent(publicWidgetId)}/messages${querySuffix}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ content: trimmed, conversationId }),
        },
      );
      const payload = (await res.json()) as {
        error?: string;
        conversationId?: string | null;
        limitReached?: boolean;
        suggestStaffFollowUp?: boolean;
        assistantMessage?: {
          id: string;
          content: string;
          sourceReferences: KnowledgeChunkReference[];
        };
        extractedRequirements?: {
          locationId: string | null;
          storageRequirement: StorageRequirement | null;
          propertyOrSpaceSize: string | null;
          moveInDate: string | null;
          expectedDuration: string | null;
        };
      };

      if (!res.ok || !payload.assistantMessage) {
        throw new Error(payload.error ?? "Unable to send message.");
      }

      if (payload.conversationId) setConversationId(payload.conversationId);
      if (payload.limitReached) setLimitReached(true);

      setMessages((prev) => [
        ...prev,
        {
          id: payload.assistantMessage!.id,
          role: "assistant",
          content: payload.assistantMessage!.content,
          sourceReferences: payload.assistantMessage!.sourceReferences ?? [],
          suggestStaffFollowUp: payload.suggestStaffFollowUp,
        },
      ]);

      const ext = payload.extractedRequirements;
      if (ext) {
        if (!locationId && ext.locationId) setLocationId(ext.locationId);
        if (!storageRequirement && ext.storageRequirement) {
          setStorageRequirement(ext.storageRequirement);
        }
        if (!spaceSize && ext.propertyOrSpaceSize) {
          setSpaceSize(ext.propertyOrSpaceSize);
        }
        if (!moveInDate && ext.moveInDate) setMoveInDate(ext.moveInDate);
        if (!duration && ext.expectedDuration) setDuration(ext.expectedDuration);
      }
    } catch (err) {
      setChatError(
        err instanceof Error ? err.message : "Unable to reach assistant.",
      );
    } finally {
      setSending(false);
    }
  };

  const handleSubmitLead = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!config || submittingLead) return;
    setLeadError(null);
    setSubmittingLead(true);

    try {
      const res = await fetch(
        `/api/widget/${encodeURIComponent(publicWidgetId)}/leads${querySuffix}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            visitorName: visitorName || null,
            email: email || null,
            phone: phone || null,
            consentToContact: consent,
            locationId: locationId || null,
            storageRequirement: storageRequirement || null,
            propertyOrSpaceSize: spaceSize || null,
            moveInDate: moveInDate || null,
            expectedDuration: duration || null,
            additionalNotes: notes || null,
            conversationId,
          }),
        },
      );
      const payload = (await res.json()) as {
        lead?: { id: string };
        error?: string;
      };
      if (!res.ok || !payload.lead) {
        throw new Error(payload.error ?? "Please check your enquiry details.");
      }
      setLeadSubmittedId(payload.lead.id);
    } catch (err) {
      setLeadError(
        err instanceof Error ? err.message : "Unable to submit enquiry.",
      );
    } finally {
      setSubmittingLead(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-screen flex-col gap-3 bg-card p-4">
        <Skeleton className="h-14 w-full rounded-lg" />
        <Skeleton className="flex-1 w-full rounded-lg" />
      </div>
    );
  }

  if (configError || !config) {
    return (
      <div className="flex h-screen items-center justify-center bg-background p-4">
        <Alert variant="destructive" className="max-w-sm">
          <AlertCircle className="size-4" />
          <AlertTitle>Assistant unavailable</AlertTitle>
          <AlertDescription>{configError}</AlertDescription>
        </Alert>
      </div>
    );
  }

  const primaryColor = config.widget.primaryColor;
  const headerFg = getAccessibleForegroundForHex(primaryColor);

  return (
    <div className="flex h-screen flex-col bg-card text-foreground">
      {/* Branded white-label header (strict validated hex colour) */}
      <header
        className="flex shrink-0 items-center justify-between px-4 py-3"
        style={{ backgroundColor: primaryColor, color: headerFg }}
      >
        <div className="flex min-w-0 items-center gap-2.5">
          {config.widget.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={config.widget.logoUrl}
              alt={`${config.business.name} logo`}
              className="size-8 shrink-0 rounded-md bg-white/90 object-contain p-0.5"
            />
          ) : (
            <div className="flex size-8 shrink-0 items-center justify-center rounded-md bg-black/15">
              <MessageSquareText className="size-4" aria-hidden="true" />
            </div>
          )}
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold leading-tight">
              {config.widget.assistantName}
            </p>
            <p className="truncate text-[11px] opacity-85">
              {config.business.name}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={requestCloseParent}
          aria-label="Close assistant"
          className="cursor-pointer rounded-md p-1 opacity-85 transition-opacity hover:opacity-100"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      </header>

      {/* Mode switcher bar */}
      <div className="grid shrink-0 grid-cols-2 border-b border-border bg-background p-1 text-xs font-medium">
        <button
          type="button"
          onClick={() => setView("chat")}
          className={cn(
            "flex cursor-pointer items-center justify-center gap-1.5 rounded-md py-1.5 transition-colors",
            view === "chat"
              ? "bg-card text-brand-navy shadow-2xs"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          <MessageSquareText className="size-3.5" aria-hidden="true" />
          Ask a question
        </button>
        <button
          type="button"
          onClick={() => setView("enquiry")}
          className={cn(
            "flex cursor-pointer items-center justify-center gap-1.5 rounded-md py-1.5 transition-colors",
            view === "enquiry"
              ? "bg-card text-brand-navy shadow-2xs"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          <ClipboardList className="size-3.5" aria-hidden="true" />
          Request callback
        </button>
      </div>

      {view === "chat" ? (
        <>
          <div
            aria-live="polite"
            className="flex-1 space-y-3 overflow-y-auto px-4 py-3.5"
          >
            {config.aiMode === "deterministic_demo" ? (
              <p className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-[11px] text-muted-foreground">
                Deterministic Demo Mode (no live AI key configured)
              </p>
            ) : null}

            {messages.map((msg) => (
              <div
                key={msg.id}
                className={cn(
                  "flex flex-col gap-1",
                  msg.role === "visitor" ? "items-end" : "items-start",
                )}
              >
                <div
                  className={cn(
                    "max-w-[90%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-line",
                    msg.role === "visitor"
                      ? "rounded-tr-sm"
                      : "rounded-tl-sm border border-border bg-background text-foreground",
                  )}
                  style={
                    msg.role === "visitor"
                      ? { backgroundColor: primaryColor, color: headerFg }
                      : undefined
                  }
                >
                  {msg.content}
                </div>

                {msg.sourceReferences.length > 0 ? (
                  <div className="flex flex-wrap gap-1">
                    {msg.sourceReferences.map((ref) => (
                      <Badge
                        key={ref.chunkId}
                        variant="secondary"
                        className="text-[10px] font-normal"
                      >
                        <FileText className="size-2.5" aria-hidden="true" />
                        {ref.sourceTitle}
                      </Badge>
                    ))}
                  </div>
                ) : null}

                {msg.suggestStaffFollowUp ? (
                  <button
                    type="button"
                    onClick={() => setView("enquiry")}
                    className="cursor-pointer rounded-md border border-brand-orange/40 bg-brand-orange-tint px-2.5 py-1 text-[11px] font-medium text-brand-orange-ink"
                  >
                    Leave your details for staff follow-up →
                  </button>
                ) : null}
              </div>
            ))}

            {messages.length === 1 &&
            config.widget.suggestedQuestions.length > 0 ? (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {config.widget.suggestedQuestions.map((q) => (
                  <button
                    key={q}
                    type="button"
                    disabled={sending || limitReached}
                    onClick={() => void sendMessage(q)}
                    className="cursor-pointer rounded-full border border-border bg-background px-2.5 py-1 text-left text-[11px] font-medium text-brand-navy hover:bg-muted disabled:opacity-50"
                  >
                    {q}
                  </button>
                ))}
              </div>
            ) : null}

            {sending ? (
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Loader2 className="size-3 animate-spin" />
                Checking approved information...
              </div>
            ) : null}

            {limitReached ? (
              <Alert className="border-brand-orange/40 bg-brand-orange-tint/70">
                <AlertDescription className="text-xs">
                  Monthly chat allowance reached. Switch to{" "}
                  <button
                    type="button"
                    onClick={() => setView("enquiry")}
                    className="cursor-pointer font-semibold underline"
                  >
                    Request callback
                  </button>{" "}
                  to reach the team directly.
                </AlertDescription>
              </Alert>
            ) : null}

            {chatError ? (
              <Alert variant="destructive">
                <AlertDescription className="text-xs">
                  {chatError}
                </AlertDescription>
              </Alert>
            ) : null}
            <div ref={endRef} />
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage(draft);
            }}
            className="flex shrink-0 items-center gap-2 border-t border-border p-3"
          >
            <Label htmlFor="embed-chat-input" className="sr-only">
              Type your storage question
            </Label>
            <Input
              id="embed-chat-input"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              disabled={sending || (limitReached && !conversationId)}
              placeholder="Ask about hours, sizes, or policies..."
              className="h-9 flex-1 text-xs"
            />
            <Button
              type="submit"
              size="icon"
              aria-label="Send message"
              disabled={
                sending ||
                (limitReached && !conversationId) ||
                !draft.trim()
              }
              style={{ backgroundColor: primaryColor, color: headerFg }}
            >
              <Send className="size-3.5" aria-hidden="true" />
            </Button>
          </form>
        </>
      ) : (
        <div className="flex-1 overflow-y-auto px-4 py-3.5">
          {leadSubmittedId ? (
            <Alert className="border-green-600/25 bg-green-50/70">
              <CheckCircle2 className="size-4 text-success" />
              <AlertTitle className="text-sm text-brand-navy">
                Enquiry received
              </AlertTitle>
              <AlertDescription className="mt-1 text-xs text-muted-foreground">
                Thank you. Your details have been saved for{" "}
                <strong>{config.business.name}</strong> (Ref:{" "}
                <code>{leadSubmittedId.slice(0, 8)}</code>).
              </AlertDescription>
            </Alert>
          ) : (
            <form onSubmit={handleSubmitLead} className="space-y-3 text-xs">
              {leadError ? (
                <Alert variant="destructive">
                  <AlertDescription className="text-xs">
                    {leadError}
                  </AlertDescription>
                </Alert>
              ) : null}

              <div className="space-y-1">
                <Label htmlFor="embed-name" className="text-xs">
                  Name
                </Label>
                <Input
                  id="embed-name"
                  value={visitorName}
                  onChange={(e) => setVisitorName(e.target.value)}
                  className="h-8 text-xs"
                  placeholder="Alex Taylor"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <Label htmlFor="embed-email" className="text-xs">
                    Email
                  </Label>
                  <Input
                    id="embed-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="h-8 text-xs"
                    placeholder="you@example.com"
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="embed-phone" className="text-xs">
                    Phone
                  </Label>
                  <Input
                    id="embed-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="h-8 text-xs"
                    placeholder="0117 496 0000"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <Label htmlFor="embed-location" className="text-xs">
                    Location
                  </Label>
                  <select
                    id="embed-location"
                    value={locationId}
                    onChange={(e) => setLocationId(e.target.value)}
                    className="flex h-8 w-full rounded-md border border-input bg-card px-2 text-xs"
                  >
                    <option value="">Not specified</option>
                    {config.locations.map((loc) => (
                      <option key={loc.id} value={loc.id}>
                        {loc.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <Label htmlFor="embed-req" className="text-xs">
                    Storing
                  </Label>
                  <select
                    id="embed-req"
                    value={storageRequirement}
                    onChange={(e) =>
                      setStorageRequirement(
                        e.target.value as StorageRequirement | "",
                      )
                    }
                    className="flex h-8 w-full rounded-md border border-input bg-card px-2 text-xs"
                  >
                    <option value="">Not specified</option>
                    {STORAGE_REQUIREMENTS.map((r) => (
                      <option key={r} value={r}>
                        {REQUIREMENT_LABELS[r]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <Label htmlFor="embed-size" className="text-xs">
                    Approx. size
                  </Label>
                  <Input
                    id="embed-size"
                    value={spaceSize}
                    onChange={(e) => setSpaceSize(e.target.value)}
                    className="h-8 text-xs"
                    placeholder="e.g. 50 sq ft"
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="embed-movein" className="text-xs">
                    Move-in date
                  </Label>
                  <Input
                    id="embed-movein"
                    value={moveInDate}
                    onChange={(e) => setMoveInDate(e.target.value)}
                    className="h-8 text-xs"
                    placeholder="Next Friday"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <Label htmlFor="embed-notes" className="text-xs">
                  Notes (optional)
                </Label>
                <Textarea
                  id="embed-notes"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="text-xs"
                  placeholder="Any specific questions for the site team..."
                />
              </div>

              {/* Immutable safety & consent copy (cannot be altered by white-label branding) */}
              <div className="rounded-lg border border-border bg-background p-2.5 text-[11px] leading-relaxed text-muted-foreground">
                <p>
                  Your contact details are shared only with{" "}
                  <strong>{config.business.name}</strong> to reply to this
                  enquiry (never for unrelated marketing).
                </p>
                <div className="mt-2 flex items-start gap-2">
                  <Checkbox
                    id="embed-consent"
                    checked={consent}
                    onCheckedChange={(v) => setConsent(Boolean(v))}
                  />
                  <Label
                    htmlFor="embed-consent"
                    className="cursor-pointer text-[11px] font-medium leading-snug text-foreground"
                  >
                    I agree for {config.business.name} to contact me about this
                    enquiry.
                  </Label>
                </div>
              </div>

              <Button
                type="submit"
                disabled={submittingLead}
                className="h-9 w-full text-xs font-semibold"
                style={{ backgroundColor: primaryColor, color: headerFg }}
              >
                {submittingLead ? "Sending..." : "Submit enquiry"}
              </Button>
            </form>
          )}
        </div>
      )}

      {/* Discreet attribution footer */}
      <footer className="shrink-0 border-t border-border bg-background px-3 py-1.5 text-center text-[10px] text-muted-foreground">
        Powered by StorageLead AI
      </footer>
    </div>
  );
}

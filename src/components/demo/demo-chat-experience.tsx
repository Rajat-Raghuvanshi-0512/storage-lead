"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Database,
  FileText,
  Loader2,
  MapPin,
  MessageSquareText,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import type { KnowledgeChunkReference } from "@/domain/knowledge/schema";
import {
  PREFERRED_CONTACT_METHODS,
  STORAGE_REQUIREMENTS,
  type PreferredContactMethod,
  type StorageRequirement,
} from "@/domain/leads/schema";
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
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

interface DemoBootstrapPayload {
  widget: {
    publicWidgetId: string;
    assistantName: string;
    welcomeMessage: string;
    suggestedQuestions: string[];
    primaryColor: string;
  };
  business: {
    name: string;
    isDemo: boolean;
    timezone: string;
  };
  locations: Array<{
    id: string;
    name: string;
    addressSummary: string | null;
  }>;
  usage?: {
    conversationsThisMonth: number;
    monthlyConversationLimit: number;
    limitReached: boolean;
  };
  runtime: {
    aiMode: "live_openai" | "deterministic_demo";
    emailMode: "resend" | "dev_log";
    persistenceMode: "supabase" | "local_demo";
  };
}

interface ChatBubble {
  id: string;
  role: "visitor" | "assistant";
  content: string;
  sourceReferences: KnowledgeChunkReference[];
  suggestStaffFollowUp?: boolean;
}

interface LeadFormState {
  visitorName: string;
  email: string;
  phone: string;
  preferredContactMethod: PreferredContactMethod | "";
  locationId: string;
  storageRequirement: StorageRequirement | "";
  propertyOrSpaceSize: string;
  moveInDate: string;
  expectedDuration: string;
  budgetRange: string;
  additionalNotes: string;
  consentToContact: boolean;
}

const INITIAL_FORM: LeadFormState = {
  visitorName: "",
  email: "",
  phone: "",
  preferredContactMethod: "email",
  locationId: "",
  storageRequirement: "",
  propertyOrSpaceSize: "",
  moveInDate: "",
  expectedDuration: "",
  budgetRange: "",
  additionalNotes: "",
  consentToContact: false,
};

const STORAGE_REQUIREMENT_LABELS: Record<StorageRequirement, string> = {
  household_goods: "Household goods / moving home",
  business_stock: "Business stock / commercial",
  vehicle: "Vehicle / caravan",
  student_storage: "Student storage",
  archive_documents: "Archive documents",
  other: "Other",
};

const CONTACT_METHOD_LABELS: Record<PreferredContactMethod, string> = {
  email: "Email",
  phone: "Phone",
  either: "Either email or phone",
};

export function DemoChatExperience() {
  const [bootstrap, setBootstrap] = React.useState<DemoBootstrapPayload | null>(
    null,
  );
  const [loadingBootstrap, setLoadingBootstrap] = React.useState(true);
  const [bootstrapError, setBootstrapError] = React.useState<string | null>(
    null,
  );

  const [conversationId, setConversationId] = React.useState<string | null>(
    null,
  );
  const [messages, setMessages] = React.useState<ChatBubble[]>([]);
  const [draftMessage, setDraftMessage] = React.useState("");
  const [sendingMessage, setSendingMessage] = React.useState(false);
  const [chatError, setChatError] = React.useState<string | null>(null);
  const [limitReached, setLimitReached] = React.useState(false);

  const [form, setForm] = React.useState<LeadFormState>(INITIAL_FORM);
  const [submittingLead, setSubmittingLead] = React.useState(false);
  const [leadError, setLeadError] = React.useState<string | null>(null);
  const [submittedLead, setSubmittedLead] = React.useState<{
    id: string;
    notificationStatus: "sent" | "dev_logged" | "failed";
  } | null>(null);

  const transcriptEndRef = React.useRef<HTMLDivElement | null>(null);
  const leadFormRef = React.useRef<HTMLFormElement | null>(null);
  const optimisticCounterRef = React.useRef(0);

  const fetchBootstrapPayload = React.useCallback(async () => {
    const response = await fetch("/api/demo/bootstrap", {
      cache: "no-store",
    });
    const payload = (await response.json()) as DemoBootstrapPayload & {
      error?: string;
    };
    if (!response.ok) {
      throw new Error(
        payload.error ?? "Unable to load demo assistant configuration.",
      );
    }
    return payload;
  }, []);

  const handleRetryBootstrap = async () => {
    setLoadingBootstrap(true);
    setBootstrapError(null);
    try {
      const payload = await fetchBootstrapPayload();
      setBootstrap(payload);
      setMessages([
        {
          id: "welcome",
          role: "assistant",
          content: payload.widget.welcomeMessage,
          sourceReferences: [],
        },
      ]);
    } catch (error) {
      setBootstrapError(
        error instanceof Error
          ? error.message
          : "Unable to load demo configuration.",
      );
    } finally {
      setLoadingBootstrap(false);
    }
  };

  React.useEffect(() => {
    let active = true;
    fetchBootstrapPayload()
      .then((payload) => {
        if (!active) return;
        setBootstrap(payload);
        setLimitReached(Boolean(payload.usage?.limitReached));
        setMessages([
          {
            id: "welcome",
            role: "assistant",
            content: payload.widget.welcomeMessage,
            sourceReferences: [],
          },
        ]);
        setBootstrapError(null);
      })
      .catch((error: unknown) => {
        if (!active) return;
        setBootstrapError(
          error instanceof Error
            ? error.message
            : "Unable to load demo configuration.",
        );
      })
      .finally(() => {
        if (active) setLoadingBootstrap(false);
      });
    return () => {
      active = false;
    };
  }, [fetchBootstrapPayload]);

  React.useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sendingMessage]);

  const handleResetChat = () => {
    if (!bootstrap) return;
    setConversationId(null);
    setMessages([
      {
        id: "welcome",
        role: "assistant",
        content: bootstrap.widget.welcomeMessage,
        sourceReferences: [],
      },
    ]);
    setChatError(null);
    setForm(INITIAL_FORM);
    setSubmittedLead(null);
    setLeadError(null);
  };

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || !bootstrap || sendingMessage) return;

    setChatError(null);
    setSendingMessage(true);
    setDraftMessage("");

    optimisticCounterRef.current += 1;
    const optimisticId = `visitor-${optimisticCounterRef.current}`;
    setMessages((prev) => [
      ...prev,
      {
        id: optimisticId,
        role: "visitor",
        content: trimmed,
        sourceReferences: [],
      },
    ]);

    try {
      const response = await fetch(
        `/api/widget/${encodeURIComponent(bootstrap.widget.publicWidgetId)}/messages`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            content: trimmed,
            conversationId,
          }),
        },
      );

      const payload = (await response.json()) as {
        error?: string;
        conversationId?: string;
        assistantMessage?: {
          id: string;
          content: string;
          sourceReferences: KnowledgeChunkReference[];
        };
        suggestStaffFollowUp?: boolean;
        limitReached?: boolean;
        extractedRequirements?: {
          locationId: string | null;
          storageRequirement: StorageRequirement | null;
          propertyOrSpaceSize: string | null;
          moveInDate: string | null;
          expectedDuration: string | null;
          budgetRange: string | null;
        };
      };

      if (!response.ok || !payload.assistantMessage) {
        throw new Error(
          payload.error ?? "Unable to send your message right now.",
        );
      }

      if (payload.conversationId) {
        setConversationId(payload.conversationId);
      }
      if (payload.limitReached) {
        setLimitReached(true);
      }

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

      // Merge only explicitly extracted non-null fields into the enquiry form
      const extracted = payload.extractedRequirements;
      if (extracted) {
        setForm((prev) => ({
          ...prev,
          locationId: prev.locationId || extracted.locationId || "",
          storageRequirement:
            prev.storageRequirement || extracted.storageRequirement || "",
          propertyOrSpaceSize:
            prev.propertyOrSpaceSize || extracted.propertyOrSpaceSize || "",
          moveInDate: prev.moveInDate || extracted.moveInDate || "",
          expectedDuration:
            prev.expectedDuration || extracted.expectedDuration || "",
          budgetRange: prev.budgetRange || extracted.budgetRange || "",
        }));
      }
    } catch (error) {
      setChatError(
        error instanceof Error
          ? error.message
          : "Unable to reach the assistant.",
      );
    } finally {
      setSendingMessage(false);
    }
  };

  const handleChatSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void sendMessage(draftMessage);
  };

  const handleLeadSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!bootstrap || submittingLead) return;

    setLeadError(null);
    setSubmittingLead(true);

    try {
      const response = await fetch(
        `/api/widget/${encodeURIComponent(bootstrap.widget.publicWidgetId)}/leads`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            visitorName: form.visitorName || null,
            email: form.email || null,
            phone: form.phone || null,
            preferredContactMethod: form.preferredContactMethod || null,
            consentToContact: form.consentToContact,
            locationId: form.locationId || null,
            storageRequirement: form.storageRequirement || null,
            propertyOrSpaceSize: form.propertyOrSpaceSize || null,
            moveInDate: form.moveInDate || null,
            expectedDuration: form.expectedDuration || null,
            budgetRange: form.budgetRange || null,
            additionalNotes: form.additionalNotes || null,
            conversationId,
          }),
        },
      );

      const payload = (await response.json()) as {
        error?: string;
        lead?: { id: string };
        notification?: { status: "sent" | "dev_logged" | "failed" };
      };

      if (!response.ok || !payload.lead) {
        throw new Error(
          payload.error ?? "Please review the highlighted enquiry fields.",
        );
      }

      const notifStatus = payload.notification?.status ?? "dev_logged";
      setSubmittedLead({
        id: payload.lead.id,
        notificationStatus: notifStatus,
      });

      toast.success("Enquiry saved for Harbourside Self Storage (Demo)");
    } catch (error) {
      setLeadError(
        error instanceof Error ? error.message : "Unable to save your enquiry.",
      );
    } finally {
      setSubmittingLead(false);
    }
  };

  if (loadingBootstrap) {
    return (
      <div className="grid gap-6 lg:grid-cols-12">
        <Skeleton className="h-[580px] rounded-xl lg:col-span-7" />
        <Skeleton className="h-[580px] rounded-xl lg:col-span-5" />
      </div>
    );
  }

  if (bootstrapError || !bootstrap) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="size-4" aria-hidden="true" />
        <AlertTitle>Unable to load demonstration assistant</AlertTitle>
        <AlertDescription className="mt-2 space-y-3">
          <p>{bootstrapError}</p>
          <Button variant="outline" size="sm" onClick={() => void handleRetryBootstrap()}>
            Try again
          </Button>
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="space-y-6">
      {/* Transparent runtime & demonstration status bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3 shadow-2xs">
        <div className="flex flex-wrap items-center gap-2.5">
          <Badge
            variant="secondary"
            className="bg-brand-orange-tint text-brand-orange-ink"
          >
            Demonstration · Synthetic business data
          </Badge>

          {bootstrap.runtime.aiMode === "live_openai" ? (
            <Badge
              variant="secondary"
              className="bg-brand-blue-tint text-brand-navy"
            >
              <Sparkles
                className="size-3 text-brand-blue"
                aria-hidden="true"
              />
              Live OpenAI Responses API
            </Badge>
          ) : (
            <Badge
              variant="outline"
              className="border-brand-orange/40 bg-brand-orange-tint/40 text-brand-navy"
            >
              <ShieldCheck
                className="size-3 text-brand-orange-ink"
                aria-hidden="true"
              />
              Deterministic Demo Mode (No OPENAI_API_KEY)
            </Badge>
          )}

          <Badge variant="outline" className="text-muted-foreground">
            <Database className="size-3" aria-hidden="true" />
            {bootstrap.runtime.persistenceMode === "supabase"
              ? "Supabase PostgreSQL"
              : "Local Demo Store"}
          </Badge>
        </div>

        <Link
          href="/demo/dashboard"
          className={buttonVariants({ variant: "outline", size: "sm" })}
        >
          View captured leads
          <ArrowRight className="size-3.5" aria-hidden="true" />
        </Link>
      </div>

      {/* Main 2-column demo layout */}
      <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
        {/* Embedded Assistant Chat Panel (7 cols) */}
        <Card className="overflow-hidden border-border shadow-md lg:col-span-7">
          <div className="flex items-center justify-between border-b border-white/10 bg-brand-navy px-5 py-4 text-white">
            <div className="flex items-center gap-3">
              <div className="flex size-9 items-center justify-center rounded-lg bg-brand-blue text-white">
                <MessageSquareText className="size-4" aria-hidden="true" />
              </div>
              <div>
                <p className="text-sm font-semibold leading-tight">
                  {bootstrap.widget.assistantName}
                </p>
                <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-300">
                  <span
                    className="size-2 rounded-full bg-brand-orange"
                    aria-hidden="true"
                  />
                  {bootstrap.business.name}
                </p>
              </div>
            </div>

            <Button
              variant="ghost"
              size="sm"
              onClick={handleResetChat}
              className="text-slate-200 hover:bg-white/10 hover:text-white"
            >
              <RotateCcw className="size-3.5" aria-hidden="true" />
              Reset
            </Button>
          </div>

          <CardContent className="flex flex-col p-0">
            {/* Suggested questions bar */}
            <div className="border-b border-border bg-background/80 px-5 py-3">
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Try a question (includes supported FAQs &amp; unsupported live
                pricing/availability)
              </p>
              <div className="flex flex-wrap gap-2">
                {bootstrap.widget.suggestedQuestions.map((question) => (
                  <button
                    key={question}
                    type="button"
                    disabled={sendingMessage}
                    onClick={() => void sendMessage(question)}
                    className="cursor-pointer rounded-full border border-border bg-card px-3 py-1 text-left text-xs font-medium text-brand-navy transition-colors hover:border-brand-blue/40 hover:bg-brand-blue-tint/70 disabled:opacity-50"
                  >
                    {question}
                  </button>
                ))}
              </div>
            </div>

            {/* Conversation transcript */}
            <div
              aria-live="polite"
              aria-label="Assistant conversation"
              className="flex h-[390px] flex-col gap-4 overflow-y-auto px-5 py-5"
            >
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={cn(
                    "flex flex-col gap-1.5",
                    message.role === "visitor" ? "items-end" : "items-start",
                  )}
                >
                  <div
                    className={cn(
                      "max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-line",
                      message.role === "visitor"
                        ? "rounded-tr-sm bg-brand-blue text-white shadow-2xs"
                        : "rounded-tl-sm border border-border bg-background text-foreground",
                    )}
                  >
                    {message.content}
                  </div>

                  {/* Cited approved knowledge sources */}
                  {message.role === "assistant" &&
                  message.sourceReferences.length > 0 ? (
                    <div className="flex flex-wrap items-center gap-1.5 pl-1">
                      {message.sourceReferences.map((ref) => (
                        <Badge
                          key={ref.chunkId}
                          variant="secondary"
                          className="bg-brand-blue-tint text-[11px] font-normal text-brand-navy"
                        >
                          <FileText
                            className="size-3 text-brand-blue"
                            aria-hidden="true"
                          />
                          Source: {ref.sourceTitle}
                        </Badge>
                      ))}
                    </div>
                  ) : null}

                  {/* Subtle handoff prompt when info is unavailable */}
                  {message.role === "assistant" &&
                  message.suggestStaffFollowUp ? (
                    <button
                      type="button"
                      onClick={() =>
                        leadFormRef.current?.scrollIntoView({
                          behavior: "smooth",
                          block: "start",
                        })
                      }
                      className="cursor-pointer rounded-lg border border-brand-orange/35 bg-brand-orange-tint/75 px-3 py-1.5 text-xs font-medium text-brand-orange-ink transition-colors hover:bg-brand-orange-tint"
                    >
                      Need a staff quote or availability check? Complete the
                      enquiry form →
                    </button>
                  ) : null}
                </div>
              ))}

              {sendingMessage ? (
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Loader2 className="size-3.5 animate-spin text-brand-blue" />
                  Checking approved Harbourside information...
                </div>
              ) : null}
              <div ref={transcriptEndRef} />
            </div>

            {limitReached ? (
              <div className="px-5 pb-3">
                <Alert className="border-brand-orange/40 bg-brand-orange-tint/70">
                  <AlertCircle
                    className="size-4 text-brand-orange-ink"
                    aria-hidden="true"
                  />
                  <AlertTitle className="text-brand-navy">
                    Monthly assistant allowance reached
                  </AlertTitle>
                  <AlertDescription className="text-muted-foreground">
                    New automated conversations are paused until the next period
                    or limit increase. You can still submit your enquiry using
                    the form right next to this chat and our team will reply.
                  </AlertDescription>
                </Alert>
              </div>
            ) : null}

            {chatError ? (
              <div className="px-5 pb-3">
                <Alert variant="destructive">
                  <AlertCircle className="size-4" aria-hidden="true" />
                  <AlertDescription>{chatError}</AlertDescription>
                </Alert>
              </div>
            ) : null}

            {/* Message composer */}
            <form
              onSubmit={handleChatSubmit}
              className="flex items-center gap-2 border-t border-border bg-card p-4"
            >
              <Label htmlFor="demo-chat-input" className="sr-only">
                Ask Harbourside Self Storage a question
              </Label>
              <Input
                id="demo-chat-input"
                value={draftMessage}
                onChange={(event) => setDraftMessage(event.target.value)}
                placeholder={
                  limitReached && !conversationId
                    ? "Monthly chat cap reached — use the enquiry form to contact staff"
                    : "Ask about hours, unit sizes, insurance, or pricing..."
                }
                maxLength={2000}
                disabled={sendingMessage || (limitReached && !conversationId)}
                className="flex-1 bg-background"
              />
              <Button
                type="submit"
                disabled={
                  sendingMessage ||
                  (limitReached && !conversationId) ||
                  draftMessage.trim().length === 0
                }
                className="h-9 px-4"
              >
                <Send className="size-3.5" aria-hidden="true" />
                Send
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Right column: Fictional locations + Consented Enquiry Form (5 cols) */}
        <div className="space-y-6 lg:col-span-5">
          {/* Structured Lead Capture Form */}
          <Card className="border-border shadow-md">
            <CardHeader className="border-b border-border pb-4">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-base text-brand-navy">
                  Request staff follow-up
                </CardTitle>
                {conversationId ? (
                  <Badge
                    variant="secondary"
                    className="bg-brand-blue-tint text-[11px] text-brand-navy"
                  >
                    Linked to chat
                  </Badge>
                ) : null}
              </div>
              <CardDescription>
                Requirements shared in chat pre-fill automatically. Unmentioned
                fields stay blank and are stored as unknown.
              </CardDescription>
            </CardHeader>

            <CardContent className="pt-5">
              {submittedLead ? (
                <div className="space-y-4">
                  <Alert className="border-green-600/25 bg-green-50/70">
                    <CheckCircle2
                      className="size-4 text-success"
                      aria-hidden="true"
                    />
                    <AlertTitle className="text-brand-navy">
                      Enquiry saved for {bootstrap.business.name}
                    </AlertTitle>
                    <AlertDescription className="mt-1 space-y-1.5 text-muted-foreground">
                      <p>
                        Reference:{" "}
                        <code className="font-mono text-xs text-foreground">
                          {submittedLead.id.slice(0, 8)}
                        </code>
                      </p>
                      <p>
                        {submittedLead.notificationStatus === "sent"
                          ? "A notification email was sent to the configured site team."
                          : submittedLead.notificationStatus === "dev_logged"
                            ? "Development mode: notification recorded in server logs (configure RESEND_API_KEY for live email delivery)."
                            : "Your enquiry is safely saved in the dashboard, though the email notification provider was unavailable."}
                      </p>
                    </AlertDescription>
                  </Alert>

                  <div className="flex flex-wrap gap-2.5">
                    <Link
                      href="/demo/dashboard"
                      className={buttonVariants({ variant: "highlight" })}
                    >
                      Open in Demo Dashboard
                      <ArrowRight className="size-4" aria-hidden="true" />
                    </Link>
                    <Button
                      variant="outline"
                      onClick={() => {
                        setSubmittedLead(null);
                        setForm(INITIAL_FORM);
                      }}
                    >
                      Submit another enquiry
                    </Button>
                  </div>
                </div>
              ) : (
                <form
                  ref={leadFormRef}
                  onSubmit={handleLeadSubmit}
                  className="space-y-4"
                >
                  {leadError ? (
                    <Alert variant="destructive">
                      <AlertCircle className="size-4" aria-hidden="true" />
                      <AlertDescription>{leadError}</AlertDescription>
                    </Alert>
                  ) : null}

                  <div className="grid gap-3.5 sm:grid-cols-2">
                    <div className="space-y-1.5 sm:col-span-2">
                      <Label htmlFor="lead-name">Your name</Label>
                      <Input
                        id="lead-name"
                        value={form.visitorName}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, visitorName: e.target.value }))
                        }
                        placeholder="e.g. Alex Taylor"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="lead-email">Email address</Label>
                      <Input
                        id="lead-email"
                        type="email"
                        value={form.email}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, email: e.target.value }))
                        }
                        placeholder="alex@example.com"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="lead-phone">Phone (optional)</Label>
                      <Input
                        id="lead-phone"
                        type="tel"
                        value={form.phone}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, phone: e.target.value }))
                        }
                        placeholder="0117 496 0000"
                      />
                    </div>
                  </div>

                  <Separator />

                  <div className="grid gap-3.5 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="lead-location">Preferred location</Label>
                      <select
                        id="lead-location"
                        value={form.locationId}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, locationId: e.target.value }))
                        }
                        className="flex h-9 w-full rounded-lg border border-input bg-card px-3 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                      >
                        <option value="">Not specified</option>
                        {bootstrap.locations.map((loc) => (
                          <option key={loc.id} value={loc.id}>
                            {loc.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="lead-requirement">
                        What are you storing?
                      </Label>
                      <select
                        id="lead-requirement"
                        value={form.storageRequirement}
                        onChange={(e) =>
                          setForm((f) => ({
                            ...f,
                            storageRequirement: e.target.value as
                              | StorageRequirement
                              | "",
                          }))
                        }
                        className="flex h-9 w-full rounded-lg border border-input bg-card px-3 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                      >
                        <option value="">Not specified</option>
                        {STORAGE_REQUIREMENTS.map((req) => (
                          <option key={req} value={req}>
                            {STORAGE_REQUIREMENT_LABELS[req]}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="lead-size">Space / property size</Label>
                      <Input
                        id="lead-size"
                        value={form.propertyOrSpaceSize}
                        onChange={(e) =>
                          setForm((f) => ({
                            ...f,
                            propertyOrSpaceSize: e.target.value,
                          }))
                        }
                        placeholder="e.g. 50 sq ft or 2-bed flat"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="lead-movein">Ideal move-in date</Label>
                      <Input
                        id="lead-movein"
                        value={form.moveInDate}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, moveInDate: e.target.value }))
                        }
                        placeholder="e.g. Next Friday"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="lead-duration">Expected duration</Label>
                      <Input
                        id="lead-duration"
                        value={form.expectedDuration}
                        onChange={(e) =>
                          setForm((f) => ({
                            ...f,
                            expectedDuration: e.target.value,
                          }))
                        }
                        placeholder="e.g. 3 months"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="lead-contact-method">
                        Preferred contact
                      </Label>
                      <select
                        id="lead-contact-method"
                        value={form.preferredContactMethod}
                        onChange={(e) =>
                          setForm((f) => ({
                            ...f,
                            preferredContactMethod: e.target.value as
                              | PreferredContactMethod
                              | "",
                          }))
                        }
                        className="flex h-9 w-full rounded-lg border border-input bg-card px-3 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                      >
                        <option value="">No preference</option>
                        {PREFERRED_CONTACT_METHODS.map((method) => (
                          <option key={method} value={method}>
                            {CONTACT_METHOD_LABELS[method]}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1.5 sm:col-span-2">
                      <Label htmlFor="lead-notes">
                        Additional notes (optional)
                      </Label>
                      <Textarea
                        id="lead-notes"
                        rows={2}
                        value={form.additionalNotes}
                        onChange={(e) =>
                          setForm((f) => ({
                            ...f,
                            additionalNotes: e.target.value,
                          }))
                        }
                        placeholder="Any access questions or special items..."
                      />
                    </div>
                  </div>

                  {/* Privacy explanation & explicit consent */}
                  <div className="rounded-xl border border-border bg-background p-3.5 text-xs leading-relaxed text-muted-foreground">
                    <p className="font-medium text-brand-navy">
                      Why we ask for your contact details
                    </p>
                    <p className="mt-1">
                      We share your enquiry only with{" "}
                      <strong>{bootstrap.business.name}</strong> so their staff
                      can confirm availability and pricing. Submitting this form
                      does not opt you into promotional marketing.
                    </p>
                    <div className="mt-3 flex items-start gap-2.5">
                      <Checkbox
                        id="lead-consent"
                        checked={form.consentToContact}
                        onCheckedChange={(checked) =>
                          setForm((f) => ({
                            ...f,
                            consentToContact: Boolean(checked),
                          }))
                        }
                      />
                      <Label
                        htmlFor="lead-consent"
                        className="cursor-pointer text-xs font-medium leading-snug text-foreground"
                      >
                        I agree for {bootstrap.business.name} to contact me
                        regarding this storage enquiry.
                      </Label>
                    </div>
                  </div>

                  <Button
                    type="submit"
                    variant="highlight"
                    size="lg"
                    disabled={submittingLead}
                    className="h-10 w-full"
                  >
                    {submittingLead ? (
                      <>
                        <Loader2 className="size-4 animate-spin" />
                        Saving enquiry...
                      </>
                    ) : (
                      "Send enquiry to site team"
                    )}
                  </Button>
                </form>
              )}
            </CardContent>
          </Card>

          {/* Synthetic operator locations summary */}
          <Card className="shadow-2xs">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm text-brand-navy">
                Seeded demo locations
              </CardTitle>
              <CardDescription className="text-xs">
                Fictional sites configured for {bootstrap.business.name}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {bootstrap.locations.map((loc) => (
                <div
                  key={loc.id}
                  className="flex items-start gap-2.5 rounded-lg border border-border bg-background p-3 text-xs"
                >
                  <MapPin
                    className="mt-0.5 size-3.5 shrink-0 text-brand-blue"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="font-semibold text-brand-navy">{loc.name}</p>
                    {loc.addressSummary ? (
                      <p className="mt-0.5 text-muted-foreground">
                        {loc.addressSummary}
                      </p>
                    ) : null}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

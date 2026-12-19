"use client";

import * as React from "react";
import {
  AlertCircle,
  Check,
  Code2,
  Copy,
  ExternalLink,
  Globe,
  Loader2,
  Palette,
  Plus,
  Trash2,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import {
  getAccessibleForegroundForHex,
  getHexContrastRatio,
  normalizeOrigin,
} from "@/domain/widget/schema";
import { compressLogoForUpload } from "@/lib/compress-logo";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";

export interface EditableWidgetData {
  id: string;
  publicWidgetId: string;
  assistantName: string;
  welcomeMessage: string;
  suggestedQuestions: string[];
  primaryColor: string;
  logoUrl: string | null;
  allowedOrigins: string[];
}

export function WidgetSettingsPanel({
  businessId,
  widget,
  canEdit,
  onSaved,
}: {
  businessId?: string;
  widget: EditableWidgetData;
  canEdit: boolean;
  onSaved?: () => Promise<void> | void;
}) {
  const [assistantName, setAssistantName] = React.useState(
    widget.assistantName,
  );
  const [welcomeMessage, setWelcomeMessage] = React.useState(
    widget.welcomeMessage,
  );
  const [primaryColor, setPrimaryColor] = React.useState(widget.primaryColor);
  const [logoUrl, setLogoUrl] = React.useState<string | null>(widget.logoUrl);
  const [questionsText, setQuestionsText] = React.useState(
    widget.suggestedQuestions.join("\n"),
  );
  const [allowedOrigins, setAllowedOrigins] = React.useState<string[]>(
    widget.allowedOrigins,
  );
  const [newOriginInput, setNewOriginInput] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const [uploadingLogo, setUploadingLogo] = React.useState(false);
  const [copiedSnippet, setCopiedSnippet] = React.useState(false);
  const [previewNonce, setPreviewNonce] = React.useState(0);
  const [originError, setOriginError] = React.useState<string | null>(null);

  const validHex = /^#[0-9A-Fa-f]{6}$/.test(primaryColor)
    ? primaryColor
    : "#3878EE";
  const fgHex = getAccessibleForegroundForHex(validHex);
  const contrastRatio = getHexContrastRatio(validHex, fgHex);

  const appOrigin =
    typeof window !== "undefined"
      ? window.location.origin
      : "http://localhost:3000";

  const embedSnippet = `<script src="${appOrigin}/widget.js" data-widget-id="${widget.publicWidgetId}" data-color="${validHex}" defer></script>`;

  const handleAddOrigin = () => {
    setOriginError(null);
    const normalized = normalizeOrigin(newOriginInput);
    if (!normalized) {
      setOriginError(
        "Enter a valid http:// or https:// website origin without wildcards (e.g. https://example-storage.co.uk).",
      );
      return;
    }
    if (allowedOrigins.includes(normalized)) {
      setNewOriginInput("");
      return;
    }
    setAllowedOrigins((prev) => [...prev, normalized]);
    setNewOriginInput("");
  };

  const handleRemoveOrigin = (origin: string) => {
    setAllowedOrigins((prev) => prev.filter((item) => item !== origin));
  };

  const handleLogoUpload = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    if (!file || !businessId || !canEdit) return;
    setUploadingLogo(true);
    try {
      const optimizedFile = await compressLogoForUpload(file);
      const formData = new FormData();
      formData.append("file", optimizedFile);
      const res = await fetch(
        `/api/businesses/${encodeURIComponent(businessId)}/widgets/${encodeURIComponent(widget.id)}/logo`,
        { method: "POST", body: formData },
      );
      const payload = (await res.json()) as {
        logoUrl?: string;
        error?: string;
      };
      if (!res.ok || !payload.logoUrl) {
        throw new Error(payload.error ?? "Unable to upload logo.");
      }
      setLogoUrl(payload.logoUrl);
      setPreviewNonce((n) => n + 1);
      toast.success(
        optimizedFile.size < file.size
          ? `Logo optimised (${Math.max(1, Math.round(optimizedFile.size / 1024))} KB) and uploaded.`
          : "Logo uploaded and validated.",
      );
      await onSaved?.();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Logo upload failed.");
    } finally {
      setUploadingLogo(false);
      event.target.value = "";
    }
  };

  const handleSave = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!businessId || !canEdit || saving) return;
    setSaving(true);

    try {
      const suggestedQuestions = questionsText
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean)
        .slice(0, 6);

      const res = await fetch(
        `/api/businesses/${encodeURIComponent(businessId)}/widgets/${encodeURIComponent(widget.id)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            assistantName,
            welcomeMessage,
            suggestedQuestions,
            primaryColor: validHex,
            logoUrl,
            allowedOrigins,
          }),
        },
      );

      const payload = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(payload.error ?? "Unable to save widget branding.");
      }

      setPreviewNonce((n) => n + 1);
      toast.success("Widget branding and allowed domains saved.");
      await onSaved?.();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Unable to save widget.",
      );
    } finally {
      setSaving(false);
    }
  };

  const copySnippet = async () => {
    await navigator.clipboard.writeText(embedSnippet);
    setCopiedSnippet(true);
    toast.success("Installation snippet copied.");
    setTimeout(() => setCopiedSnippet(false), 2000);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
      {/* Left column: Configuration & Install Snippet */}
      <div className="space-y-6 lg:col-span-7">
        <Card className="shadow-2xs">
          <CardHeader className="border-b border-border pb-4">
            <CardTitle className="flex items-center gap-2 text-brand-navy">
              <Palette className="size-4 text-brand-blue" aria-hidden="true" />
              White-label widget configuration
            </CardTitle>
            <CardDescription>
              Customise appearance and allowed website domains. Security,
              privacy explanation, and contact consent copy remain fixed.
            </CardDescription>
          </CardHeader>

          <CardContent className="pt-5">
            {!canEdit ? (
              <Alert className="mb-4 border-brand-blue/25 bg-brand-blue-tint/50">
                <AlertDescription className="text-xs text-muted-foreground">
                  Read-only preview. Sign in as an agency member or business
                  administrator to save widget branding changes.
                </AlertDescription>
              </Alert>
            ) : null}

            <form onSubmit={handleSave} className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="widget-assistant-name">Assistant name</Label>
                  <Input
                    id="widget-assistant-name"
                    disabled={!canEdit}
                    value={assistantName}
                    onChange={(e) => setAssistantName(e.target.value)}
                    placeholder="e.g. Harbourside Enquiry Assistant"
                  />
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="widget-welcome">Welcome message</Label>
                  <Textarea
                    id="widget-welcome"
                    rows={3}
                    disabled={!canEdit}
                    value={welcomeMessage}
                    onChange={(e) => setWelcomeMessage(e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="widget-color">Primary colour (hex)</Label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      aria-label="Pick widget primary colour"
                      disabled={!canEdit}
                      value={validHex}
                      onChange={(e) =>
                        setPrimaryColor(e.target.value.toUpperCase())
                      }
                      className="h-9 w-11 cursor-pointer rounded-md border border-input bg-card p-0.5 disabled:opacity-50"
                    />
                    <Input
                      id="widget-color"
                      disabled={!canEdit}
                      value={primaryColor}
                      onChange={(e) => setPrimaryColor(e.target.value)}
                      className="font-mono text-xs"
                    />
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    Auto header contrast: {contrastRatio}:1 ({fgHex} text){" "}
                    {contrastRatio >= 4.5 ? "· WCAG AA Pass" : "· Check contrast"}
                  </p>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="widget-logo-file">
                    Brand logo (PNG, JPEG, WebP · up to 5 MB, auto-optimised)
                  </Label>
                  <div className="flex items-center gap-2">
                    <label
                      htmlFor="widget-logo-file"
                      className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-input bg-card px-3 text-xs font-medium text-brand-navy hover:bg-muted"
                    >
                      {uploadingLogo ? (
                        <Loader2 className="size-3.5 animate-spin" />
                      ) : (
                        <Upload className="size-3.5" />
                      )}
                      {uploadingLogo ? "Optimising..." : "Upload logo"}
                    </label>
                    <input
                      id="widget-logo-file"
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      disabled={!canEdit || uploadingLogo}
                      onChange={(e) => void handleLogoUpload(e)}
                      className="sr-only"
                    />
                    {logoUrl && canEdit ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="xs"
                        onClick={() => setLogoUrl(null)}
                      >
                        Remove
                      </Button>
                    ) : null}
                  </div>
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="widget-questions">
                    Suggested questions (one per line, max 6)
                  </Label>
                  <Textarea
                    id="widget-questions"
                    rows={4}
                    disabled={!canEdit}
                    value={questionsText}
                    onChange={(e) => setQuestionsText(e.target.value)}
                  />
                </div>
              </div>

              <Separator />

              {/* Allowed website origins */}
              <div className="space-y-3">
                <div>
                  <Label className="flex items-center gap-1.5 text-sm">
                    <Globe
                      className="size-3.5 text-brand-blue"
                      aria-hidden="true"
                    />
                    Website domains allowed to use this widget
                  </Label>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Enforced server-side on API calls and via browser{" "}
                    <code>frame-ancestors</code> CSP headers.
                  </p>
                </div>

                {originError ? (
                  <Alert variant="destructive">
                    <AlertCircle className="size-4" />
                    <AlertDescription className="text-xs">
                      {originError}
                    </AlertDescription>
                  </Alert>
                ) : null}

                <div className="flex flex-wrap gap-2">
                  {allowedOrigins.length === 0 ? (
                    <span className="text-xs text-muted-foreground">
                      Same-origin preview only (add customer website domains
                      below).
                    </span>
                  ) : (
                    allowedOrigins.map((origin) => (
                      <Badge
                        key={origin}
                        variant="secondary"
                        className="gap-1.5 bg-brand-blue-tint py-1 pl-2.5 pr-1.5 font-mono text-xs text-brand-navy"
                      >
                        {origin}
                        {canEdit ? (
                          <button
                            type="button"
                            aria-label={`Remove ${origin}`}
                            onClick={() => handleRemoveOrigin(origin)}
                            className="cursor-pointer rounded p-0.5 hover:bg-black/10"
                          >
                            <Trash2 className="size-3" />
                          </button>
                        ) : null}
                      </Badge>
                    ))
                  )}
                </div>

                {canEdit ? (
                  <div className="flex gap-2">
                    <Input
                      value={newOriginInput}
                      onChange={(e) => setNewOriginInput(e.target.value)}
                      placeholder="https://www.client-storage.co.uk"
                      className="flex-1 font-mono text-xs"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleAddOrigin}
                    >
                      <Plus className="size-3.5" />
                      Add domain
                    </Button>
                  </div>
                ) : null}
              </div>

              {canEdit ? (
                <Button
                  type="submit"
                  variant="highlight"
                  disabled={saving}
                  className="h-10"
                >
                  {saving ? (
                    <>
                      <Loader2 className="size-4 animate-spin" />
                      Saving changes...
                    </>
                  ) : (
                    "Save branding & domains"
                  )}
                </Button>
              ) : null}
            </form>
          </CardContent>
        </Card>

        {/* Installation snippet card */}
        <Card className="shadow-2xs">
          <CardHeader className="border-b border-border pb-4">
            <CardTitle className="flex items-center gap-2 text-brand-navy">
              <Code2 className="size-4 text-brand-blue" aria-hidden="true" />
              Website installation snippet
            </CardTitle>
            <CardDescription>
              Paste this single script tag before <code>&lt;/body&gt;</code> on
              any authorised storage website.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 pt-4">
            <pre className="overflow-x-auto rounded-xl border border-border bg-brand-navy p-4 font-mono text-xs leading-relaxed text-slate-100">
              {embedSnippet}
            </pre>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Button
                type="button"
                variant="default"
                size="sm"
                onClick={() => void copySnippet()}
              >
                {copiedSnippet ? (
                  <Check className="size-3.5" />
                ) : (
                  <Copy className="size-3.5" />
                )}
                {copiedSnippet ? "Copied" : "Copy embed snippet"}
              </Button>
              <a
                href="/widget-test-host.html"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-brand-blue hover:underline"
              >
                Open external test host page
                <ExternalLink className="size-3.5" />
              </a>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Right column: Live Interactive Iframe Preview */}
      <div className="lg:col-span-5">
        <Card className="overflow-hidden border-border shadow-md">
          <CardHeader className="border-b border-border bg-background pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm text-brand-navy">
                Live iframe widget preview
              </CardTitle>
              <Badge variant="outline" className="font-mono text-[11px]">
                {widget.publicWidgetId}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <iframe
              key={`${widget.publicWidgetId}-${previewNonce}`}
              title="Live storage assistant widget preview"
              src={`/embed/${encodeURIComponent(widget.publicWidgetId)}`}
              className="h-[600px] w-full border-0 bg-card"
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

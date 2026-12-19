"use client";

import * as React from "react";
import { AlertCircle } from "lucide-react";
import {
  WidgetSettingsPanel,
  type EditableWidgetData,
} from "@/components/widget/widget-settings-panel";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";

export function DemoWidgetPanel() {
  const [widget, setWidget] = React.useState<EditableWidgetData | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    let active = true;
    fetch("/api/demo/widget", { cache: "no-store" })
      .then(async (res) => {
        const data = (await res.json()) as {
          widget?: EditableWidgetData;
          error?: string;
        };
        if (!res.ok || !data.widget) {
          throw new Error(data.error ?? "Unable to load demo widget.");
        }
        return data.widget;
      })
      .then((w) => {
        if (active) setWidget(w);
      })
      .catch((err: unknown) => {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Unable to load demo widget.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return <Skeleton className="h-[580px] w-full rounded-xl" />;
  }

  if (error || !widget) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="size-4" />
        <AlertDescription>{error ?? "Demo widget unavailable."}</AlertDescription>
      </Alert>
    );
  }

  return <WidgetSettingsPanel widget={widget} canEdit={false} />;
}

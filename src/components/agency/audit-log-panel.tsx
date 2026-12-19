"use client";

import * as React from "react";
import { AlertCircle, RefreshCw, ShieldCheck } from "lucide-react";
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
import { EmptyState } from "@/components/ui/empty-state";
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

interface AuditLogRow {
  id: string;
  action: string;
  target_type: string;
  target_id: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
}

function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function AuditLogPanel({ agencyId }: { agencyId?: string }) {
  const [logs, setLogs] = React.useState<AuditLogRow[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const fetchLogs = React.useCallback(async () => {
    const query = agencyId ? `?agencyId=${encodeURIComponent(agencyId)}` : "";
    const res = await fetch(`/api/agency/audit-logs${query}`, {
      cache: "no-store",
    });
    const payload = (await res.json()) as {
      logs?: AuditLogRow[];
      error?: string;
    };
    if (!res.ok) {
      throw new Error(payload.error ?? "Unable to load audit logs.");
    }
    return payload.logs ?? [];
  }, [agencyId]);

  React.useEffect(() => {
    let active = true;
    fetchLogs()
      .then((rows) => {
        if (active) {
          setLogs(rows);
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Unable to load audit logs.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchLogs]);

  const reload = async () => {
    setLoading(true);
    try {
      const rows = await fetchLogs();
      setLogs(rows);
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to refresh audit logs.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="shadow-2xs">
      <CardHeader className="border-b border-border pb-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2 text-brand-navy">
              <ShieldCheck
                className="size-4 text-brand-blue"
                aria-hidden="true"
              />
              Security &amp; administrative audit log
            </CardTitle>
            <CardDescription>
              Records role invitations, business changes, widget configuration
              updates, data exports, and purges without logging personal visitor
              details.
            </CardDescription>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void reload()}
            disabled={loading}
          >
            <RefreshCw className={cn("size-3.5", loading && "animate-spin")} />
            Refresh
          </Button>
        </div>
      </CardHeader>

      <CardContent className="pt-4">
        {error ? (
          <Alert variant="destructive">
            <AlertCircle className="size-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : loading ? (
          <div className="space-y-2.5">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : logs.length === 0 ? (
          <EmptyState
            icon={<ShieldCheck className="size-5" />}
            title="No audit entries recorded yet"
            description="Administrative mutations, invitations, widget changes, and data exports will appear here."
          />
        ) : (
          <div className="overflow-hidden rounded-lg border border-border">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/60">
                  <TableHead>Timestamp</TableHead>
                  <TableHead>Action</TableHead>
                  <TableHead>Target</TableHead>
                  <TableHead>Details</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {logs.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell className="text-xs text-muted-foreground tabular-nums">
                      {formatDate(row.created_at)}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="secondary"
                        className="font-mono text-[11px]"
                      >
                        {row.action}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs text-foreground">
                      {row.target_type}
                      {row.target_id ? (
                        <span className="ml-1 font-mono text-muted-foreground">
                          ({row.target_id.slice(0, 8)})
                        </span>
                      ) : null}
                    </TableCell>
                    <TableCell className="font-mono text-[11px] text-muted-foreground">
                      {Object.keys(row.metadata ?? {}).length > 0
                        ? JSON.stringify(row.metadata)
                        : "—"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

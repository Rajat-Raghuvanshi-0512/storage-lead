"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, LayoutDashboard, LogOut, Menu } from "lucide-react";
import { StorageLeadLogo } from "@/components/brand/logo";
import { Button, buttonVariants } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { href: "/#how-it-works", label: "How it works" },
  { href: "/#for-agencies", label: "For agencies" },
  { href: "/#access-model", label: "Roles & isolation" },
  { href: "/#guardrails", label: "AI safety" },
];

interface SessionSummary {
  email: string;
  fullName: string | null;
  defaultRoute: string;
  hasAgency: boolean;
}

export function SiteHeader() {
  const router = useRouter();
  const [session, setSession] = React.useState<SessionSummary | null>(null);

  React.useEffect(() => {
    let active = true;
    fetch("/api/auth/me", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          payload: {
            user?: {
              email?: string;
              fullName?: string | null;
              agencyMemberships?: unknown[];
            } | null;
            defaultRoute?: string;
          } | null,
        ) => {
          if (!active || !payload?.user?.email) return;
          setSession({
            email: payload.user.email,
            fullName: payload.user.fullName ?? null,
            defaultRoute: payload.defaultRoute ?? "/agency",
            hasAgency: (payload.user.agencyMemberships?.length ?? 0) > 0,
          });
        },
      )
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  const handleSignOut = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setSession(null);
    router.refresh();
  };

  return (
    <header className="sticky top-0 z-40 border-b border-border/80 bg-card/90 text-foreground backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <StorageLeadLogo variant="dark" showTag />
        </Link>

        <nav aria-label="Primary" className="hidden items-center gap-1 md:flex">
          {NAV_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-lg px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          {session ? (
            <>
              <Link
                href={session.defaultRoute}
                className={cn(
                  buttonVariants({ variant: "default", size: "default" }),
                  "hidden h-9 px-3.5 sm:inline-flex",
                )}
              >
                <LayoutDashboard className="size-3.5" aria-hidden="true" />
                {session.hasAgency ? "Agency workspace" : "Operator portal"}
              </Link>
              <Button
                variant="outline"
                size="icon"
                aria-label="Sign out"
                title={`Signed in as ${session.email} — Sign out`}
                onClick={() => void handleSignOut()}
                className="hidden h-9 w-9 sm:inline-flex"
              >
                <LogOut className="size-4" aria-hidden="true" />
              </Button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="hidden rounded-lg px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground sm:inline-flex"
              >
                Sign in
              </Link>
              <Link
                href="/demo/dashboard"
                className="hidden rounded-lg px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground lg:inline-flex"
              >
                Demo dashboard
              </Link>
              <Link
                href="/demo"
                className={cn(
                  buttonVariants({ variant: "default", size: "default" }),
                  "h-9 px-4",
                )}
              >
                Open demo
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            </>
          )}

          {/* Responsive mobile sheet menu */}
          <div className="md:hidden">
            <Sheet>
              <SheetTrigger
                render={
                  <Button
                    variant="outline"
                    size="icon"
                    aria-label="Open navigation menu"
                  />
                }
              >
                <Menu className="size-5" aria-hidden="true" />
              </SheetTrigger>
              <SheetContent
                side="right"
                className="w-72 bg-card text-foreground"
              >
                <SheetHeader className="border-b border-border pb-4">
                  <SheetTitle className="text-left">
                    <StorageLeadLogo variant="dark" showTag />
                  </SheetTitle>
                </SheetHeader>
                <div className="flex flex-col gap-1 px-4">
                  {NAV_LINKS.map((item) => (
                    <SheetClose
                      key={item.href}
                      render={
                        <Link
                          href={item.href}
                          className="rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                        />
                      }
                    >
                      {item.label}
                    </SheetClose>
                  ))}
                  <Separator className="my-3" />
                  {session ? (
                    <>
                      <p className="px-3 py-1 text-xs text-muted-foreground">
                        Signed in as <strong>{session.email}</strong>
                      </p>
                      <SheetClose
                        render={
                          <Link
                            href={session.defaultRoute}
                            className={cn(
                              buttonVariants({ variant: "default" }),
                              "mt-1 h-10 w-full justify-center",
                            )}
                          />
                        }
                      >
                        {session.hasAgency
                          ? "Open agency workspace"
                          : "Open operator portal"}
                      </SheetClose>
                      <Button
                        variant="outline"
                        className="mt-2 h-10 w-full justify-center"
                        onClick={() => void handleSignOut()}
                      >
                        <LogOut className="size-4" aria-hidden="true" />
                        Sign out
                      </Button>
                    </>
                  ) : (
                    <>
                      <SheetClose
                        render={
                          <Link
                            href="/login"
                            className="rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                          />
                        }
                      >
                        Sign in
                      </SheetClose>
                      <SheetClose
                        render={
                          <Link
                            href="/demo/dashboard"
                            className="rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                          />
                        }
                      >
                        Demo dashboard
                      </SheetClose>
                      <SheetClose
                        render={
                          <Link
                            href="/demo"
                            className={cn(
                              buttonVariants({ variant: "highlight" }),
                              "mt-2 h-10 w-full justify-center",
                            )}
                          />
                        }
                      >
                        Open interactive demo
                      </SheetClose>
                    </>
                  )}
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>
    </header>
  );
}

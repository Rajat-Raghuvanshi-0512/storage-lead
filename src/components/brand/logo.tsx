import * as React from "react";
import { cn } from "@/lib/utils";

interface StorageLeadLogoProps {
  variant?: "dark" | "light";
  showTag?: boolean;
  className?: string;
}

/**
 * Geometric StorageLead brand mark: stacked storage unit silhouette combined
 * with a conversation mark, using #182C46 / #3878EE and warm #F18B55 highlight.
 */
export function StorageLeadMark({
  className,
  variant = "dark",
}: {
  className?: string;
  variant?: "dark" | "light";
}) {
  const fillBg = variant === "light" ? "#3878EE" : "#182C46";
  const accent = "#F18B55";

  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={cn("h-7 w-7 shrink-0", className)}
    >
      <rect x="2" y="2" width="24" height="21" rx="6" fill={fillBg} />
      <path d="M9 23L6.5 26.5L13.5 23H9Z" fill={fillBg} />
      <rect x="7" y="7" width="14" height="2.2" rx="1.1" fill="#FFFFFF" />
      <rect
        x="7"
        y="11.2"
        width="14"
        height="2.2"
        rx="1.1"
        fill="#FFFFFF"
        fillOpacity="0.88"
      />
      <rect
        x="7"
        y="15.4"
        width="9"
        height="2.2"
        rx="1.1"
        fill="#FFFFFF"
        fillOpacity="0.72"
      />
      <circle cx="19.5" cy="16.5" r="2.2" fill={accent} />
    </svg>
  );
}

export function StorageLeadLogo({
  variant = "dark",
  showTag = false,
  className,
}: StorageLeadLogoProps) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <StorageLeadMark variant={variant} />
      <span className="flex items-baseline gap-1.5">
        <span
          className={cn(
            "text-base font-semibold tracking-tight",
            variant === "light" ? "text-white" : "text-brand-navy",
          )}
        >
          StorageLead
        </span>
        {showTag ? (
          <span
            className={cn(
              "rounded-md px-1.5 py-0.5 text-[11px] font-semibold tracking-wide uppercase",
              variant === "light"
                ? "bg-white/12 text-slate-100"
                : "bg-brand-blue-tint text-brand-blue",
            )}
          >
            AI
          </span>
        ) : null}
      </span>
    </span>
  );
}

import { type LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils/cn";

/** Joined stat strip: cells share hairline dividers inside one bordered frame. */
export const statGridClassName =
  "grid grid-cols-2 gap-px overflow-hidden rounded-md border bg-border xl:grid-cols-4";

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon?: LucideIcon;
  trend?: "up" | "down" | "neutral";
  className?: string;
}

export function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  className,
}: StatCardProps) {
  return (
    <div
      className={cn(
        "flex min-w-0 flex-col gap-2 bg-card px-4 py-4 sm:px-5",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="truncate text-[13px] text-muted-foreground">{title}</p>
        {Icon ? (
          <Icon className="size-3.5 shrink-0 text-quiet" aria-hidden />
        ) : null}
      </div>
      <div className="num break-words text-heading-sm text-foreground">
        {value}
      </div>
      {subtitle ? (
        <p className="line-clamp-2 text-xs text-muted-foreground">{subtitle}</p>
      ) : null}
    </div>
  );
}

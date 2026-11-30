import { type ReactNode } from "react";

import { cn } from "@/lib/utils/cn";

interface DashboardPageHeaderProps {
  title: string;
  description?: string;
  actions?: ReactNode;
  /**
   * Single-action pages: keep the primary control on the same row as the title
   * on mobile. Multi-control headers (e.g. Overview) leave this off.
   */
  inlineActions?: boolean;
  className?: string;
}

export function DashboardPageHeader({
  title,
  description,
  actions,
  inlineActions = false,
  className,
}: DashboardPageHeaderProps) {
  return (
    <header
      className={cn(
        inlineActions
          ? "flex flex-row items-center justify-between gap-3"
          : "flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between",
        className,
      )}
    >
      <div className="min-w-0 flex-1">
        <h1
          className={cn(
            "break-words text-heading-md text-foreground sm:text-heading-lg",
            inlineActions && "pr-2",
          )}
        >
          {title}
        </h1>
        {description ? (
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            {description}
          </p>
        ) : null}
      </div>
      {actions ? (
        <div
          className={cn(
            "min-w-0 shrink-0",
            !inlineActions && "sm:max-w-[70%]",
          )}
        >
          {actions}
        </div>
      ) : null}
    </header>
  );
}

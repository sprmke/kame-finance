"use client";

import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { ChevronRight, type LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils/cn";

type ChoiceButtonProps = Omit<ComponentPropsWithoutRef<"button">, "children"> & {
  icon: LucideIcon;
  label: ReactNode;
  meta?: ReactNode;
  emphasis?: boolean;
};

/** Full-width option row for dialogs that ask the user to pick one action. */
export function ChoiceButton({
  icon: Icon,
  label,
  meta,
  emphasis = false,
  className,
  type = "button",
  ...props
}: ChoiceButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        "group flex min-h-12 w-full items-center gap-3 rounded-md border bg-card px-3.5 py-3 text-left transition-[border-color,background-color,box-shadow] duration-240 ease-stripe touch-manipulation",
        "hover:border-primary hover:shadow-xs focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[hsl(var(--focus-ring))]",
        "disabled:pointer-events-none disabled:opacity-50 dark:hover:border-brand-300",
        emphasis ? "border-border-strong" : "border-border",
        className,
      )}
      {...props}
    >
      <span
        className={cn(
          "flex size-8 shrink-0 items-center justify-center rounded-sm",
          emphasis
            ? "bg-primary text-primary-foreground"
            : "bg-muted text-muted-foreground group-hover:text-foreground",
        )}
        aria-hidden
      >
        <Icon className="size-4" />
      </span>
      <span className="min-w-0 flex-1 text-sm font-medium text-foreground">
        {label}
      </span>
      {meta != null ? (
        <span className="num text-sm text-muted-foreground">{meta}</span>
      ) : null}
      <ChevronRight
        className="size-4 shrink-0 text-quiet transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-foreground"
        aria-hidden
      />
    </button>
  );
}

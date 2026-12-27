import { cn } from "@/lib/utils/cn";

export const segmentedToggleRootClass = cn(
  "inline-flex max-w-full items-center gap-0.5 overflow-x-auto rounded-sm border bg-muted p-0.5 scrollbar-hide",
);

export const segmentedToggleButtonClass = (isActive: boolean) =>
  cn(
    "inline-flex h-8 shrink-0 items-center justify-center rounded-xs px-2.5 max-lg:min-h-11 max-lg:min-w-11 text-[13px] font-medium transition-[color,background-color,box-shadow] duration-240 ease-stripe focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[hsl(var(--focus-ring))] sm:px-3",
    isActive
      ? "bg-card text-foreground shadow-xs dark:bg-navy-800"
      : "text-muted-foreground hover:text-foreground",
  );

export const segmentedToggleIconClass = "size-3.5 shrink-0 sm:mr-1.5";

export const segmentedToggleLabelClass = "hidden sm:inline";

import { type HTMLAttributes } from "react";

import { cn } from "@/lib/utils/cn";

function Skeleton({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("animate-pulse rounded-sm bg-neutral-50 dark:bg-navy-900", className)}
      {...props}
    />
  );
}

export { Skeleton };

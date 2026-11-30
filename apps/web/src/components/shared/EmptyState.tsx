import { type ReactNode } from "react";
import { InboxIcon } from "lucide-react";

import { cn } from "@/lib/utils/cn";

interface EmptyStateProps {
  icon?: ReactNode;
  title?: string;
  message: string;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({
  icon,
  title,
  message,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-md border border-dashed border-border-strong bg-muted/50 px-6 py-14 text-center",
        className,
      )}
    >
      <div className="mb-4 flex size-10 items-center justify-center rounded-sm bg-accent text-accent-foreground [&_svg]:size-5">
        {icon ?? <InboxIcon aria-hidden />}
      </div>
      {title && <h3 className="mb-1.5 text-title text-foreground">{title}</h3>}
      <p className="mb-5 max-w-sm text-sm text-muted-foreground">{message}</p>
      {action}
    </div>
  );
}

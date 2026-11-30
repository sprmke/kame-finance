import type { ReactNode } from "react";

import { cn } from "@/lib/utils/cn";

type DashboardSectionProps = {
  title: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
};

export function DashboardSection({
  title,
  action,
  children,
  className,
}: DashboardSectionProps) {
  return (
    <section className={cn("space-y-4", className)}>
      <div className="flex min-h-9 items-center justify-between gap-4 border-b pb-3">
        <h2 className="text-title text-foreground">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

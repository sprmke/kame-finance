import { type ReactNode } from "react";
import { type LucideIcon } from "lucide-react";

import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils/cn";

type SettingsSectionProps = {
  title: string;
  children: ReactNode;
  className?: string;
};

export function SettingsSection({
  title,
  children,
  className,
}: SettingsSectionProps) {
  return (
    <section
      className={cn(
        "grid gap-4 border-t pt-8 lg:grid-cols-[11rem_minmax(0,1fr)] lg:gap-10",
        className,
      )}
    >
      <h2 className="text-title text-foreground lg:pt-4">{title}</h2>
      <div className="min-w-0 space-y-4">{children}</div>
    </section>
  );
}

type SettingsCardProps = {
  title: string;
  icon?: LucideIcon;
  status?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  className?: string;
  bodyClassName?: string;
};

export function SettingsCard({
  title,
  icon: Icon,
  status,
  children,
  footer,
  className,
  bodyClassName,
}: SettingsCardProps) {
  return (
    <Card className={cn("overflow-hidden", className)}>
      <div className="flex min-h-14 items-center gap-3 border-b px-4 py-3 sm:px-5">
        {Icon ? (
          <span className="flex size-8 shrink-0 items-center justify-center rounded-sm bg-accent text-accent-foreground">
            <Icon className="size-4" aria-hidden />
          </span>
        ) : null}
        <h3 className="min-w-0 flex-1 truncate text-sm font-medium text-foreground">
          {title}
        </h3>
        {status}
      </div>
      {children ? (
        <div className={cn("p-4 sm:p-5", bodyClassName)}>{children}</div>
      ) : null}
      {footer ? (
        <div className="flex flex-wrap items-center justify-end gap-2 border-t bg-muted/50 px-4 py-3 sm:px-5">
          {footer}
        </div>
      ) : null}
    </Card>
  );
}

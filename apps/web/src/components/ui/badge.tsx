import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils/cn";

const badgeVariants = cva(
  "inline-flex items-center gap-1 whitespace-nowrap rounded-sm border border-transparent font-medium leading-none transition-colors [&_svg]:size-3 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-tone-brand-bg text-tone-brand-fg",
        brand: "bg-tone-brand-bg text-tone-brand-fg",
        secondary: "bg-tone-neutral-bg text-tone-neutral-fg",
        neutral: "bg-tone-neutral-bg text-tone-neutral-fg",
        muted: "bg-tone-neutral-bg text-tone-neutral-fg",
        destructive: "bg-tone-danger-bg text-tone-danger-fg",
        danger: "bg-tone-danger-bg text-tone-danger-fg",
        success: "bg-tone-success-bg text-tone-success-fg",
        warning: "bg-tone-warning-bg text-tone-warning-fg",
        info: "bg-tone-info-bg text-tone-info-fg",
        orange: "bg-tone-orange-bg text-tone-orange-fg",
        magenta: "bg-tone-magenta-bg text-tone-magenta-fg",
        outline: "border-border-strong bg-card text-soft",
        "outline-primary": "border-brand-200 bg-accent text-accent-foreground dark:border-brand-800",
        "outline-success": "border-success/30 bg-tone-success-bg text-tone-success-fg",
        "outline-warning": "border-warning/30 bg-tone-warning-bg text-tone-warning-fg",
        "outline-destructive":
          "border-destructive/30 bg-tone-danger-bg text-tone-danger-fg",
        premium: "bg-ribbon text-white",
        new: "bg-primary text-primary-foreground",
      },
      size: {
        default: "h-5 px-1.5 text-xs",
        sm: "h-4 px-1 text-[10px]",
        lg: "h-6 px-2 text-[13px]",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface BadgeProps
  extends
    React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {
  icon?: React.ReactNode;
}

function Badge({
  className,
  variant,
  size,
  icon,
  children,
  ...props
}: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant, size }), className)} {...props}>
      {icon && <span className="shrink-0">{icon}</span>}
      {children}
    </div>
  );
}

export { Badge, badgeVariants };

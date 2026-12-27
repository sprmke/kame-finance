import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { Loader2 } from "lucide-react";

import { cn } from "@/lib/utils/cn";

const buttonVariants = cva(
  "relative inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-sm text-sm font-medium transition-[color,background-color,border-color,box-shadow] duration-240 ease-stripe-button focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[hsl(var(--focus-ring))] disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground shadow-[0_1px_1px_rgb(0_0_0/0.06)] hover:bg-primary-hover",
        destructive:
          "bg-destructive text-destructive-foreground hover:bg-destructive/90",
        outline:
          "border border-border-strong bg-card text-foreground hover:border-brand-200 hover:text-primary dark:hover:border-brand-400 dark:hover:text-accent-foreground",
        secondary:
          "border border-brand-200 bg-card/70 text-primary hover:border-brand-300 hover:bg-accent dark:border-navy-700 dark:bg-transparent dark:text-accent-foreground dark:hover:bg-accent",
        quiet:
          "bg-secondary text-secondary-foreground hover:bg-brand-75 dark:hover:bg-brand-800",
        ghost:
          "text-soft hover:bg-muted hover:text-foreground dark:hover:bg-navy-950",
        link: "h-auto px-0 text-primary underline-offset-4 hover:underline dark:text-accent-foreground",
        success:
          "bg-success text-success-foreground hover:bg-success/90",
        warning:
          "bg-warning text-warning-foreground hover:bg-warning/90",
        "outline-primary":
          "border border-primary text-primary hover:bg-accent dark:border-brand-400 dark:text-accent-foreground",
        "outline-destructive":
          "border border-destructive/40 text-destructive hover:border-destructive hover:bg-tone-danger-bg",
        soft: "bg-secondary text-secondary-foreground hover:bg-brand-75 dark:hover:bg-brand-800",
        "soft-destructive":
          "bg-tone-danger-bg text-tone-danger-fg hover:bg-destructive/15",
      },
      size: {
        default: "h-9 px-4 max-lg:!h-11",
        sm: "h-8 px-3 text-[13px] max-lg:!h-11 [&_svg]:size-3.5",
        lg: "h-10 px-5 max-lg:!h-11",
        xl: "h-12 px-6 text-base",
        icon: "size-9 max-lg:!size-11",
        "icon-sm": "size-8 max-lg:!size-11 [&_svg]:size-3.5",
        "icon-lg": "size-10 max-lg:!size-11",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends
    React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  loading?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant,
      size,
      asChild = false,
      loading,
      children,
      disabled,
      ...props
    },
    ref,
  ) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        disabled={disabled || loading}
        aria-busy={loading || undefined}
        {...props}
      >
        {loading ? (
          <>
            <Loader2 className="animate-spin" aria-hidden />
            <span>Loading…</span>
          </>
        ) : (
          children
        )}
      </Comp>
    );
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };

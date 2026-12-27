import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { Search } from "lucide-react";

import { cn } from "@/lib/utils/cn";

const inputVariants = cva(
  "flex w-full rounded-sm border bg-card text-foreground shadow-[0_1px_1px_rgb(6_27_49/0.03)] transition-[border-color,box-shadow] duration-240 ease-stripe file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-quiet focus-visible:outline-none disabled:cursor-not-allowed disabled:bg-muted disabled:opacity-60 dark:bg-navy-950/60",
  {
    variants: {
      variant: {
        default:
          "border-input hover:border-neutral-200 focus-visible:border-primary focus-visible:ring-[3px] focus-visible:ring-[hsl(var(--focus-ring))] dark:hover:border-navy-600 dark:focus-visible:border-brand-300",
        filled:
          "border-transparent bg-muted hover:bg-muted/70 focus-visible:border-primary focus-visible:bg-card focus-visible:ring-[3px] focus-visible:ring-[hsl(var(--focus-ring))]",
        ghost:
          "border-transparent bg-transparent shadow-none hover:bg-muted focus-visible:bg-muted",
        error:
          "border-destructive/60 focus-visible:border-destructive focus-visible:ring-[3px] focus-visible:ring-destructive/25",
      },
      inputSize: {
        default: "h-9 px-3 text-sm max-lg:!h-11",
        sm: "h-8 px-2.5 text-[13px] max-lg:!h-11",
        lg: "h-10 px-3.5 text-sm max-lg:!h-11",
      },
    },
    defaultVariants: {
      variant: "default",
      inputSize: "default",
    },
  },
);

export interface InputProps
  extends
    Omit<React.ComponentProps<"input">, "size">,
    VariantProps<typeof inputVariants> {
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  error?: boolean;
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  (
    {
      className,
      type,
      variant,
      inputSize,
      leftIcon,
      rightIcon,
      error,
      ...props
    },
    ref,
  ) => {
    const computedVariant = error ? "error" : variant;

    if (leftIcon || rightIcon) {
      return (
        <div className="relative">
          {leftIcon && (
            <div className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-quiet [&_svg]:size-4">
              {leftIcon}
            </div>
          )}
          <input
            type={type}
            className={cn(
              inputVariants({ variant: computedVariant, inputSize }),
              leftIcon && "pl-9",
              rightIcon && "pr-9",
              className,
            )}
            ref={ref}
            {...props}
          />
          {rightIcon && (
            <div className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-quiet [&_svg]:size-4">
              {rightIcon}
            </div>
          )}
        </div>
      );
    }

    return (
      <input
        type={type}
        className={cn(
          inputVariants({ variant: computedVariant, inputSize }),
          className,
        )}
        ref={ref}
        {...props}
      />
    );
  },
);
Input.displayName = "Input";

const SearchInput = React.forwardRef<
  HTMLInputElement,
  Omit<InputProps, "leftIcon">
>(({ className, ...props }, ref) => (
  <Input
    ref={ref}
    type="search"
    leftIcon={<Search />}
    className={className}
    {...props}
  />
));
SearchInput.displayName = "SearchInput";

export { Input, SearchInput, inputVariants };

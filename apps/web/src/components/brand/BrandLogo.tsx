import Link from "next/link";
import type { Route } from "next";

import { BrandMark } from "@/components/brand/BrandMark";
import { cn } from "@/lib/utils/cn";

interface BrandLogoProps {
  href?: Route;
  className?: string;
  showTagline?: boolean;
  size?: "sm" | "md" | "lg";
}

const TITLE_SIZE = {
  sm: "text-[15px]",
  md: "text-[17px]",
  lg: "text-xl",
} as const;

export function BrandLogo({
  href,
  className,
  showTagline = false,
  size = "md",
}: BrandLogoProps) {
  const content = (
    <div className={cn("flex items-center gap-2", className)}>
      <BrandMark size={size} />
      <div className="min-w-0 leading-none">
        <span
          className={cn(
            "font-medium tracking-[-0.03em] text-foreground",
            TITLE_SIZE[size],
          )}
        >
          kame<span className="font-normal text-muted-foreground">finance</span>
        </span>
        {showTagline && (
          <p className="mt-1 text-2xs text-muted-foreground">Automation</p>
        )}
      </div>
    </div>
  );

  if (href) {
    return (
      <Link
        href={href}
        className="inline-flex rounded-sm outline-none focus-visible:ring-[3px] focus-visible:ring-[hsl(var(--focus-ring))]"
      >
        {content}
      </Link>
    );
  }

  return content;
}

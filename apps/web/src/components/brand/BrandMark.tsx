import { cn } from "@/lib/utils/cn";

interface BrandMarkProps {
  className?: string;
  size?: "sm" | "md" | "lg";
}

const SIZE_CLASSES = {
  sm: "size-7",
  md: "size-8",
  lg: "size-10",
} as const;

/** All surfaces use the same approved vector, including its accent gradient. */
export function BrandMark({ className, size = "md" }: BrandMarkProps) {
  return (
    // Decorative beside BrandLogo's visible wordmark; no duplicate announcement.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/brand/kameFinanceIcon.svg"
      width={32}
      height={32}
      alt=""
      aria-hidden="true"
      className={cn("shrink-0", SIZE_CLASSES[size], className)}
    />
  );
}

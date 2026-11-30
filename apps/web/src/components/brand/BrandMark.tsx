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

/**
 * Kame Finance mark — blurple tile with three ascending ribbon stripes.
 */
export function BrandMark({ className, size = "md" }: BrandMarkProps) {
  return (
    <svg
      viewBox="0 0 32 32"
      className={cn("shrink-0", SIZE_CLASSES[size], className)}
      aria-hidden
    >
      <defs>
        <linearGradient id="kame-mark-ribbon" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#ffcf5e" />
          <stop offset="0.45" stopColor="#ff6118" />
          <stop offset="1" stopColor="#f44bcc" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="6" fill="#533afd" />
      <path d="M7 24 L13 8 H17 L11 24 Z" fill="#ffffff" />
      <path d="M13.5 24 L19.5 8 H23.5 L17.5 24 Z" fill="#ffffff" fillOpacity="0.55" />
      <path d="M20 24 L23 16 H27 L24 24 Z" fill="url(#kame-mark-ribbon)" />
    </svg>
  );
}

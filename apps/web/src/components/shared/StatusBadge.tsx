import { Badge } from "@/components/ui/badge";

type StatusVariant =
  | "success"
  | "warning"
  | "destructive"
  | "muted"
  | "default";

const BADGE_VARIANT = {
  success: "success",
  warning: "warning",
  destructive: "danger",
  muted: "neutral",
  default: "brand",
} as const satisfies Record<StatusVariant, string>;

interface StatusBadgeProps {
  label: string;
  variant?: StatusVariant;
  className?: string;
}

export function StatusBadge({
  label,
  variant = "default",
  className,
}: StatusBadgeProps) {
  return (
    <Badge variant={BADGE_VARIANT[variant]} className={className}>
      {label}
    </Badge>
  );
}

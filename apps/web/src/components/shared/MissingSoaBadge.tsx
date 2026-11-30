import { AlertTriangle } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils/cn";

export const MISSING_SOA_LABEL = "SOA missing";
export const MISSING_SOA_DETAIL =
  "Statement date passed. SOA not available.";

export function MissingSoaBadge({ className }: { className?: string }) {
  return (
    <Badge variant="orange" className={className}>
      {MISSING_SOA_LABEL}
    </Badge>
  );
}

export function MissingSoaNotice({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "flex gap-2.5 rounded-sm border border-orange-350/30 bg-tone-orange-bg px-3 py-2.5 text-sm text-tone-orange-fg",
        className,
      )}
    >
      <AlertTriangle className="mt-0.5 size-4 shrink-0" />
      <p>{MISSING_SOA_DETAIL}</p>
    </div>
  );
}

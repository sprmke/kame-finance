import { AlertTriangle, CheckCircle2, HelpCircle, XCircle } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils/cn";
import type { ReceiptAiVerdict } from "@/lib/receipts/types";

export function formatReceiptAiVerdictLabel(
  verdict: ReceiptAiVerdict | string | null | undefined,
): string {
  switch (String(verdict ?? "").toLowerCase()) {
    case "valid":
      return "Valid";
    case "likely_valid":
      return "Likely valid";
    case "unclear":
      return "Unclear";
    case "invalid":
      return "Invalid";
    case "skipped":
      return "Not checked";
    default:
      return "Unknown";
  }
}

function verdictTone(
  verdict: ReceiptAiVerdict | string,
): "success" | "danger" | "warning" {
  const v = String(verdict).toLowerCase();
  if (v === "valid" || v === "likely_valid") return "success";
  if (v === "invalid") return "danger";
  return "warning";
}

const CARD_CLASS = {
  success: "bg-tone-success-bg/60",
  danger: "bg-tone-danger-bg/60",
  warning: "bg-tone-warning-bg/60",
} as const;

const ICON_CLASS = {
  success: "text-tone-success-fg",
  danger: "text-tone-danger-fg",
  warning: "text-tone-warning-fg",
} as const;

function NoticeIcon({ verdict }: { verdict: ReceiptAiVerdict | string }) {
  const v = String(verdict).toLowerCase();
  const className = cn("mt-0.5 size-4 shrink-0", ICON_CLASS[verdictTone(v)]);
  if (v === "valid" || v === "likely_valid") {
    return (
      <CheckCircle2
        className={className}
        aria-hidden
      />
    );
  }
  if (v === "invalid") {
    return (
      <XCircle
        className={className}
        aria-hidden
      />
    );
  }
  if (v === "unclear") {
    return (
      <HelpCircle
        className={className}
        aria-hidden
      />
    );
  }
  return (
    <AlertTriangle
      className={className}
      aria-hidden
    />
  );
}

type Props = {
  verdict: ReceiptAiVerdict | string | null | undefined;
  summary?: string | null;
  className?: string;
  compact?: boolean;
};

export function ReceiptAiVerdictBadge({
  verdict,
  summary,
  className,
  compact = false,
}: Props) {
  if (!verdict || String(verdict).toLowerCase() === "skipped") return null;

  if (compact) {
    return (
      <Badge variant={verdictTone(verdict)} className={className}>
        {formatReceiptAiVerdictLabel(verdict)}
      </Badge>
    );
  }

  return (
    <div
      className={cn(
        "flex gap-2 rounded-sm px-3 py-2.5",
        CARD_CLASS[verdictTone(verdict)],
        className,
      )}
      role="status"
    >
      <NoticeIcon verdict={verdict} />
      <div className="min-w-0 space-y-0.5">
        <p className="text-xs font-medium leading-snug text-foreground">
          {formatReceiptAiVerdictLabel(verdict)}
        </p>
        {summary ? (
          <p className="text-xs leading-snug text-muted-foreground">
            {summary}
          </p>
        ) : null}
      </div>
    </div>
  );
}

export function paymentStatusLabel(status: string | null | undefined): string {
  switch (status) {
    case "marked_paid":
      return "Paid";
    case "partial":
      return "Partial";
    case "rejected":
      return "Rejected";
    case "ai_error":
      return "AI error";
    case "pending":
      return "Pending";
    default:
      return status ?? "—";
  }
}

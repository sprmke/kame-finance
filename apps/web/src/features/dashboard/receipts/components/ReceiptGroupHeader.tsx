import { AlertCircle, CheckCircle2, Clock3 } from "lucide-react";

import {
  dueMonthPaidStatus,
  type DueMonthPaidStatus,
} from "@/lib/soa/due-month";
import { cn } from "@/lib/utils/cn";

const PAID_STATUS_CONFIG: Record<
  DueMonthPaidStatus,
  {
    Icon: typeof CheckCircle2;
    className: string;
    label: string;
  }
> = {
  all_paid: {
    Icon: CheckCircle2,
    className: "text-tone-success-fg",
    label: "All paid",
  },
  partial: {
    Icon: Clock3,
    className: "text-tone-warning-fg",
    label: "Partially paid",
  },
  unpaid: {
    Icon: AlertCircle,
    className: "text-tone-warning-fg",
    label: "Unpaid",
  },
};

type ReceiptGroupHeaderProps = {
  label: string;
  showPaidSummary?: boolean;
  paidSummary?: { paidCount: number; totalCount: number };
};

export function ReceiptGroupHeader({
  label,
  showPaidSummary = false,
  paidSummary,
}: ReceiptGroupHeaderProps) {
  if (!showPaidSummary || !paidSummary || paidSummary.totalCount === 0) {
    return (
      <div className="border-b pb-3">
        <h2 className="text-title text-foreground">{label}</h2>
      </div>
    );
  }

  const { paidCount, totalCount } = paidSummary;
  const status = dueMonthPaidStatus(paidCount, totalCount);
  const { Icon, className, label: statusLabel } = PAID_STATUS_CONFIG[status];

  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b pb-3">
      <h2 className="text-title text-foreground">{label}</h2>
      <div
        className="flex items-center gap-3"
        aria-label={`${paidCount} of ${totalCount} paid. ${statusLabel}.`}
      >
        <div
          className="hidden h-1 w-24 overflow-hidden rounded-full bg-muted sm:block dark:bg-navy-900"
          aria-hidden
        >
          <div
            className={cn(
              "h-full rounded-full transition-[width] duration-500 ease-out-quart",
              status === "all_paid" ? "bg-success" : "bg-primary",
            )}
            style={{ width: `${Math.round((paidCount / totalCount) * 100)}%` }}
          />
        </div>
        <span className={cn("flex items-center gap-1.5 text-sm", className)}>
          <Icon className="size-4 shrink-0" aria-hidden />
          <span className="num">
            {paidCount}/{totalCount} paid
          </span>
        </span>
      </div>
    </div>
  );
}

"use client";

import type { LucideIcon } from "lucide-react";
import { FileText } from "lucide-react";

import { StatusBadge } from "@/components/shared/StatusBadge";
import { ViewPaymentReceiptButton } from "@/components/shared/ViewPaymentReceiptButton";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  settlementStatusLabel,
  type StatementSettlementStatus,
} from "@/lib/soa/paid-status";
import { cn } from "@/lib/utils/cn";

function settlementVariant(
  status: StatementSettlementStatus,
): "success" | "warning" | "muted" {
  switch (status) {
    case "fully_paid":
      return "success";
    case "partial":
      return "warning";
    case "unpaid":
    case "skipped":
      return "muted";
  }
}

export function StatementPaidBadge({
  status,
  paid,
}: {
  status?: StatementSettlementStatus;
  /** @deprecated Prefer `status` — maps true→fully_paid, false→unpaid. */
  paid?: boolean;
}) {
  const resolved: StatementSettlementStatus =
    status ?? (paid ? "fully_paid" : "unpaid");
  return (
    <StatusBadge
      label={settlementStatusLabel(resolved)}
      variant={settlementVariant(resolved)}
      className="whitespace-nowrap"
    />
  );
}

type StatementDocumentButtonProps = {
  label: string;
  icon: LucideIcon;
  onClick?: () => void;
  count?: number;
  className?: string;
};

export function StatementDocumentButton({
  label,
  icon: Icon,
  onClick,
  count = 0,
  className,
}: StatementDocumentButtonProps) {
  if (!onClick) {
    return (
      <span className="text-sm text-muted-foreground">
        —
        <span className="sr-only">No {label}</span>
      </span>
    );
  }

  const accessible =
    count > 1 ? `View ${count} ${label}` : `View ${label}`;

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className={cn("size-11 shrink-0 sm:size-9", className)}
      aria-label={accessible}
      onClick={onClick}
    >
      <Icon className="size-4" />
      {count > 1 ? (
        <span className="sr-only">{count}</span>
      ) : null}
    </Button>
  );
}

export function StatementSoaButton({
  onClick,
}: {
  onClick?: () => void;
}) {
  return (
    <StatementDocumentButton label="SOA" icon={FileText} onClick={onClick} />
  );
}

export function StatementPaymentButton({
  onClick,
  count = 0,
}: {
  onClick?: () => void;
  count?: number;
}) {
  if (!onClick || count < 1) {
    return (
      <span className="text-sm text-muted-foreground">
        —
        <span className="sr-only">No payment summary</span>
      </span>
    );
  }

  return <ViewPaymentReceiptButton layout="icon" count={count} onClick={onClick} />;
}

const eyebrowClass = "text-eyebrow text-muted-foreground";

export function StatementSettlementRow({
  status,
  paid,
  paidReady = true,
  paymentsReady = true,
  onPreviewSoa,
  onPreviewPayment,
  paymentCount,
}: {
  status?: StatementSettlementStatus;
  /** @deprecated Prefer `status`. */
  paid?: boolean;
  paidReady?: boolean;
  paymentsReady?: boolean;
  onPreviewSoa?: () => void;
  onPreviewPayment?: () => void;
  paymentCount: number;
}) {
  const resolved: StatementSettlementStatus =
    status ?? (paid ? "fully_paid" : "unpaid");
  return (
    <div className="grid grid-cols-3 gap-3 rounded-md border bg-muted/50 p-3">
      <div className="min-w-0 space-y-1.5">
        <p className={eyebrowClass}>Status</p>
        {paidReady ? (
          <StatementPaidBadge status={resolved} />
        ) : (
          <Skeleton className="h-5 w-14 rounded-sm" />
        )}
      </div>
      <div className="min-w-0 space-y-1.5">
        <p className={eyebrowClass}>SOA</p>
        {onPreviewSoa ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-11 w-full sm:h-9"
            aria-label="View SOA"
            onClick={onPreviewSoa}
          >
            <FileText />
            View
          </Button>
        ) : (
          <p className="flex h-11 items-center text-sm text-muted-foreground sm:h-9">
            —
            <span className="sr-only">No SOA</span>
          </p>
        )}
      </div>
      <div className="min-w-0 space-y-1.5">
        <p className={eyebrowClass}>Payment</p>
        {!paymentsReady ? (
          <Skeleton className="h-11 w-full rounded-sm sm:h-9" />
        ) : paymentCount > 0 && onPreviewPayment ? (
          <ViewPaymentReceiptButton
            count={paymentCount}
            label="View"
            onClick={onPreviewPayment}
          />
        ) : (
          <p className="flex h-11 items-center text-sm text-muted-foreground sm:h-9">
            —
            <span className="sr-only">No payment receipt</span>
          </p>
        )}
      </div>
    </div>
  );
}

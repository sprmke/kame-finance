"use client";

import { AlertTriangle, CheckCircle2, RotateCcw, SkipForward } from "lucide-react";

import {
  MISSING_SOA_DETAIL,
  MISSING_SOA_LABEL,
} from "@/components/shared/MissingSoaBadge";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { ViewPaymentReceiptButton } from "@/components/shared/ViewPaymentReceiptButton";
import { Button } from "@/components/ui/button";
import { CardChip } from "@/lib/credit-cards/CardVisual";
import { canSkipDueEntry, canUnskipDueEntry } from "@/lib/due/cycle-status";
import {
  isZeroBalanceStatement,
  settlementStatusLabel,
  statementSettlementStatus,
} from "@/lib/soa/paid-status";
import { cn } from "@/lib/utils/cn";

import {
  dueCardLabel,
  formatDueCardTitle,
  type DueEntryListItem,
} from "../lib/reminder-utils";

const SCHEDULE_DOT: Record<string, string> = {
  in_window_ready: "bg-lemon-300",
  in_window_already_sent: "bg-primary",
  paid: "bg-success",
};

/** Desktop column template shared by the row and its group header. */
export const DUE_ROW_GRID =
  "md:grid md:grid-cols-[minmax(0,1.4fr)_minmax(8.5rem,1fr)_minmax(7.5rem,7.5rem)_minmax(7.5rem,7.5rem)_10rem] md:items-center md:gap-4";

type DueEntryCardProps = {
  entry: DueEntryListItem;
  reminderStatus?: {
    statusLabel: string;
    status: string;
  };
  onMarkPaid?: () => void;
  onMarkUnpaid?: () => void;
  onSkip?: () => void;
  onUnskip?: () => void;
  onViewPayment?: () => void;
  paymentCount?: number;
  disabled?: boolean;
};

function displayDueAmount(value: string | null | undefined): string {
  const trimmed = value?.trim() ?? "";
  if (!trimmed || trimmed === "—" || trimmed === "–" || trimmed === "-") {
    return "-";
  }
  return trimmed;
}

export function DueEntryCard({
  entry,
  reminderStatus,
  onMarkPaid,
  onMarkUnpaid,
  onSkip,
  onUnskip,
  onViewPayment,
  paymentCount = 0,
  disabled,
}: DueEntryCardProps) {
  const [periodYear, periodMonth] = entry.statementPeriodKey
    .split("-")
    .map(Number);
  const settlement = statementSettlementStatus(
    {
      issuerId: entry.issuerId,
      cardLast4: entry.cardLast4,
      dueDateYmd: entry.dueDateYmd,
      statementMonth: periodMonth || 1,
      statementYear: periodYear || 1970,
      totalDue: entry.totalDue,
      minimumDue: entry.minimumDue,
    },
    [
      {
        issuerId: entry.issuerId,
        cardLast4: entry.cardLast4,
        dueDateYmd: entry.dueDateYmd,
        paidAt: entry.paidAt,
        skippedAt: entry.skippedAt,
        statementPeriodKey: entry.statementPeriodKey,
        paidAmount: entry.paidAmount,
        totalDue: entry.totalDue,
        minimumDue: entry.minimumDue,
      },
    ],
  );
  const zeroBalance = isZeroBalanceStatement({
    totalDue: entry.totalDue,
    minimumDue: entry.minimumDue,
  });
  const skipped = canUnskipDueEntry(entry);
  // Zero-balance / fully paid: hide Mark paid (same as paidAt settled).
  const paid =
    settlement === "fully_paid" || Boolean(entry.paidAt) || zeroBalance;
  const settled = paid || skipped;
  const awaitingStatement = entry.source === "expected";
  const soaMissing = !skipped && (entry.soaMissing ?? awaitingStatement);
  const title = formatDueCardTitle(entry);
  const cardLabel = dueCardLabel(entry);
  const showCardLabel = cardLabel !== title && !title.includes(cardLabel);
  const canViewPayment = paymentCount > 0 && Boolean(onViewPayment);
  const scheduleLabel = !settled ? reminderStatus?.statusLabel : null;
  const skippable = canSkipDueEntry(entry) && Boolean(onSkip);

  return (
    <li
      className={cn(
        "flex flex-col gap-3 px-4 py-3.5 transition-colors hover:bg-muted/40",
        DUE_ROW_GRID,
      )}
    >
      <div className="flex min-w-0 items-center gap-3">
        <CardChip
          issuerId={entry.issuerId}
          className={cn(settled && "opacity-60")}
        />
        <div className="min-w-0">
          <p
            className={cn(
              "truncate text-sm font-medium",
              settled ? "text-muted-foreground" : "text-foreground",
            )}
            title={title}
          >
            {title}
          </p>
          <p className="truncate text-xs text-muted-foreground">
            Due {entry.dueDate}
            {showCardLabel ? ` · ${cardLabel}` : null}
          </p>
        </div>
      </div>

      <div className="flex min-w-0 flex-col items-start gap-1.5">
        <StatusBadge
          className="shrink-0"
          label={
            skipped
              ? "Skipped"
              : soaMissing
                ? MISSING_SOA_LABEL
                : awaitingStatement
                  ? "Pending"
                  : settlementStatusLabel(settlement)
          }
          variant={
            skipped
              ? "muted"
              : settlement === "fully_paid"
                ? "success"
                : settlement === "partial"
                  ? "warning"
                  : awaitingStatement && !soaMissing
                    ? "muted"
                    : "warning"
          }
        />
        {soaMissing ? (
          <p className="flex items-start gap-1.5 text-xs text-tone-orange-fg">
            <AlertTriangle className="mt-px size-3 shrink-0" />
            {MISSING_SOA_DETAIL}
          </p>
        ) : null}
        {scheduleLabel ? (
          <p className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
            <span
              className={cn(
                "size-1.5 shrink-0 rounded-full",
                SCHEDULE_DOT[reminderStatus?.status ?? ""] ?? "bg-quiet",
              )}
              aria-hidden
            />
            <span className="truncate">{scheduleLabel}</span>
          </p>
        ) : null}
      </div>

      <dl className="grid grid-cols-2 gap-3 text-sm md:contents">
        <div className="min-w-0 md:text-right">
          <dt className="text-xs text-muted-foreground md:sr-only">Minimum</dt>
          <dd className="num tabular-nums text-muted-foreground">
            {displayDueAmount(entry.minimumDue)}
          </dd>
        </div>
        <div className="min-w-0 md:text-right">
          <dt className="text-xs text-muted-foreground md:sr-only">Total due</dt>
          <dd className="num tabular-nums text-foreground">
            {displayDueAmount(entry.totalDue)}
          </dd>
        </div>
      </dl>

      <div className="flex items-center gap-2 md:w-full md:justify-end">
        <ViewPaymentReceiptButton
          layout="icon"
          count={paymentCount}
          disabled={!canViewPayment}
          onClick={canViewPayment ? onViewPayment : undefined}
          className="size-11 shrink-0 text-muted-foreground md:size-8"
        />
        {skipped ? (
          <Button
            variant="outline"
            size="sm"
            className="h-11 flex-1 md:h-8 md:w-[7.5rem] md:flex-none md:shrink-0"
            onClick={onUnskip}
            disabled={disabled}
          >
            <RotateCcw />
            Unskip
          </Button>
        ) : paid ? (
          zeroBalance ? (
            <span
              className="hidden md:inline-block md:h-8 md:w-[7.5rem] md:shrink-0"
              aria-hidden
            />
          ) : (
            <Button
              variant="outline"
              size="sm"
              className="h-11 flex-1 md:h-8 md:w-[7.5rem] md:flex-none md:shrink-0"
              onClick={onMarkUnpaid}
              disabled={disabled}
            >
              <RotateCcw />
              Mark unpaid
            </Button>
          )
        ) : skippable ? (
          <Button
            variant="outline"
            size="sm"
            className="h-11 flex-1 md:h-8 md:w-[7.5rem] md:flex-none md:shrink-0"
            onClick={onSkip}
            disabled={disabled}
          >
            <SkipForward />
            Skip
          </Button>
        ) : (
          <Button
            size="sm"
            className="h-11 flex-1 md:h-8 md:w-[7.5rem] md:flex-none md:shrink-0"
            onClick={onMarkPaid}
            disabled={disabled || awaitingStatement}
          >
            <CheckCircle2 />
            Mark paid
          </Button>
        )}
      </div>
    </li>
  );
}

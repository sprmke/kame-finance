"use client";

import Link from "next/link";
import { Calendar, Receipt, SkipForward } from "lucide-react";

import { MissingSoaNotice } from "@/components/shared/MissingSoaBadge";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ROUTES } from "@/config/routes";
import { cn } from "@/lib/utils/cn";

import { CardBankLabel } from "@/lib/credit-cards/CardBankLabel";
import { CardChip } from "@/lib/credit-cards/CardVisual";

import {
  daysUntilDue,
  dueCountdownLabel,
  formatDisplayAmount,
  type SoaStatement,
} from "../lib/soa-utils";
import type { StatementSettlementStatus } from "@/lib/soa/paid-status";
import { canSkipDueEntry, canUnskipDueEntry } from "@/lib/due/cycle-status";
import {
  resolveDueEntryForStatement,
  shouldOfferStatementPayNow,
  type StatementDueEntryRow,
} from "@/lib/soa/statement-due-entry";
import { StatementPayNowButton } from "./StatementPayNowButton";
import { StatementSettlementRow } from "./StatementSettlement";

type SoaStatementCardProps = {
  periodId: string;
  statement: SoaStatement;
  paid?: boolean;
  settlementStatus?: StatementSettlementStatus;
  dueEntries?: StatementDueEntryRow[];
  onPayNow?: (dueEntryId: string) => void;
  payNowDisabled?: boolean;
  onSkipMonth?: (dueEntryId: string) => void;
  onUnskipMonth?: (dueEntryId: string) => void;
  skipDisabled?: boolean;
  showMissingSoaNudge?: boolean;
  onPreviewSource: () => void;
  onPreviewPayment?: () => void;
  paymentCount?: number;
  paidReady?: boolean;
  paymentsReady?: boolean;
};

export function SoaStatementCard({
  periodId,
  statement,
  paid,
  settlementStatus,
  dueEntries = [],
  onPayNow,
  payNowDisabled,
  onSkipMonth,
  onUnskipMonth,
  skipDisabled,
  showMissingSoaNudge,
  onPreviewSource,
  onPreviewPayment,
  paymentCount = 0,
  paidReady = true,
  paymentsReady = true,
}: SoaStatementCardProps) {
  const days = daysUntilDue(statement.dueDateYmd);
  const countdown = dueCountdownLabel(days);
  const hasPdf =
    !!statement.pdfFileName &&
    statement.pdfFileName !== "—" &&
    !statement.soaUnavailable;
  const txCount = statement.transactions?.length ?? 0;
  const detailHref = ROUTES.dashboard.soaStatement(periodId, statement.id);
  const isPaid = paidReady && Boolean(paid);
  const status: StatementSettlementStatus =
    settlementStatus ?? (isPaid ? "fully_paid" : "unpaid");
  const payNow = shouldOfferStatementPayNow(
    statement,
    dueEntries,
    isPaid || !paidReady,
  );
  const due = resolveDueEntryForStatement(statement, dueEntries);
  const skippable = Boolean(due && canSkipDueEntry(due) && onSkipMonth);
  const unskippable = Boolean(due && canUnskipDueEntry(due) && onUnskipMonth);

  const urgencyVariant =
    isPaid || days === null
      ? ("muted" as const)
      : days < 0
        ? ("destructive" as const)
        : days <= 4
          ? ("warning" as const)
          : ("default" as const);

  const hasActions =
    (payNow.show && payNow.dueEntryId && onPayNow) ||
    skippable ||
    unskippable ||
    txCount > 0;

  return (
    <Card className="group flex flex-col overflow-hidden transition-[border-color,box-shadow] duration-200 hover:border-border-strong hover:shadow-sm">
      <div className="flex items-center gap-3 border-b px-4 py-3">
        <CardChip issuerId={statement.issuerId} color={statement.cardColor} />
        <div className="min-w-0 flex-1">
          <CardBankLabel
            issuerId={statement.issuerId}
            color={statement.cardColor}
            label={statement.cardDisplayLabel}
            showSwatch={false}
            className="max-w-full font-medium [&>span]:truncate"
          />
          <Link
            href={detailHref}
            className="num block text-xs text-muted-foreground transition-colors hover:text-primary"
          >
            •••• {statement.cardLast4}
            {statement.statementDate && statement.statementDate !== "—"
              ? ` · Stmt ${statement.statementDate}`
              : null}
          </Link>
        </div>
        {countdown && paidReady && !isPaid && (
          <StatusBadge label={countdown} variant={urgencyVariant} />
        )}
      </div>

      <div className="flex-1 space-y-4 p-4">
        <div>
          <p className="text-sm text-muted-foreground">Total due</p>
          <p className="num mt-1 text-[28px] font-light leading-none tracking-[-0.02em] text-foreground">
            {formatDisplayAmount(statement.totalDue)}
          </p>
        </div>

        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-sm border bg-border text-sm">
          <div className="bg-card px-3 py-2">
            <dt className="text-xs text-muted-foreground">Minimum</dt>
            <dd className="num mt-0.5 text-foreground">
              {formatDisplayAmount(statement.minimumDue)}
            </dd>
          </div>
          <div className="bg-card px-3 py-2">
            <dt className="flex items-center gap-1 text-xs text-muted-foreground">
              <Calendar className="size-3" />
              Due
            </dt>
            <dd className="mt-0.5 text-foreground">{statement.dueDate ?? "—"}</dd>
          </div>
        </dl>

        {showMissingSoaNudge ? <MissingSoaNotice /> : null}

        <StatementSettlementRow
          status={status}
          paidReady={paidReady}
          paymentsReady={paymentsReady}
          onPreviewSoa={hasPdf ? onPreviewSource : undefined}
          onPreviewPayment={
            paymentCount > 0 ? onPreviewPayment : undefined
          }
          paymentCount={paymentCount}
        />
      </div>

      {hasActions ? (
        <div className="flex flex-wrap gap-2 border-t bg-muted/50 px-4 py-3">
          {payNow.show && payNow.dueEntryId && onPayNow ? (
            <StatementPayNowButton
              fullWidth={txCount === 0}
              className={cn(txCount === 0 && "min-h-11 sm:min-h-9")}
              onClick={() => onPayNow(payNow.dueEntryId!)}
              disabled={payNowDisabled}
            />
          ) : null}
          {skippable && due ? (
            <Button
              variant="outline"
              size="sm"
              className="h-11 sm:h-8"
              disabled={skipDisabled}
              onClick={() => onSkipMonth?.(due.id)}
            >
              <SkipForward />
              Skip
            </Button>
          ) : null}
          {unskippable && due ? (
            <Button
              variant="outline"
              size="sm"
              className="h-11 sm:h-8"
              disabled={skipDisabled}
              onClick={() => onUnskipMonth?.(due.id)}
            >
              Unskip
            </Button>
          ) : null}
          {txCount > 0 && (
            <Button variant="outline" size="sm" className="h-11 sm:h-8" asChild>
              <Link href={detailHref}>
                <Receipt />
                Transactions
              </Link>
            </Button>
          )}
        </div>
      ) : null}
    </Card>
  );
}

"use client";

import {
  ClickableTableRow,
  TableRowActions,
} from "@/components/shared/ClickableTableRow";
import { TableCard } from "@/components/shared/TableCard";
import { MissingSoaBadge } from "@/components/shared/MissingSoaBadge";
import { StatusBadge } from "@/components/shared/StatusBadge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/config/routes";
import { Skeleton } from "@/components/ui/skeleton";

import { CardBankLabel } from "@/lib/credit-cards/CardBankLabel";
import { CardChip } from "@/lib/credit-cards/CardVisual";
import { canSkipDueEntry, canUnskipDueEntry } from "@/lib/due/cycle-status";
import { resolveDueEntryForStatement } from "@/lib/soa/statement-due-entry";

import {
  daysUntilDue,
  dueCountdownLabel,
  formatDisplayAmount,
  periodLabel,
  type SoaStatement,
} from "../lib/soa-utils";
import {
  isStatementMarkedPaid,
  statementSettlementStatus,
} from "@/lib/soa/paid-status";
import type { DueEntryPaidMatchInput } from "@/lib/soa/paid-status";
import {
  shouldOfferStatementPayNow,
  type StatementDueEntryRow,
} from "@/lib/soa/statement-due-entry";
import { StatementPayNowButton } from "./StatementPayNowButton";
import {
  StatementPaidBadge,
  StatementPaymentButton,
  StatementSoaButton,
} from "./StatementSettlement";

type SoaStatementTableProps = {
  periodId: string;
  statements: SoaStatement[];
  paidDues: DueEntryPaidMatchInput[];
  dueEntries?: StatementDueEntryRow[];
  onPayNow?: (dueEntryId: string) => void;
  payNowDisabled?: boolean;
  onSkipMonth?: (dueEntryId: string) => void;
  onUnskipMonth?: (dueEntryId: string) => void;
  skipDisabled?: boolean;
  onPreviewSource: (statement: SoaStatement) => void;
  onPreviewPayment?: (statement: SoaStatement) => void;
  paymentCountFor?: (statement: SoaStatement) => number;
  paidReady?: boolean;
  paymentsReady?: boolean;
  showPeriodColumn?: boolean;
  isMissingSoa?: (statement: SoaStatement) => boolean;
};

export function SoaStatementTable({
  periodId,
  statements,
  paidDues,
  dueEntries = [],
  onPayNow,
  payNowDisabled,
  onSkipMonth,
  onUnskipMonth,
  skipDisabled,
  onPreviewSource,
  onPreviewPayment,
  paymentCountFor,
  paidReady = true,
  paymentsReady = true,
  showPeriodColumn = false,
  isMissingSoa,
}: SoaStatementTableProps) {
  return (
    <TableCard>
      <Table className="min-w-[900px]">
        <TableHeader>
          <TableRow>
            {showPeriodColumn && <TableHead>Period</TableHead>}
            <TableHead>Card</TableHead>
            <TableHead>Statement</TableHead>
            <TableHead className="text-right">Total due</TableHead>
            <TableHead className="text-right">Minimum</TableHead>
            <TableHead>Due</TableHead>
            <TableHead className="w-[120px]">Status</TableHead>
            <TableHead className="w-[72px] text-center">SOA</TableHead>
            <TableHead className="w-[88px] text-center">Payment</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {statements.map((statement) => {
            const paid =
              paidReady && isStatementMarkedPaid(statement, paidDues);
            const settlement = paidReady
              ? statementSettlementStatus(statement, paidDues)
              : "unpaid";
            const days = daysUntilDue(statement.dueDateYmd);
            const countdown = dueCountdownLabel(days);
            const hasPdf =
              !!statement.pdfFileName &&
              statement.pdfFileName !== "—" &&
              !statement.soaUnavailable;
            const detailHref = ROUTES.dashboard.soaStatement(
              periodId,
              statement.id,
            );
            const payNow = shouldOfferStatementPayNow(
              statement,
              dueEntries,
              paid,
            );
            const due = resolveDueEntryForStatement(statement, dueEntries);
            const skippable = Boolean(due && canSkipDueEntry(due) && onSkipMonth);
            const unskippable = Boolean(
              due && canUnskipDueEntry(due) && onUnskipMonth,
            );
            const paymentCount = paymentCountFor?.(statement) ?? 0;
            const missingSoa =
              !(due?.skippedAt) && (isMissingSoa?.(statement) ?? false);

            const urgencyVariant =
              paid || days === null
                ? ("muted" as const)
                : days < 0
                  ? ("destructive" as const)
                  : days <= 4
                    ? ("warning" as const)
                    : ("default" as const);

            return (
              <ClickableTableRow
                key={statement.id}
                href={detailHref}
              >
                {showPeriodColumn && (
                  <TableCell className="text-muted-foreground">
                    {periodLabel(
                      statement.statementMonth,
                      statement.statementYear,
                    )}
                  </TableCell>
                )}
                <TableCell>
                  <div className="flex min-w-0 items-center gap-3">
                    <CardChip
                      issuerId={statement.issuerId}
                      color={statement.cardColor}
                    />
                    <div className="min-w-0">
                      <CardBankLabel
                        issuerId={statement.issuerId}
                        color={statement.cardColor}
                        label={statement.cardDisplayLabel}
                        showSwatch={false}
                        className="font-medium"
                      />
                      <p className="num text-xs text-muted-foreground">
                        •••• {statement.cardLast4}
                      </p>
                    </div>
                  </div>
                </TableCell>
                <TableCell className="text-muted-foreground">
                  <div className="flex flex-col items-start gap-1.5">
                    <span>
                      {statement.statementDate &&
                      statement.statementDate !== "—"
                        ? statement.statementDate
                        : "—"}
                    </span>
                    {missingSoa ? <MissingSoaBadge /> : null}
                  </div>
                </TableCell>
                <TableCell className="num text-right text-foreground">
                  {formatDisplayAmount(statement.totalDue)}
                </TableCell>
                <TableCell className="text-right num text-muted-foreground">
                  {formatDisplayAmount(statement.minimumDue)}
                </TableCell>
                <TableCell>
                  <div
                    className="flex flex-col items-start gap-1.5"
                    onClick={(event) => event.stopPropagation()}
                    onKeyDown={(event) => event.stopPropagation()}
                  >
                    <span>{statement.dueDate ?? "—"}</span>
                    {!paidReady ? (
                      <Skeleton className="h-5 w-20 rounded-sm" />
                    ) : countdown && !paid ? (
                      <StatusBadge label={countdown} variant={urgencyVariant} />
                    ) : null}
                    {paidReady && payNow.show && payNow.dueEntryId && onPayNow ? (
                      <StatementPayNowButton
                        onClick={() => onPayNow(payNow.dueEntryId!)}
                        disabled={payNowDisabled}
                      />
                    ) : null}
                    {paidReady && skippable && due ? (
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8"
                        disabled={skipDisabled}
                        onClick={() => onSkipMonth?.(due.id)}
                      >
                        Skip
                      </Button>
                    ) : null}
                    {paidReady && unskippable && due ? (
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8"
                        disabled={skipDisabled}
                        onClick={() => onUnskipMonth?.(due.id)}
                      >
                        Unskip
                      </Button>
                    ) : null}
                  </div>
                </TableCell>
                <TableCell>
                  {paidReady ? (
                    <StatementPaidBadge status={settlement} />
                  ) : (
                    <Skeleton className="h-5 w-20 rounded-sm" />
                  )}
                </TableCell>
                {hasPdf ? (
                  <TableRowActions className="text-center">
                    <StatementSoaButton
                      onClick={() => onPreviewSource(statement)}
                    />
                  </TableRowActions>
                ) : (
                  <TableCell className="text-center">
                    <StatementSoaButton />
                  </TableCell>
                )}
                {!paymentsReady ? (
                  <TableCell className="text-center">
                    <Skeleton className="mx-auto size-9 rounded-sm" />
                  </TableCell>
                ) : paymentCount > 0 && onPreviewPayment ? (
                  <TableRowActions className="text-center">
                    <StatementPaymentButton
                      count={paymentCount}
                      onClick={() => onPreviewPayment(statement)}
                    />
                  </TableRowActions>
                ) : (
                  <TableCell className="text-center">
                    <StatementPaymentButton count={0} />
                  </TableCell>
                )}
              </ClickableTableRow>
            );
          })}
        </TableBody>
      </Table>
    </TableCard>
  );
}

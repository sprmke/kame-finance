import { computeDuePaymentCoverage } from "@/lib/receipts/partial-payment";
import { dueEntryKey } from "@/lib/soa/outstanding";
import { soaPeriodMonthKey } from "@/lib/soa/period";
import { parsePhpAmount } from "@/lib/utils/format-money";

export type StatementPaidMatchInput = {
  issuerId: string;
  cardLast4: string;
  dueDateYmd: string | null;
  statementMonth: number;
  statementYear: number;
  totalDue?: string | null;
  minimumDue?: string | null;
};

export type DueEntryPaidMatchInput = {
  issuerId: string;
  cardLast4: string;
  dueDateYmd: string;
  paidAt: Date | string | null;
  skippedAt?: Date | string | null;
  statementPeriodKey?: string | null;
  paidAmount?: string | null;
  totalDue?: string | null;
  minimumDue?: string | null;
};

/** SOA settlement badge: full statement vs any recorded payment vs none. */
export type StatementSettlementStatus =
  | "fully_paid"
  | "partial"
  | "unpaid"
  | "skipped";

function cardPrefix(issuerId: string, cardLast4: string): string {
  return `${issuerId.toLowerCase()}:${cardLast4}`;
}

/**
 * Zero total/minimum due needs no payment — treat as paid without a receipt.
 * Requires an explicit amount string (not missing / em dash).
 */
export function isZeroBalanceStatement(
  statement: Pick<StatementPaidMatchInput, "totalDue" | "minimumDue">,
): boolean {
  const totalRaw = statement.totalDue?.trim();
  if (!totalRaw || totalRaw === "—") return false;
  const total = parsePhpAmount(totalRaw);
  const minRaw = statement.minimumDue?.trim();
  const minimum =
    !minRaw || minRaw === "—" ? 0 : parsePhpAmount(minRaw);
  return total <= 0 && minimum <= 0;
}

function resolveDueForSettlement(
  statement: StatementPaidMatchInput,
  dues: DueEntryPaidMatchInput[],
): DueEntryPaidMatchInput | undefined {
  if (dues.length === 0) return undefined;

  const statementKey = dueEntryKey(
    statement.issuerId,
    statement.cardLast4,
    statement.dueDateYmd,
  );
  const byDueDate = dues.find(
    (due) =>
      dueEntryKey(due.issuerId, due.cardLast4, due.dueDateYmd) ===
      statementKey,
  );
  if (byDueDate) return byDueDate;

  const statementPeriodKey = soaPeriodMonthKey(
    statement.statementYear,
    statement.statementMonth,
  );
  const prefix = cardPrefix(statement.issuerId, statement.cardLast4);

  return dues.find((due) => {
    if (cardPrefix(due.issuerId, due.cardLast4) !== prefix) return false;
    return due.statementPeriodKey === statementPeriodKey;
  });
}

/**
 * Fully paid = total due covered (or zero balance).
 * Partial = any recorded payment short of total (including minimum-only).
 * Unpaid = no payment recorded.
 */
export function statementSettlementStatus(
  statement: StatementPaidMatchInput,
  dues: DueEntryPaidMatchInput[],
): StatementSettlementStatus {
  if (isZeroBalanceStatement(statement)) return "fully_paid";

  const due = resolveDueForSettlement(statement, dues);
  if (!due) return "unpaid";
  if (due.skippedAt && !due.paidAt) return "skipped";

  const paidAmount = parsePhpAmount(due.paidAmount);
  const totalDue = parsePhpAmount(statement.totalDue ?? due.totalDue);
  const minimumDue = parsePhpAmount(statement.minimumDue ?? due.minimumDue);

  // Legacy mark-paid rows often have paidAt without paidAmount → treat as full.
  if (due.paidAt && paidAmount <= 0) return "fully_paid";

  const coverage = computeDuePaymentCoverage(
    paidAmount,
    minimumDue,
    totalDue,
    false,
  );
  if (coverage === "full_paid") return "fully_paid";
  if (coverage === "not_paid") return "unpaid";
  return "partial";
}

export function settlementStatusLabel(
  status: StatementSettlementStatus,
): string {
  switch (status) {
    case "fully_paid":
      return "Fully paid";
    case "partial":
      return "Partial";
    case "unpaid":
      return "Unpaid";
    case "skipped":
      return "Skipped";
  }
}

/**
 * Whether reminders / pay-now should treat the statement as settled enough.
 * True for zero balance or when the due entry has paidAt (min or full threshold).
 */
export function isStatementMarkedPaid(
  statement: StatementPaidMatchInput,
  dues: DueEntryPaidMatchInput[],
): boolean {
  if (isZeroBalanceStatement(statement)) return true;

  const paidDues = dues.filter((due) => due.paidAt || due.skippedAt);
  if (paidDues.length === 0) return false;

  const statementKey = dueEntryKey(
    statement.issuerId,
    statement.cardLast4,
    statement.dueDateYmd,
  );
  if (
    paidDues.some(
      (due) =>
        dueEntryKey(due.issuerId, due.cardLast4, due.dueDateYmd) ===
        statementKey,
    )
  ) {
    return true;
  }

  const statementPeriodKey = soaPeriodMonthKey(
    statement.statementYear,
    statement.statementMonth,
  );
  const prefix = cardPrefix(statement.issuerId, statement.cardLast4);

  return paidDues.some((due) => {
    if (cardPrefix(due.issuerId, due.cardLast4) !== prefix) return false;
    return due.statementPeriodKey === statementPeriodKey;
  });
}

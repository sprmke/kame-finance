import { isZeroBalanceStatement } from "@/lib/soa/paid-status";

export type DueMonthPaidStatus = "all_paid" | "partial" | "unpaid";

export type DueEntryForStatementMonth = {
  statementPeriodKey: string;
  paidAt: Date | null;
  skippedAt?: Date | string | null;
  totalDue?: string | null;
  minimumDue?: string | null;
};

export function isDueEntrySettled(
  entry: Pick<
    DueEntryForStatementMonth,
    "paidAt" | "skippedAt" | "totalDue" | "minimumDue"
  >,
): boolean {
  if (entry.paidAt || entry.skippedAt) return true;
  return isZeroBalanceStatement({
    totalDue: entry.totalDue,
    minimumDue: entry.minimumDue,
  });
}

export function dueMonthPaidSummary(
  entries: DueEntryForStatementMonth[],
  monthKey: string,
): { paidCount: number; totalCount: number } {
  const inMonth = entries.filter(
    (entry) => entry.statementPeriodKey === monthKey,
  );
  return {
    paidCount: inMonth.filter((entry) => isDueEntrySettled(entry)).length,
    totalCount: inMonth.length,
  };
}

export function dueMonthPaidStatus(
  paidCount: number,
  totalCount: number,
): DueMonthPaidStatus {
  if (totalCount === 0) return "unpaid";
  if (paidCount === totalCount) return "all_paid";
  if (paidCount === 0) return "unpaid";
  return "partial";
}

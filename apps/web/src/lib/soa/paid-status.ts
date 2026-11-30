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
  statementPeriodKey?: string | null;
};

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

/**
 * Whether a SOA statement should show as paid — aligned with Reminders/Receipts.
 * Matches exact due-date keys first, then card + statement billing month when
 * the SOA due date is missing or phrased as "Pls Pay Immediately".
 *
 * Never match on due-date month alone: PH dues fall in the next calendar month,
 * so an October cycle due on Nov 3 would wrongly attach to the November SOA.
 */
export function isStatementMarkedPaid(
  statement: StatementPaidMatchInput,
  dues: DueEntryPaidMatchInput[],
): boolean {
  if (isZeroBalanceStatement(statement)) return true;

  const paidDues = dues.filter((due) => due.paidAt);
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

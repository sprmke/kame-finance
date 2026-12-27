import { ROUTES } from "@/config/routes";
import { maskCardNumbers } from "@/lib/agent-access/mask-card-numbers";
import { resolvePublicAppUrl } from "@/lib/constants/app-url";
import { formatBankIssuer } from "@/lib/db/schema/credit-cards";
import { normalizeCardLast4 } from "@/lib/due/normalize";
import { parseDueDateToYmd } from "@/lib/due/parse-due-date";
import { parseMoneyToNumber } from "@/lib/receipts/payment-threshold";
import { soaPeriodMonthKey } from "@/lib/soa/period";

/**
 * What a token may see. Each view names its fields one by one, so a new column
 * (or an old one like the full card number) stays out until it is added here.
 */

export function appUrl(path: string): string {
  return `${resolvePublicAppUrl()}${path}`;
}

export function money(value: string | null | undefined): number | null {
  const amount = parseMoneyToNumber(value ?? "");
  return Number.isNaN(amount) ? null : amount;
}

export function text(value: string | null | undefined): string | null {
  return value?.trim() ? maskCardNumbers(value.trim()) : null;
}

export function cardLabel(
  label: string | null | undefined,
  issuer: string,
): string {
  return text(label) ?? formatBankIssuer(issuer);
}

export function cardView(card: {
  id: string;
  issuer: string;
  last4: string;
  label: string | null;
  statementDay: number | null;
  dueDay: number | null;
  reminderWindowDays: number | null;
  reminderIntervalMinutes: number;
}) {
  return {
    id: card.id,
    issuer: card.issuer,
    last4: normalizeCardLast4(card.last4),
    label: cardLabel(card.label, card.issuer),
    statement_day: card.statementDay,
    due_day: card.dueDay,
    reminder_window_days: card.reminderWindowDays,
    reminder_interval_minutes: card.reminderIntervalMinutes,
  };
}

type DueRow = {
  id: string;
  creditCardId: string | null;
  issuerId: string;
  cardLast4: string;
  cardDisplayLabel: string | null;
  dueDateYmd: string;
  minimumDue: string;
  totalDue: string;
  paidAt: Date | null;
};

export function dueSummaryView(due: DueRow) {
  return {
    id: due.id,
    card_label: cardLabel(due.cardDisplayLabel, due.issuerId),
    last4: normalizeCardLast4(due.cardLast4),
    due_date: due.dueDateYmd,
    minimum_due: money(due.minimumDue),
    total_due: money(due.totalDue),
    paid: due.paidAt != null,
    url: appUrl(ROUTES.dashboard.reminders),
  };
}

export function dueView(
  due: DueRow & {
    interestCharges: string | null;
    paidAmount: string | null;
    source: string;
    statementPeriodKey: string;
    soaMissing: boolean;
  },
) {
  return {
    ...dueSummaryView(due),
    card_id: due.creditCardId,
    issuer: due.issuerId,
    statement_month: due.statementPeriodKey,
    interest_charges: money(due.interestCharges),
    paid_at: due.paidAt,
    paid_amount: money(due.paidAmount),
    /** True when no statement has arrived and the date is the card's usual one. */
    estimated: due.source === "expected",
    statement_missing: due.soaMissing,
  };
}

type StatementRow = {
  id: string;
  creditCardId: string | null;
  issuerId: string;
  cardLast4: string;
  cardDisplayLabel: string | null;
  statementMonth: number;
  statementYear: number;
  statementDate: string | null;
  dueDateYmd: string | null;
  minimumDue: string | null;
  totalDue: string | null;
  soaUnavailable: boolean | null;
  transactions: readonly unknown[];
};

export function statementView(statement: StatementRow, periodId: string) {
  return {
    id: statement.id,
    period_id: periodId,
    card_id: statement.creditCardId,
    issuer: statement.issuerId,
    card_label: cardLabel(statement.cardDisplayLabel, statement.issuerId),
    last4: normalizeCardLast4(statement.cardLast4),
    month: soaPeriodMonthKey(statement.statementYear, statement.statementMonth),
    statement_date: parseDueDateToYmd(statement.statementDate ?? ""),
    due_date: statement.dueDateYmd,
    minimum_due: money(statement.minimumDue),
    total_due: money(statement.totalDue),
    unavailable: statement.soaUnavailable ?? false,
    transaction_count: statement.transactions.length,
    url: appUrl(ROUTES.dashboard.soaStatement(periodId, statement.id)),
  };
}

export function transactionView(transaction: {
  id: string;
  date: string | null;
  description: string;
  amount: string;
  categorySlug?: string | null;
  categoryLabel: string;
  categorySource?: string | null;
}) {
  const amount = money(transaction.amount);
  const credit = /\(CR\)/i.test(transaction.amount);
  return {
    id: transaction.id,
    date: transaction.date,
    description: maskCardNumbers(transaction.description),
    /** Payments and credits are negative. */
    amount: amount != null && credit ? -Math.abs(amount) : amount,
    category: transaction.categorySlug ?? null,
    category_label: text(transaction.categoryLabel),
    category_source: transaction.categorySource ?? null,
  };
}

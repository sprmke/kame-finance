export type TransactionKind =
  | "credit"
  | "payment"
  | "interest"
  | "fee"
  | "purchase";

import {
  CANNOT_ANALYZE_SLUG,
  type TransactionCategorySlug,
} from "@/lib/transactions/categories";
import { DATE_PAIR_SPLIT } from "@/lib/soa/transaction-dates";

export type SoaTransaction = {
  id: string;
  date: string | null;
  description: string;
  amount: string;
  categorySlug?: TransactionCategorySlug | string | null;
  categoryLabel?: string | null;
  categorySource?: string | null;
};

export function isCreditAmount(amount: string): boolean {
  return /\(CR\)/i.test(amount) || amount.trim().startsWith("-");
}

export function parseTransactionAmount(raw: string): number {
  const n = Number.parseFloat(
    raw
      .replace(/\(CR\)/gi, "")
      .replace(/,/g, "")
      .replace(/^-/, "")
      .trim(),
  );
  return Number.isFinite(n) ? n : 0;
}

export function classifyTransaction(
  description: string,
  amount: string,
  categorySlug?: string | null,
): TransactionKind {
  if (isCreditAmount(amount)) {
    if (/payment|paid|thank you|autopay|auto-pay/i.test(description)) {
      return "payment";
    }
    return "credit";
  }
  let kind: TransactionKind = "purchase";
  if (/interest\s+charges?/i.test(description)) kind = "interest";
  else if (
    /\b(fees?|annual fees?|late charges?|finance charges?|service charges?|overlimit)\b/i.test(
      description,
    )
  ) {
    kind = "fee";
  } else if (/payment|paid/i.test(description)) {
    kind = "payment";
  }

  if (
    categorySlug === "interest_fees" &&
    kind !== "payment" &&
    kind !== "interest"
  ) {
    return "fee";
  }
  return kind;
}

export function isInterestOrFeeKind(kind: TransactionKind): boolean {
  return kind === "interest" || kind === "fee";
}

const INTEREST_FEES_KIND_META = {
  row: "bg-tone-danger-bg/40",
  amount: "text-tone-danger-fg font-medium",
  badge: "bg-tone-danger-bg text-tone-danger-fg",
  label: "Interest & fees",
} as const;

export const TRANSACTION_KIND_META: Record<
  TransactionKind,
  { row: string; amount: string; badge: string; label: string | null }
> = {
  credit: {
    row: "bg-tone-success-bg/40",
    amount: "text-tone-success-fg",
    badge: "bg-tone-success-bg text-tone-success-fg",
    label: "Credit",
  },
  payment: {
    row: "bg-tone-brand-bg/50",
    amount: "text-tone-brand-fg font-medium",
    badge: "bg-tone-brand-bg text-tone-brand-fg",
    label: "Payment",
  },
  interest: { ...INTEREST_FEES_KIND_META },
  fee: { ...INTEREST_FEES_KIND_META },
  purchase: {
    row: "",
    amount: "text-foreground",
    badge: "",
    label: null,
  },
};

export function formatTransactionAmountDisplay(amount: string): string {
  const isCredit = isCreditAmount(amount);
  const value = parseTransactionAmount(amount);
  const formatted = value.toLocaleString("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return isCredit ? `−${formatted}` : formatted;
}

export function sumTransactionsByKind(
  transactions: SoaTransaction[],
  kinds: TransactionKind[],
): number {
  return transactions.reduce((sum, t) => {
    const kind = classifyTransaction(
      t.description,
      t.amount,
      t.categorySlug,
    );
    if (!kinds.includes(kind)) return sum;
    return sum + parseTransactionAmount(t.amount);
  }, 0);
}

export function groupTransactionsByDate(
  transactions: SoaTransaction[],
): { date: string; items: SoaTransaction[] }[] {
  const map = new Map<string, SoaTransaction[]>();

  for (const tx of transactions) {
    const key = tx.date?.trim() || "Undated";
    const list = map.get(key) ?? [];
    list.push(tx);
    map.set(key, list);
  }

  return [...map.entries()].map(([date, items]) => ({ date, items }));
}

export type ParsedTransactionDate =
  import("@/lib/soa/transaction-dates").ParsedTransactionDate;

export { DATE_PAIR_SPLIT } from "@/lib/soa/transaction-dates";

export {
  formatTransactionDateToken as formatTransactionDatePart,
  parseTransactionDate,
  transactionDateSortKey,
} from "@/lib/soa/transaction-dates";

export function transactionHasDualDates(
  transactions: SoaTransaction[],
): boolean {
  return transactions.some((tx) => DATE_PAIR_SPLIT.test(tx.date ?? ""));
}

/** Drop leading `(MM/DD)` from description when dates are shown in their own columns. */
export function cleanTransactionDescription(description: string): string {
  return description.replace(/^\(\d{1,2}\/\d{1,2}\)\s*/, "").trim();
}

"use client";

import type { ReactNode } from "react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils/cn";
import { formatPhpAmount } from "@/lib/utils/format-money";

import type { CategorySpendRow } from "../lib/category-analytics";
import { CategorySpendDonut, CategorySpendLegend } from "./CategorySpendDonut";

function SummaryRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-1.5">
      <span className="shrink-0 text-muted-foreground">{label}</span>
      <span className="num min-w-0 text-right text-foreground">
        {value}
      </span>
    </div>
  );
}

function formatNextDue(ymd: string | null | undefined): string {
  if (!ymd) return "—";
  return new Date(`${ymd}T00:00:00`).toLocaleDateString("en-PH", {
    month: "short",
    day: "numeric",
  });
}

type SoaPeriodSpendByCategoryCardProps = {
  rows: CategorySpendRow[];
  spendTotal: number;
  onSelectCategory?: (slug: string) => void;
  className?: string;
  /** `wide` puts the donut beside a ranked category list. */
  layout?: "stacked" | "wide";
};

export function SoaPeriodSpendByCategoryCard({
  rows,
  spendTotal,
  onSelectCategory,
  className,
  layout = "stacked",
}: SoaPeriodSpendByCategoryCardProps) {
  const wide = layout === "wide";
  return (
    <Card className={cn("flex h-full flex-col", className)}>
      <CardHeader className="flex-row items-baseline justify-between space-y-0 pb-2">
        <CardTitle>Spend by category</CardTitle>
        {wide ? (
          <span className="num text-sm text-muted-foreground">
            {formatPhpAmount(spendTotal)}
          </span>
        ) : null}
      </CardHeader>
      <CardContent
        className={
          wide
            ? "grid flex-1 gap-6 md:grid-cols-[minmax(0,260px)_1fr] md:items-center"
            : "flex-1"
        }
      >
        <CategorySpendDonut
          rows={rows}
          spendTotal={spendTotal}
          onSelectCategory={onSelectCategory}
        />
        <CategorySpendLegend
          rows={rows}
          onSelectCategory={onSelectCategory}
          layout={wide ? "list" : "inline"}
          spendTotal={spendTotal}
        />
      </CardContent>
    </Card>
  );
}

export type SoaPeriodSummaryCardProps = {
  totalPaid: number;
  /** Remaining statement balance across cards (after payments). */
  outstandingDue: number;
  /** Sum of statement total-due amounts for all cards in the period. */
  grossStatementDue: number;
  /** Sum of statement minimum-due amounts for all cards in the period. */
  grossMinimumDue: number;
  /** Minimum still owed on cards that have not met their minimum yet. */
  minimumRemaining: number;
  minimumMetCardCount: number;
  cardCount: number;
  paidCardCount: number;
  nextDueYmd: string | null;
  spendTotal: number;
  topCategory?: { label: string; share: number | null };
  interestFeesTotal?: number;
  unanalyzedCount?: number;
  className?: string;
};

export function SoaPeriodSummaryCard({
  totalPaid,
  outstandingDue,
  grossStatementDue,
  grossMinimumDue,
  minimumRemaining,
  minimumMetCardCount,
  cardCount,
  paidCardCount,
  nextDueYmd,
  spendTotal,
  topCategory,
  interestFeesTotal = 0,
  unanalyzedCount = 0,
  className,
}: SoaPeriodSummaryCardProps) {
  return (
    <Card className={cn("flex h-full flex-col", className)}>
      <CardHeader className="pb-2">
        <CardTitle>Period summary</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col text-sm">
        <SummaryRow label="Total due" value={formatPhpAmount(grossStatementDue)} />
        {outstandingDue > 0 ? (
          <SummaryRow
            label="Outstanding"
            value={formatPhpAmount(outstandingDue)}
          />
        ) : null}
        <SummaryRow label="Total paid" value={formatPhpAmount(totalPaid)} />
        <SummaryRow label="Next due" value={formatNextDue(nextDueYmd)} />

        <div className="mt-auto hidden sm:block">
          <div className="my-2 border-t" />
          <SummaryRow
            label="Minimum due"
            value={formatPhpAmount(grossMinimumDue)}
          />
          <SummaryRow
            label="Minimum met"
            value={
              cardCount > 0 ? `${minimumMetCardCount} / ${cardCount}` : "—"
            }
          />
          {minimumRemaining > 0 ? (
            <SummaryRow
              label="Minimum remaining"
              value={formatPhpAmount(minimumRemaining)}
            />
          ) : null}
          <SummaryRow
            label="Cards paid"
            value={cardCount > 0 ? `${paidCardCount} / ${cardCount}` : "—"}
          />
          <SummaryRow label="Spend tracked" value={formatPhpAmount(spendTotal)} />
          <SummaryRow
            label="Top category"
            value={
              topCategory ? (
                <span className="truncate">
                  {topCategory.label}
                  {topCategory.share !== null ? ` · ${topCategory.share}%` : ""}
                </span>
              ) : (
                "—"
              )
            }
          />
          {interestFeesTotal > 0 ? (
            <SummaryRow
              label="Interest & fees"
              value={formatPhpAmount(interestFeesTotal)}
            />
          ) : null}
          {unanalyzedCount > 0 ? (
            <SummaryRow label="Uncategorized" value={`${unanalyzedCount} tx`} />
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}

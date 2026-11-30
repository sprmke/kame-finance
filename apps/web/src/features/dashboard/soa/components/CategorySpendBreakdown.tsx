"use client";

import { ChevronRight, Loader2, Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";
import { formatPhpAmount } from "@/lib/utils/format-money";
import { CANNOT_ANALYZE_SLUG } from "@/lib/transactions/categories";

import { useOptionalCategorizeWithAiActions } from "./CategorizeWithAiProvider";
import { categoryChartColor } from "../lib/category-chart-styles";
import type { CategorySpendRow } from "../lib/category-analytics";

const STAGGER_DELAYS = [
  "",
  "animation-delay-75",
  "animation-delay-150",
  "animation-delay-200",
  "animation-delay-300",
] as const;

type CategorySpendBreakdownProps = {
  rows: CategorySpendRow[];
  spendTotal: number;
  className?: string;
  isAnalyzing?: boolean;
  animateUpdate?: boolean;
  onSelectCategory?: (slug: string) => void;
};

export function categorySpendRowId(slug: string): string {
  return `category-spend-${slug}`;
}

export function CategorySpendBreakdown({
  rows,
  spendTotal,
  className,
  isAnalyzing: isAnalyzingProp = false,
  animateUpdate = false,
  onSelectCategory,
}: CategorySpendBreakdownProps) {
  const categorizeActions = useOptionalCategorizeWithAiActions();
  const isAnalyzing = isAnalyzingProp || categorizeActions?.isPending || false;
  const onCategorizeWithAi = categorizeActions?.openChoiceDialog;
  if (!rows.length) {
    return (
      <p className="py-12 text-center text-sm text-muted-foreground">
        Categorize transactions to see analytics.
      </p>
    );
  }

  return (
    <div className={cn("-mx-2 space-y-1", className)}>
      {rows.map((row, index) => {
        const pct =
          spendTotal > 0 ? Math.round((row.total / spendTotal) * 1000) / 10 : 0;
        const barWidth = spendTotal > 0 ? Math.max(pct, 1.5) : 0;
        const isUnanalyzed = row.slug === CANNOT_ANALYZE_SLUG;
        const color = categoryChartColor(row.slug, index);
        const stagger =
          STAGGER_DELAYS[Math.min(index, STAGGER_DELAYS.length - 1)] ?? "";
        const countLabel = `${row.count} ${row.count === 1 ? "transaction" : "transactions"}`;

        return (
          <div
            key={row.slug}
            className={cn(
              "rounded-md border border-transparent transition-[border-color,background-color,opacity,transform] duration-500 ease-out",
              isUnanalyzed && "bg-tone-orange-bg/50",
              isAnalyzing && isUnanalyzed && "animate-pulse-subtle",
              animateUpdate && !isUnanalyzed && "animate-fade-in",
              animateUpdate && !isUnanalyzed && stagger,
            )}
          >
            <button
              type="button"
              id={categorySpendRowId(row.slug)}
              onClick={() => onSelectCategory?.(row.slug)}
              aria-label={
                onSelectCategory
                  ? `View ${countLabel} in ${row.label}`
                  : undefined
              }
              className={cn(
                "group w-full rounded-md px-2 py-2 text-left",
                "min-h-11 touch-manipulation",
                "transition-colors duration-150",
                onSelectCategory &&
                  "cursor-pointer hover:bg-muted/70 focus-visible:bg-muted/70",
                "focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[hsl(var(--focus-ring))]",
                !onSelectCategory && "cursor-default",
              )}
            >
              <div className="mb-1.5 flex items-start justify-between gap-3">
                <div className="flex min-w-0 flex-1 items-center gap-1.5">
                  <span
                    className="size-2 shrink-0 rounded-full transition-colors duration-700 ease-out"
                    style={{ backgroundColor: color }}
                    aria-hidden
                  />
                  <span
                    className={cn(
                      "truncate text-sm text-foreground transition-colors duration-500",
                      isUnanalyzed && "text-muted-foreground",
                    )}
                  >
                    {row.label}
                  </span>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <div className="flex items-baseline gap-2 num">
                    <span className="text-xs text-muted-foreground transition-all duration-700 ease-out">
                      {pct}%
                    </span>
                    <span className="text-sm text-foreground transition-all duration-700 ease-out">
                      {formatPhpAmount(row.total)}
                    </span>
                  </div>
                  {onSelectCategory ? (
                    <ChevronRight
                      className="size-4 shrink-0 text-quiet transition-transform duration-150 group-hover:translate-x-0.5 group-focus-visible:translate-x-0.5"
                      aria-hidden
                    />
                  ) : null}
                </div>
              </div>
              <div className="relative h-1.5 overflow-hidden rounded-full bg-muted dark:bg-navy-900">
                <div
                  className="h-full rounded-full transition-[width] duration-700 ease-out"
                  style={{
                    width: `${barWidth}%`,
                    backgroundColor: color,
                    opacity: isUnanalyzed ? 0.65 : 1,
                  }}
                />
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                {countLabel}
              </p>
            </button>
            {isUnanalyzed && onCategorizeWithAi && row.count > 0 ? (
              <div className="px-2 pb-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="bg-card"
                  onClick={onCategorizeWithAi}
                  disabled={isAnalyzing}
                >
                  {isAnalyzing ? (
                    <Loader2 className="animate-spin" />
                  ) : (
                    <Sparkles />
                  )}
                  Categorized with AI
                </Button>
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

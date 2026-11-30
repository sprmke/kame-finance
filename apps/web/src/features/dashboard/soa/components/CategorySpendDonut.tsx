"use client";

import { useRef, useState } from "react";
import type { MouseEvent as ReactMouseEvent } from "react";
import { Cell, Pie, PieChart, ResponsiveContainer } from "recharts";

import { cn } from "@/lib/utils/cn";
import { formatPhpAmount } from "@/lib/utils/format-money";
import { CANNOT_ANALYZE_SLUG } from "@/lib/transactions/categories";

import { categoryChartColor } from "../lib/category-chart-styles";
import type { CategorySpendRow } from "../lib/category-analytics";

type DonutSlice = {
  name: string;
  value: number;
  slug: string;
  color: string;
};

type HoverState = {
  slice: DonutSlice;
  x: number;
  y: number;
};

/** Keep the center amount inside the donut hole as digit count grows. */
function donutCenterAmountClass(formatted: string): string {
  const len = formatted.length;
  if (len <= 8) return "text-2xl tracking-[-0.02em] sm:text-3xl";
  if (len <= 10) return "text-xl tracking-[-0.02em] sm:text-2xl";
  if (len <= 12) return "text-lg tracking-[-0.025em] sm:text-xl";
  if (len <= 14) return "text-base tracking-[-0.03em] sm:text-lg";
  return "text-sm tracking-[-0.03em] sm:text-base";
}

function buildDonutSlices(rows: CategorySpendRow[]): DonutSlice[] {
  const top = rows.slice(0, 6);
  const restTotal = rows.slice(6).reduce((sum, row) => sum + row.total, 0);

  const slices: DonutSlice[] = top.map((row, index) => ({
    name: row.label,
    value: row.total,
    slug: row.slug,
    color: categoryChartColor(row.slug, index),
  }));

  if (restTotal > 0) {
    slices.push({
      name: "Other",
      value: restTotal,
      slug: "other",
      color: categoryChartColor("other", slices.length),
    });
  }

  return slices;
}

type CategorySpendDonutProps = {
  rows: CategorySpendRow[];
  spendTotal: number;
  selectedSlug?: string | null;
  onSelectCategory?: (slug: string) => void;
};

function DonutSliceTooltip({
  hover,
  spendTotal,
}: {
  hover: HoverState;
  spendTotal: number;
}) {
  const pct =
    spendTotal > 0
      ? Math.round((hover.slice.value / spendTotal) * 1000) / 10
      : 0;

  return (
    <div
      className="pointer-events-none absolute z-10 w-max max-w-[min(100%,12rem)]"
      style={{
        left: hover.x,
        top: hover.y,
        transform: "translate(-50%, calc(-100% - 10px))",
      }}
    >
      <div className="rounded-sm bg-neutral-990 px-3 py-2 text-white shadow-lg dark:bg-navy-50 dark:text-navy-990">
        <p className="text-sm font-medium">{hover.slice.name}</p>
        <p className="num text-sm">
          {formatPhpAmount(hover.slice.value)}
        </p>
        <p className="text-xs opacity-70">{pct}% of spend</p>
      </div>
    </div>
  );
}

export function CategorySpendDonut({
  rows,
  spendTotal,
  selectedSlug = null,
  onSelectCategory,
}: CategorySpendDonutProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const slices = buildDonutSlices(rows);
  const [hover, setHover] = useState<HoverState | null>(null);
  const animationKey = slices
    .map((slice) => `${slice.slug}:${Math.round(slice.value)}`)
    .join("|");
  const selectedSlice =
    slices.find((slice) => slice.slug === selectedSlug) ?? null;
  const centerValue = selectedSlice?.value ?? spendTotal;
  const centerAmount = formatPhpAmount(centerValue);
  const selectedInChart = Boolean(selectedSlice);

  function updateHover(slice: DonutSlice | undefined, event: ReactMouseEvent) {
    if (!slice || !containerRef.current) {
      setHover(null);
      return;
    }
    const rect = containerRef.current.getBoundingClientRect();
    setHover({
      slice,
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
    });
  }

  if (!slices.length) {
    return (
      <p className="flex h-full min-h-28 items-center justify-center text-sm text-muted-foreground">
        No categorized spend yet.
      </p>
    );
  }

  return (
    <div
      ref={containerRef}
      className={cn(
        "relative mx-auto h-44 w-full max-w-xs transition-opacity duration-700 ease-out sm:h-56 lg:h-64",
        "[&_.recharts-pie]:outline-none [&_.recharts-pie]:focus:outline-none",
        "[&_.recharts-surface]:outline-none [&_.recharts-surface]:focus:outline-none",
        "[&_.recharts-wrapper]:outline-none",
        onSelectCategory && "[&_.recharts-pie-sector]:cursor-pointer",
      )}
    >
      {hover ? (
        <DonutSliceTooltip hover={hover} spendTotal={spendTotal} />
      ) : null}
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            key={animationKey}
            rootTabIndex={-1}
            data={slices}
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="50%"
            innerRadius="66%"
            outerRadius="86%"
            paddingAngle={1.5}
            cornerRadius={2}
            stroke="hsl(var(--card))"
            strokeWidth={2}
            isAnimationActive
            animationDuration={800}
            animationEasing="ease-out"
            onMouseEnter={(data, index, event) => {
              updateHover(slices[index], event);
            }}
            onMouseMove={(_, index, event) => {
              updateHover(slices[index], event);
            }}
            onMouseLeave={() => {
              setHover(null);
            }}
            onClick={(_, index) => {
              const slice = slices[index];
              if (!slice || slice.slug === "other") return;
              onSelectCategory?.(slice.slug);
              const active = document.activeElement;
              if (
                active instanceof HTMLElement &&
                containerRef.current?.contains(active)
              ) {
                active.blur();
              }
            }}
          >
            {slices.map((slice) => {
              const isSelected = selectedSlug === slice.slug;
              const dimmed = selectedInChart
                ? !isSelected
                : Boolean(hover && hover.slice.name !== slice.name);
              return (
                <Cell
                  key={slice.name}
                  fill={slice.color}
                  opacity={dimmed ? 0.35 : 1}
                  className="transition-opacity duration-150"
                />
              );
            })}
          </Pie>
        </PieChart>
      </ResponsiveContainer>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-[18%] text-center">
        <span className="max-w-full truncate text-xs text-muted-foreground">
          {selectedSlice?.name ?? "Total"}
        </span>
        <span
          key={`${animationKey}:${selectedSlug ?? "all"}`}
          className={cn(
            "num mt-0.5 max-w-full truncate font-light motion-safe:animate-fade-in",
            donutCenterAmountClass(centerAmount),
          )}
          title={centerAmount}
        >
          {centerAmount}
        </span>
      </div>
    </div>
  );
}

export function CategorySpendLegend({
  rows,
  selectedSlug = null,
  onSelectCategory,
  layout = "inline",
  spendTotal,
}: {
  rows: CategorySpendRow[];
  selectedSlug?: string | null;
  onSelectCategory?: (slug: string) => void;
  /** `list` renders ranked rows with amount and share. */
  layout?: "inline" | "list";
  spendTotal?: number;
}) {
  const slices = buildDonutSlices(rows).filter(
    (slice) => slice.slug !== CANNOT_ANALYZE_SLUG,
  );

  if (!slices.length) return null;

  if (layout === "list") {
    const total =
      spendTotal && spendTotal > 0
        ? spendTotal
        : slices.reduce((sum, slice) => sum + slice.value, 0);
    return (
      <ul className="divide-y">
        {slices.map((slice) => {
          const isOther = slice.slug === "other";
          const interactive = Boolean(onSelectCategory) && !isOther;
          const share = total > 0 ? Math.round((slice.value / total) * 100) : 0;
          const body = (
            <>
              <span
                className="size-2 shrink-0 rounded-full"
                style={{ backgroundColor: slice.color }}
                aria-hidden
              />
              <span className="min-w-0 flex-1 truncate text-left text-sm text-foreground">
                {slice.name}
              </span>
              <span className="hidden w-24 sm:block">
                <span className="block h-1 overflow-hidden rounded-full bg-muted">
                  <span
                    className="block h-full rounded-full"
                    style={{ width: `${share}%`, backgroundColor: slice.color }}
                  />
                </span>
              </span>
              <span className="num w-10 text-right text-xs text-muted-foreground">
                {share}%
              </span>
              <span className="num w-28 text-right text-sm text-foreground">
                {formatPhpAmount(slice.value)}
              </span>
            </>
          );
          return (
            <li key={slice.name}>
              {interactive ? (
                <button
                  type="button"
                  onClick={() => onSelectCategory?.(slice.slug)}
                  aria-pressed={selectedSlug === slice.slug}
                  className="flex min-h-11 w-full items-center gap-3 px-1 transition-colors duration-150 hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[hsl(var(--focus-ring))] sm:min-h-10"
                >
                  {body}
                </button>
              ) : (
                <div className="flex min-h-10 items-center gap-3 px-1">{body}</div>
              )}
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <ul className="mt-4 flex flex-wrap justify-center gap-x-2 gap-y-2">
      {slices.map((slice) => {
        const isOther = slice.slug === "other";
        const isSelected = selectedSlug === slice.slug;
        const interactive = Boolean(onSelectCategory) && !isOther;

        const content = (
          <>
            <span
              className="h-2 w-2 shrink-0 rounded-full"
              style={{ backgroundColor: slice.color }}
              aria-hidden
            />
            <span className="max-w-[8rem] truncate">{slice.name}</span>
          </>
        );

        return (
          <li key={slice.name}>
            {interactive ? (
              <button
                type="button"
                onClick={() => onSelectCategory?.(slice.slug)}
                aria-pressed={isSelected}
                className={cn(
                  "inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-sm px-2 text-xs sm:min-h-8",
                  "text-muted-foreground transition-colors duration-150",
                  "hover:bg-muted hover:text-foreground",
                  "focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[hsl(var(--focus-ring))]",
                  isSelected && "bg-muted text-foreground",
                )}
              >
                {content}
              </button>
            ) : (
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 text-xs text-muted-foreground",
                  isSelected && "text-foreground",
                )}
              >
                {content}
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}

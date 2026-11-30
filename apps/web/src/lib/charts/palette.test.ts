import { describe, expect, test } from "bun:test";

import { CANNOT_ANALYZE_SLUG } from "@/lib/transactions/categories";

import {
  CANNOT_ANALYZE_CHART_COLOR,
  CHART_PALETTE,
  categoryChartColor,
  chartColorAtIndex,
} from "./palette";

describe("chart palette", () => {
  test("exposes eight Stripe accent chart tokens", () => {
    expect(CHART_PALETTE).toHaveLength(8);
    expect(CHART_PALETTE[0]).toBe("hsl(var(--chart-1))");
    expect(CHART_PALETTE.every((color) => color.startsWith("hsl(var(--chart-"))).toBe(
      true,
    );
  });

  test("chartColorAtIndex wraps around the palette", () => {
    expect(chartColorAtIndex(0)).toBe(CHART_PALETTE[0]!);
    expect(chartColorAtIndex(CHART_PALETTE.length)).toBe(CHART_PALETTE[0]!);
    expect(chartColorAtIndex(-1)).toBe(
      CHART_PALETTE[CHART_PALETTE.length - 1]!,
    );
  });


  test("categoryChartColor uses border-strong for unanalyzed spend", () => {
    expect(categoryChartColor(CANNOT_ANALYZE_SLUG, 0)).toBe(
      CANNOT_ANALYZE_CHART_COLOR,
    );
    expect(CANNOT_ANALYZE_CHART_COLOR).toBe("hsl(var(--border-strong))");
  });

  test("categoryChartColor pins interest & fees to chart-7", () => {
    expect(categoryChartColor("interest_fees", 0)).toBe("hsl(var(--chart-7))");
    expect(categoryChartColor("interest_fees", 3)).toBe("hsl(var(--chart-7))");
  });

  test("categoryChartColor uses the palette for normal categories", () => {
    expect(categoryChartColor("travel", 1)).toBe(CHART_PALETTE[1]);
    expect(categoryChartColor("groceries", 9)).toBe(chartColorAtIndex(9));
  });
});

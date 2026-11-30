import { describe, expect, test } from "bun:test";

import { statGridClassName } from "@/components/shared/StatCard";
import {
  segmentedToggleButtonClass,
  segmentedToggleIconClass,
  segmentedToggleLabelClass,
  segmentedToggleRootClass,
} from "@/components/shared/segmented-toggle-styles";
import {
  AutomationsContentSkeleton,
  CreditCardsPageSkeleton,
  OverviewPageSkeleton,
  ReceiptsPageSkeleton,
  RemindersPageSkeleton,
  SettingsPageSkeleton,
  SoaListPageSkeleton,
  SoaPeriodPageSkeleton,
  SoaStatementPageSkeleton,
} from "@/components/shared/skeletons";

describe("shared UI chrome", () => {
  test("stat strip uses the joined Stripe cell pattern", () => {
    expect(statGridClassName).toContain("gap-px");
    expect(statGridClassName).toContain("bg-border");
    expect(statGridClassName).toContain("xl:grid-cols-4");
  });

  test("segmented toggles keep active and idle styles distinct", () => {
    expect(segmentedToggleRootClass).toContain("rounded-sm");
    expect(segmentedToggleButtonClass(true)).toContain("bg-card");
    expect(segmentedToggleButtonClass(true)).toContain("shadow-xs");
    expect(segmentedToggleButtonClass(false)).toContain("text-muted-foreground");
    expect(segmentedToggleIconClass).toContain("size-3.5");
    expect(segmentedToggleLabelClass).toContain("hidden sm:inline");
  });

  test("page skeletons for redesigned surfaces are exportable constructors", () => {
    const skeletons = [
      OverviewPageSkeleton,
      CreditCardsPageSkeleton,
      SoaListPageSkeleton,
      SoaPeriodPageSkeleton,
      SoaStatementPageSkeleton,
      RemindersPageSkeleton,
      ReceiptsPageSkeleton,
      SettingsPageSkeleton,
      AutomationsContentSkeleton,
    ];

    for (const Skeleton of skeletons) {
      expect(typeof Skeleton).toBe("function");
    }
  });
});

import { readFileSync } from "node:fs";
import { join } from "node:path";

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

const SHARED = import.meta.dir;
const WEB_SRC = join(SHARED, "../..");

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

  test("single-action page headers stay inline with the title on mobile", () => {
    const header = readFileSync(
      join(SHARED, "DashboardPageHeader.tsx"),
      "utf8",
    );
    const creditCards = readFileSync(
      join(
        WEB_SRC,
        "features/dashboard/credit-cards/components/CreditCardsPage.tsx",
      ),
      "utf8",
    );
    const receipts = readFileSync(
      join(WEB_SRC, "features/dashboard/receipts/components/ReceiptsPage.tsx"),
      "utf8",
    );
    const soa = readFileSync(
      join(WEB_SRC, "features/dashboard/soa/components/SoaListPage.tsx"),
      "utf8",
    );
    const overview = readFileSync(
      join(WEB_SRC, "features/dashboard/overview/components/OverviewPage.tsx"),
      "utf8",
    );
    const periodSwitcher = readFileSync(
      join(
        WEB_SRC,
        "features/dashboard/overview/components/OverviewPeriodSwitcher.tsx",
      ),
      "utf8",
    );

    expect(header).toContain("inlineActions?: boolean");
    expect(header).toContain(
      '"flex flex-row items-center justify-between gap-3"',
    );

    expect(creditCards).toContain("inlineActions");
    expect(receipts).toContain("inlineActions");
    expect(soa).toContain('title="SOA"');
    expect(soa).toContain("inlineActions");
    expect(soa).toContain("Clean up duplicates");
    expect(soa).toContain("PageActionBar");
    expect(soa).toContain("secondary=");

    expect(overview).not.toContain("inlineActions");
    expect(overview).toContain('role="status"');
    expect(overview).toContain("h-11 w-full");
    expect(overview).toContain("View due dates");
    expect(periodSwitcher).toContain('label={`Previous ${grainNoun}`}');
    expect(periodSwitcher).toContain('label={`Next ${grainNoun}`}');
    expect(periodSwitcher).not.toContain("hidden rounded-l-sm sm:inline-flex");
    expect(periodSwitcher).not.toContain('className="min-h-11 sm:hidden"');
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

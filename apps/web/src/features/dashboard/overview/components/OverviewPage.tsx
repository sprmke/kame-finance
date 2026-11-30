"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { Route } from "next";
import { keepPreviousData } from "@tanstack/react-query";
import { AlertTriangle, ArrowRight } from "lucide-react";

import { DashboardPageHeader } from "@/components/shared/DashboardPageHeader";
import { EmptyState } from "@/components/shared/EmptyState";
import { OverviewContentSkeleton } from "@/components/shared/skeletons";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/config/routes";
import {
  SoaPeriodSpendByCategoryCard,
  SoaPeriodSummaryCard,
} from "@/features/dashboard/soa/components/SoaPeriodOverviewCards";
import { soaPeriodHref } from "@/features/dashboard/soa/lib/soa-period-query";
import { api } from "@/lib/api/client";
import {
  formatOverviewPeriodLabel,
  overviewStatsInput,
  parseOverviewPeriod,
  type OverviewPeriod,
} from "../lib/overview-period";
import { OverviewPeriodMission } from "./OverviewPeriodMission";
import { OverviewPeriodSwitcher } from "./OverviewPeriodSwitcher";

type OverviewPageProps = OverviewPeriod;

export function OverviewPage({ grain, year, month }: OverviewPageProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [period, setPeriod] = useState<OverviewPeriod>({ grain, year, month });

  useEffect(() => {
    setPeriod({ grain, year, month });
  }, [grain, year, month]);

  const { data: stats, isLoading, isFetching, isPlaceholderData, error } =
    api.overview.stats.useQuery(overviewStatsInput(period), {
      placeholderData: keepPreviousData,
    });

  function commit(next: OverviewPeriod) {
    const safe = parseOverviewPeriod({
      grain: next.grain,
      year: String(next.year),
      month: String(next.month),
    });
    setPeriod(safe);
    const input = overviewStatsInput(safe);
    const params = new URLSearchParams();
    if (input) {
      params.set("grain", input.grain);
      params.set("year", String(input.year));
      params.set("month", String(input.month));
    }
    const query = params.toString();
    const href = (query ? `${pathname}?${query}` : pathname) as Route;
    router.replace(href, { scroll: false });
  }

  const label = formatOverviewPeriodLabel(period);
  const showingPeriod = stats?.period ?? null;
  const contentPending = isLoading || isPlaceholderData;

  return (
    <div className="space-y-6">
      <DashboardPageHeader
        title="Overview"
        actions={
          <div className="flex w-full min-w-0 items-center gap-2 sm:w-auto">
            <OverviewPeriodSwitcher
              period={period}
              onChange={commit}
              className="min-w-0 flex-1 sm:flex-none"
            />
            <Button className="h-11 shrink-0 px-4 sm:h-9" asChild>
              <Link href={ROUTES.dashboard.soa}>Run SOA</Link>
            </Button>
          </div>
        }
      />

      {!contentPending && (stats?.missingSoaCount ?? 0) > 0 ? (
        <div
          role="status"
          className="flex flex-col gap-3 rounded-md border border-orange-350/25 bg-tone-orange-bg p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
        >
          <div className="flex min-w-0 gap-3 text-tone-orange-fg">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
            <p className="text-sm leading-relaxed">
              <span className="font-medium">SOA missing.</span>{" "}
              {stats?.missingSoaCount} card
              {stats?.missingSoaCount === 1 ? "" : "s"} past the statement
              date without an SOA. Check email or upload manually.
            </p>
          </div>
          <Button
            variant="outline"
            asChild
            className="h-11 w-full shrink-0 justify-center border-orange-350/40 bg-card text-tone-orange-fg hover:border-orange-350/60 hover:bg-card hover:text-tone-orange-fg sm:h-9 sm:w-auto dark:border-orange-350/45 dark:bg-card/50 dark:text-tone-orange-fg dark:hover:bg-card/70"
          >
            <Link href={ROUTES.dashboard.reminders}>
              View due dates
              <ArrowRight />
            </Link>
          </Button>
        </div>
      ) : null}

      {error && !stats ? (
        <p className="text-sm text-destructive">
          Failed to load dashboard. Please refresh.
        </p>
      ) : contentPending && !showingPeriod ? (
        <OverviewContentSkeleton />
      ) : showingPeriod ? (
        <div className="space-y-4" aria-busy={isFetching}>
          <div className="grid grid-cols-1 items-stretch gap-2 lg:grid-cols-3">
          <div className="min-w-0 lg:col-span-2">
          {isFetching ? (
            <span className="sr-only" aria-live="polite">
              Loading {label}
            </span>
          ) : null}
          <OverviewPeriodMission
            periodLabel={showingPeriod.label}
            soaHref={
              (showingPeriod.id
                ? ROUTES.dashboard.soaPeriod(showingPeriod.id)
                : ROUTES.dashboard.soa) as Route
            }
            paidCardCount={showingPeriod.paidCardCount}
            cardCount={showingPeriod.cardCount}
            totalPaid={showingPeriod.totalPaid}
            outstandingDue={showingPeriod.totalDue}
            grossStatementDue={showingPeriod.grossStatementDue}
            grossMinimumDue={showingPeriod.grossMinimumDue}
            minimumRemaining={showingPeriod.totalMinimum}
            minimumMetCardCount={showingPeriod.minimumMetCardCount}
            nextDueYmd={showingPeriod.nextDueYmd}
            periodCards={showingPeriod.periodCards}
            upcomingDues={stats?.upcomingDues ?? []}
            remindersReady={stats?.reminders.readyCount ?? 0}
            remindersInWindow={stats?.reminders.inWindowCount ?? 0}
            unanalyzedCount={showingPeriod.unanalyzed}
          />
          </div>
          <SoaPeriodSummaryCard
            className="hidden lg:flex"
            totalPaid={showingPeriod.totalPaid}
            outstandingDue={showingPeriod.totalDue}
            grossStatementDue={showingPeriod.grossStatementDue}
            grossMinimumDue={showingPeriod.grossMinimumDue}
            minimumRemaining={showingPeriod.totalMinimum}
            minimumMetCardCount={showingPeriod.minimumMetCardCount}
            cardCount={showingPeriod.cardCount}
            paidCardCount={showingPeriod.paidCardCount}
            nextDueYmd={showingPeriod.nextDueYmd}
            spendTotal={showingPeriod.spendTotal}
            topCategory={showingPeriod.topCategory ?? undefined}
            interestFeesTotal={showingPeriod.interestFeesTotal}
            unanalyzedCount={showingPeriod.unanalyzed}
          />
          </div>

            <SoaPeriodSpendByCategoryCard
              layout="wide"
              rows={showingPeriod.analyzedCategoryRows}
              spendTotal={showingPeriod.spendTotal}
              onSelectCategory={
                showingPeriod.id
                  ? (slug) => {
                      const periodId = showingPeriod.id;
                      if (!periodId) return;
                      router.push(
                        soaPeriodHref(periodId, {
                          tab: "analytics",
                          category: slug,
                        }),
                      );
                    }
                  : undefined
              }
            />
        </div>
      ) : (
        <EmptyState
          title={`No SOA for ${label}`}
          message={
            period.grain === "month" &&
            overviewStatsInput(period) === undefined
              ? "Run SOA to fetch statements and track payments."
              : ""
          }
          action={
            <Button asChild>
              <Link href={ROUTES.dashboard.soa}>Run SOA</Link>
            </Button>
          }
        />
      )}
    </div>
  );
}

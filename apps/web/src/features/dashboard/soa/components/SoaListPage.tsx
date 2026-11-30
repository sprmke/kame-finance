"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CalendarDays,
  CreditCard,
  FileText,
  PhilippinePeso,
  Play,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { DashboardPageHeader } from "@/components/shared/DashboardPageHeader";
import { EmptyState } from "@/components/shared/EmptyState";
import { ListViewToolbar } from "@/components/shared/ListViewToolbar";
import { ViewModeLayout } from "@/components/shared/ViewModeLayout";
import { SoaListContentSkeleton } from "@/components/shared/skeletons";
import { PageActionBar } from "@/components/shared/PageActionBar";
import { StatCard, statGridClassName } from "@/components/shared/StatCard";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/config/routes";
import { api } from "@/lib/api/client";
import { startNavigationProgress } from "@/lib/navigation-progress";
import { usePersistedViewMode } from "@/hooks/use-persisted-view-mode";
import { useListPagination } from "@/lib/hooks/use-list-pagination";
import { formatPhpAmount } from "@/lib/utils/format-money";
import {
  dedupedStatementsMessage,
  deletedStatementsMessage,
} from "@/lib/utils/toast-messages";

import { EditSoaPeriodDialog } from "./EditSoaPeriodDialog";
import { RunSoaDialog } from "./RunSoaDialog";
import { SoaPeriodCard } from "./SoaPeriodCard";
import { SoaPeriodTable, type SoaPeriodRow } from "./SoaPeriodTable";
import { useSoaRunDialog } from "../hooks/use-soa-run-dialog";
import { periodToRunInitial } from "../lib/run-soa-progress";
import { computeSoaListStats } from "../lib/soa-utils";

export function SoaListPage() {
  const router = useRouter();
  const utils = api.useUtils();
  const { data: periods, isLoading } = api.soa.listPeriods.useQuery();
  const { viewMode, setViewMode } = usePersistedViewMode(
    "kame-finance:soa-view-mode",
  );
  const pagination = useListPagination(periods ?? [], 7);

  const listStats = useMemo(
    () => (periods?.length ? computeSoaListStats(periods) : null),
    [periods],
  );

  const [editId, setEditId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const { openRun, runDialogProps } = useSoaRunDialog({
    onRunSuccess: (result) => {
      void utils.soa.listPeriods.invalidate();
      void utils.soa.getPeriod.invalidate();
      void utils.overview.stats.invalidate();
      void utils.reminders.listDue.invalidate();
      if (result.periodId) {
        void utils.soa.getPeriod.prefetch({ periodId: result.periodId });
      }
    },
    onAfterRunComplete: (periodId) => {
      if (periodId) {
        startNavigationProgress();
        router.push(ROUTES.dashboard.soaPeriod(periodId));
      }
    },
  });

  const deletePeriod = api.soa.deletePeriod.useMutation({
    onSuccess: (r) => {
      toast.success(deletedStatementsMessage(r.removed));
      setDeleteId(null);
      void utils.soa.listPeriods.invalidate();
      void utils.overview.stats.invalidate();
    },
    onError: (e) => toast.error(e.message),
  });

  const dedupe = api.soa.dedupe.useMutation({
    onSuccess: (r) => {
      toast.success(dedupedStatementsMessage(r.removed));
      void utils.soa.listPeriods.invalidate();
      void utils.soa.getPeriod.invalidate();
      void utils.reminders.listDue.invalidate();
      void utils.overview.stats.invalidate();
    },
    onError: (e) => toast.error(e.message),
  });

  function openRerun(period: SoaPeriodRow) {
    openRun(periodToRunInitial(period), { rerun: true });
  }

  return (
    <div className="space-y-4">
      <DashboardPageHeader
        title="SOA"
        inlineActions
        actions={
          <PageActionBar
            className="w-auto"
            secondary={
              periods && periods.length > 0
                ? [
                    {
                      id: "clean-duplicates",
                      label: dedupe.isPending
                        ? "Cleaning up…"
                        : "Clean up duplicates",
                      icon: <Sparkles />,
                      disabled: dedupe.isPending,
                      onSelect: () => dedupe.mutate(),
                    },
                  ]
                : undefined
            }
            primary={
              <Button onClick={() => openRun()}>
                <Play className="size-4" />
                Run SOA
              </Button>
            }
          />
        }
      />

      <RunSoaDialog {...runDialogProps} />

      <EditSoaPeriodDialog
        periodId={editId}
        open={!!editId}
        onOpenChange={(open) => !open && setEditId(null)}
      />

      <ConfirmDialog
        open={!!deleteId}
        onOpenChange={(open) => !open && setDeleteId(null)}
        title="Delete SOA period?"
        description="Statements in this date range will be removed."
        confirmLabel="Delete"
        variant="destructive"
        onConfirm={() => {
          if (deleteId) deletePeriod.mutate({ periodId: deleteId });
        }}
      />

      {isLoading ? (
        <SoaListContentSkeleton viewMode={viewMode} />
      ) : !periods?.length ? (
        <EmptyState
          icon={<FileText />}
          title="No SOA runs yet"
          message="Run SOA to fetch and parse credit card statements."
        />
      ) : (
        <>
          {listStats && (
            <div className={statGridClassName}>
              <StatCard
                title="SOA runs"
                value={listStats.runs}
                icon={FileText}
              />
              <StatCard
                title="Statements"
                value={listStats.statements}
                icon={CreditCard}
              />
              <StatCard
                title="Latest total due"
                value={formatPhpAmount(listStats.totalDue)}
                icon={PhilippinePeso}
              />
              <StatCard
                title="Last run"
                value={
                  listStats.lastRunAt
                    ? listStats.lastRunAt.toLocaleDateString("en-PH", {
                        month: "short",
                        day: "numeric",
                      })
                    : "—"
                }
                icon={CalendarDays}
              />
            </div>
          )}

          <ListViewToolbar
            total={pagination.total}
            itemLabel="SOAs"
            page={pagination.page}
            pageCount={pagination.pageCount}
            rangeStart={pagination.rangeStart}
            rangeEnd={pagination.rangeEnd}
            hasMultiplePages={pagination.hasMultiplePages}
            onPageChange={pagination.setPage}
            viewMode={viewMode}
            onViewModeChange={setViewMode}
          />
          <ViewModeLayout
            viewMode={viewMode}
            table={
              <SoaPeriodTable
                periods={pagination.items}
                onRerun={openRerun}
                onEdit={setEditId}
                onDelete={setDeleteId}
              />
            }
            grid={
              <div className="grid auto-rows-fr grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                {pagination.items.map((period) => (
                  <SoaPeriodCard
                    key={period.id}
                    period={period}
                    onRerun={openRerun}
                    onEdit={setEditId}
                    onDelete={setDeleteId}
                  />
                ))}
              </div>
            }
          />
        </>
      )}
    </div>
  );
}

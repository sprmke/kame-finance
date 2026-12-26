"use client";

import { useEffect, useMemo, useState } from "react";
import { Bell } from "lucide-react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { DashboardSection } from "@/components/shared/DashboardSection";
import { EmptyState } from "@/components/shared/EmptyState";
import { ReceiptUploadDialogs } from "@/components/shared/ReceiptUploadDialogs";
import { RemindersContentSkeleton } from "@/components/shared/skeletons";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { StatCard, statGridClassName } from "@/components/shared/StatCard";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils/cn";
import { PaymentReceiptPreview } from "@/features/dashboard/receipts/components/PaymentReceiptPreview";
import type { ReceiptListItem } from "@/features/dashboard/receipts/lib/receipt-utils";
import { api } from "@/lib/api/client";
import type { DueActionType } from "@/lib/due-action-progress";
import { useReceiptUploadFlow } from "@/hooks/use-receipt-upload-flow";
import {
  formatDaysBeforeDue,
  inWindowCountLabel,
} from "@/lib/reminders/reminder-labels";
import { dueMonthPaidSummary, isDueEntrySettled } from "@/lib/soa/due-month";
import { receiptsForStatement } from "@/lib/soa/statement-receipts";

import {
  DueActionProgressDialog,
  type DueActionSettled,
} from "./DueActionProgressDialog";
import { DUE_ROW_GRID, DueEntryCard } from "./DueEntryCard";
import { MarkPaidChoiceDialog } from "./MarkPaidChoiceDialog";
import { ReminderGroupHeader } from "./ReminderGroupHeader";
import { ReminderGroupToggle } from "./ReminderGroupToggle";
import {
  formatDueCardTitle,
  groupDueEntries,
  type DueEntryListItem,
  type ReminderGroupMode,
} from "../lib/reminder-utils";

const GROUP_MODE_KEY = "kame-finance:reminders-group-mode";

export function ReminderDueEntriesPanel() {
  const utils = api.useUtils();
  const [groupMode, setGroupMode] = useState<ReminderGroupMode>("month");
  const [progressOpen, setProgressOpen] = useState(false);
  const [activeProcessId, setActiveProcessId] = useState<string | null>(null);
  const [activeAction, setActiveAction] = useState<DueActionType>("mark_paid");
  const [actionSettled, setActionSettled] = useState<DueActionSettled>(null);
  const [actionErrorMessage, setActionErrorMessage] = useState<string | null>(
    null,
  );
  const [isActionPending, setIsActionPending] = useState(false);
  const [confirmUnpaidEntry, setConfirmUnpaidEntry] =
    useState<DueEntryListItem | null>(null);
  const [markPaidChoiceEntry, setMarkPaidChoiceEntry] =
    useState<DueEntryListItem | null>(null);
  const [paymentReceipts, setPaymentReceipts] = useState<
    ReceiptListItem[] | null
  >(null);

  useEffect(() => {
    const stored = localStorage.getItem(GROUP_MODE_KEY);
    if (stored === "month" || stored === "card") {
      setGroupMode(stored);
    }
  }, []);

  function handleGroupModeChange(mode: ReminderGroupMode) {
    setGroupMode(mode);
    localStorage.setItem(GROUP_MODE_KEY, mode);
  }

  const { data: dues, isLoading } = api.reminders.listDue.useQuery({
    unpaidOnly: false,
  });
  const { data: receipts } = api.receipts.list.useQuery();
  const { data: status } = api.reminders.status.useQuery();
  const { data: integrations } = api.integrations.list.useQuery();

  const connected = useMemo(
    () => new Set(integrations?.map((i) => i.provider) ?? []),
    [integrations],
  );

  const receiptUpload = useReceiptUploadFlow(connected);

  const dueItems = (dues ?? []) as DueEntryListItem[];
  const dueForPaidSummary = useMemo(
    () =>
      dueItems.map((due) => ({
        statementPeriodKey: due.statementPeriodKey,
        paidAt: due.paidAt,
        skippedAt: due.skippedAt,
        totalDue: due.totalDue,
        minimumDue: due.minimumDue,
      })),
    [dueItems],
  );
  const groups = useMemo(
    () => groupDueEntries(dueItems, groupMode),
    [dueItems, groupMode],
  );

  const statusByDueId = useMemo(
    () => new Map(status?.cards.map((c) => [c.dueEntryId, c]) ?? []),
    [status?.cards],
  );

  const receiptsByDueId = useMemo(() => {
    const items = (receipts ?? []) as ReceiptListItem[];
    const dueRows = dueItems.map((due) => ({
      id: due.id,
      issuerId: due.issuerId,
      cardLast4: due.cardLast4,
      dueDateYmd: due.dueDateYmd,
      paidAt: due.paidAt,
      statementPeriodKey: due.statementPeriodKey,
    }));
    const map = new Map<string, ReceiptListItem[]>();

    for (const entry of dueItems) {
      const periodParts = entry.statementPeriodKey.split("-");
      let year = Number(periodParts[0]);
      let month = Number(periodParts[1]);
      if (!year || !month) {
        const dueParts = entry.dueDateYmd.split("-");
        year = Number(dueParts[0]);
        month = Number(dueParts[1]);
      }
      if (!year || !month) continue;
      const linked = receiptsForStatement(
        {
          issuerId: entry.issuerId,
          cardLast4: entry.cardLast4,
          dueDateYmd: entry.dueDateYmd,
          statementMonth: month,
          statementYear: year,
        },
        dueRows,
        items,
      );
      if (linked.length > 0) {
        map.set(entry.id, linked as ReceiptListItem[]);
      }
    }

    return map;
  }, [dueItems, receipts]);

  const unpaidCount = dueItems.filter(
    (d) => !isDueEntrySettled(d) && d.source !== "expected",
  ).length;
  const missingSoaCount = dueItems.filter(
    (d) => d.soaMissing && !d.skippedAt,
  ).length;

  const markPaid = api.reminders.markPaid.useMutation({
    onSuccess: () => {
      setActionSettled("success");
      toast.success("Marked as paid");
      void utils.reminders.listDue.invalidate();
      void utils.reminders.status.invalidate();
      void utils.overview.stats.invalidate();
      setIsActionPending(false);
    },
    onError: (e) => {
      setActionErrorMessage(e.message);
      setActionSettled("error");
      toast.error(e.message);
      setIsActionPending(false);
    },
  });

  const skipMonth = api.reminders.skipMonth.useMutation({
    onSuccess: () => {
      toast.success("Skipped this month");
      void utils.reminders.listDue.invalidate();
      void utils.reminders.status.invalidate();
      void utils.overview.stats.invalidate();
      void utils.creditCards.list.invalidate();
    },
    onError: (e) => {
      toast.error(e.message);
    },
  });

  const unskipMonth = api.reminders.unskipMonth.useMutation({
    onSuccess: () => {
      toast.success("Month reopened");
      void utils.reminders.listDue.invalidate();
      void utils.reminders.status.invalidate();
      void utils.overview.stats.invalidate();
      void utils.creditCards.list.invalidate();
    },
    onError: (e) => {
      toast.error(e.message);
    },
  });

  const markUnpaid = api.reminders.markUnpaid.useMutation({
    onSuccess: () => {
      setActionSettled("success");
      toast.success("Marked as unpaid");
      void utils.reminders.listDue.invalidate();
      void utils.reminders.status.invalidate();
      void utils.receipts.list.invalidate();
      void utils.overview.stats.invalidate();
      setIsActionPending(false);
    },
    onError: (e) => {
      setActionErrorMessage(e.message);
      setActionSettled("error");
      toast.error(e.message);
      setIsActionPending(false);
    },
  });

  function startDueAction(dueEntryId: string, action: DueActionType) {
    const processId = crypto.randomUUID();
    setActiveProcessId(processId);
    setActiveAction(action);
    setActionSettled(null);
    setActionErrorMessage(null);
    setProgressOpen(true);
    setIsActionPending(true);

    if (action === "mark_paid") {
      markPaid.mutate({ dueEntryId, processId });
    } else {
      markUnpaid.mutate({ dueEntryId, processId });
    }
  }

  function handleProgressComplete() {
    setProgressOpen(false);
    setActiveProcessId(null);
    setActionSettled(null);
    setActionErrorMessage(null);
  }

  function handleProgressOpenChange(open: boolean) {
    if (!open && isActionPending) return;
    if (!open && actionSettled === "success") return;
    if (!open) {
      handleProgressComplete();
    } else {
      setProgressOpen(open);
    }
  }

  function handleUploadReceiptChoice() {
    if (!markPaidChoiceEntry) return;
    const dueEntryId = markPaidChoiceEntry.id;
    setMarkPaidChoiceEntry(null);
    receiptUpload.triggerFilePicker(dueEntryId);
  }

  function handleMarkWithoutReceipt() {
    if (!markPaidChoiceEntry) return;
    const dueEntryId = markPaidChoiceEntry.id;
    setMarkPaidChoiceEntry(null);
    startDueAction(dueEntryId, "mark_paid");
  }

  const actionPending =
    isActionPending ||
    markPaid.isPending ||
    markUnpaid.isPending ||
    skipMonth.isPending ||
    unskipMonth.isPending ||
    receiptUpload.isPending;

  return (
    <DashboardSection title="Due dates">
      <input
        ref={receiptUpload.fileRef}
        type="file"
        accept="image/*,application/pdf"
        multiple
        className="hidden"
        onChange={receiptUpload.handleFileInputChange}
      />

      <DueActionProgressDialog
        open={progressOpen}
        onOpenChange={handleProgressOpenChange}
        processId={activeProcessId}
        action={activeAction}
        isPending={actionPending}
        settled={actionSettled}
        errorMessage={actionErrorMessage}
        onComplete={handleProgressComplete}
      />

      <ConfirmDialog
        open={confirmUnpaidEntry !== null}
        onOpenChange={(open) => {
          if (!open) setConfirmUnpaidEntry(null);
        }}
        title="Mark as unpaid?"
        description={
          confirmUnpaidEntry
            ? `${formatDueCardTitle(confirmUnpaidEntry)} will show as unpaid. Reminders may resume.`
            : ""
        }
        confirmLabel="Mark unpaid"
        onConfirm={() => {
          if (!confirmUnpaidEntry) return;
          const dueEntryId = confirmUnpaidEntry.id;
          setConfirmUnpaidEntry(null);
          startDueAction(dueEntryId, "mark_unpaid");
        }}
      />

      <MarkPaidChoiceDialog
        open={markPaidChoiceEntry !== null}
        onOpenChange={(open) => {
          if (!open) setMarkPaidChoiceEntry(null);
        }}
        entry={markPaidChoiceEntry}
        onUploadReceipt={handleUploadReceiptChoice}
        onMarkWithoutReceipt={handleMarkWithoutReceipt}
        disabled={actionPending}
      />

      <PaymentReceiptPreview
        receipts={paymentReceipts}
        onOpenChange={(open) => {
          if (!open) setPaymentReceipts(null);
        }}
      />

      <ReceiptUploadDialogs flow={receiptUpload} />

      {status && !isLoading && dueItems.length > 0 && (
        <div className="space-y-3">
          <div className={statGridClassName}>
            <StatCard title="Entries" value={dueItems.length} />
            <StatCard title="Unpaid" value={unpaidCount} />
            <StatCard
              title="SOA missing"
              value={missingSoaCount}
              className={cn(missingSoaCount > 0 && "[&_.num]:text-tone-orange-fg")}
            />
            <StatCard title="Ready to send" value={status.readyCount} />
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="hidden text-muted-foreground sm:inline">
                Today <span className="num">{status.asOf}</span>
              </span>
              <StatusBadge
                label={`${status.readyCount} ready`}
                variant={status.readyCount > 0 ? "warning" : "muted"}
              />
              <StatusBadge
                label={inWindowCountLabel(status.inWindowCount)}
                variant="muted"
              />
              <StatusBadge
                className="hidden sm:inline-flex"
                label={formatDaysBeforeDue(status.defaultWindowDays)}
                variant="muted"
              />
            </div>
            <ReminderGroupToggle
              value={groupMode}
              onChange={handleGroupModeChange}
              className="w-full shrink-0 sm:w-auto [&>button]:flex-1 sm:[&>button]:flex-none"
            />
          </div>
        </div>
      )}

      {isLoading ? (
        <RemindersContentSkeleton />
      ) : !dueItems.length ? (
        <EmptyState
          icon={<Bell />}
          title="No due entries"
          message="Upcoming card due dates will appear here."
        />
      ) : (
        <div className="space-y-4">
          {groups.map((group) => (
            <Card key={group.key} className="overflow-hidden">
              <ReminderGroupHeader
                label={group.label}
                showPaidSummary={groupMode === "month"}
                paidSummary={
                  groupMode === "month"
                    ? dueMonthPaidSummary(dueForPaidSummary, group.key)
                    : undefined
                }
              />
              <div
                className={cn(
                  "hidden border-b bg-muted/70 px-4 py-2 text-xs font-medium text-muted-foreground",
                  DUE_ROW_GRID,
                )}
                aria-hidden
              >
                <span>Card</span>
                <span>Status</span>
                <span className="text-right">Minimum</span>
                <span className="text-right">Total due</span>
                <span aria-hidden />
              </div>
              <ul className="divide-y">
                {group.items.map((entry) => (
                  <DueEntryCard
                    key={entry.id}
                    entry={entry}
                    reminderStatus={statusByDueId.get(entry.id)}
                    disabled={actionPending}
                    onMarkPaid={() => setMarkPaidChoiceEntry(entry)}
                    onMarkUnpaid={() => setConfirmUnpaidEntry(entry)}
                    onSkip={() => skipMonth.mutate({ dueEntryId: entry.id })}
                    onUnskip={() =>
                      unskipMonth.mutate({ dueEntryId: entry.id })
                    }
                    paymentCount={receiptsByDueId.get(entry.id)?.length ?? 0}
                    onViewPayment={
                      receiptsByDueId.has(entry.id)
                        ? () =>
                            setPaymentReceipts(
                              receiptsByDueId.get(entry.id) ?? null,
                            )
                        : undefined
                    }
                  />
                ))}
              </ul>
            </Card>
          ))}
        </div>
      )}
    </DashboardSection>
  );
}

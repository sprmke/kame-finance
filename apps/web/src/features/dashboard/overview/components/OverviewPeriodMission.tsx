"use client";

import Link from "next/link";
import type { Route } from "next";
import {
  ArrowRight,
  Bell,
  CheckCircle2,
  Circle,
} from "lucide-react";

import { StatusBadge } from "@/components/shared/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ROUTES } from "@/config/routes";
import { formatDueCardTitle } from "@/features/dashboard/reminders/lib/reminder-utils";
import { cn } from "@/lib/utils/cn";
import { formatPhpAmount } from "@/lib/utils/format-money";

type AttentionItem = {
  id: string;
  label: string;
  detail?: string;
  href: Route;
  variant: "warning" | "destructive" | "muted";
};

type OverviewPeriodMissionProps = {
  periodLabel: string;
  soaHref: Route;
  paidCardCount: number;
  cardCount: number;
  totalPaid: number;
  outstandingDue: number;
  grossStatementDue: number;
  grossMinimumDue: number;
  minimumRemaining: number;
  minimumMetCardCount: number;
  nextDueYmd: string | null;
  periodCards: Array<{
    label: string;
    issuerId: string;
    cardLast4: string;
    grossMinimumDue: number;
    minimumRemaining: number;
    minimumMet: boolean;
    markedPaid: boolean;
    outstandingDue: number;
    paidAmount: number;
    statementPeriodKey: string;
  }>;
  upcomingDues: Array<{
    id: string;
    issuerId: string;
    bankLabel: string;
    cardLast4: string;
    cardDisplayLabel: string | null;
    dueDate: string;
    dueDateYmd: string;
    statementPeriodKey: string;
    statementPeriodLabel: string;
    minimumDue: string;
    totalDue: string;
    paidAt: Date | null;
    source: string;
    soaMissing?: boolean;
    daysAway: number;
  }>;
  remindersReady: number;
  remindersInWindow: number;
  unanalyzedCount: number;
  className?: string;
};

function ProgressTrack({
  value,
  variant = "primary",
}: {
  value: number;
  variant?: "primary" | "success" | "warning";
}) {
  const pct = Math.min(100, Math.max(0, value));
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-brand-50 dark:bg-navy-800">
      <div
        className={cn(
          "h-full rounded-full transition-[width] duration-700 ease-stripe",
          variant === "success" && "bg-success",
          variant === "warning" && "bg-gradient-to-r from-orange-350 to-magenta-350",
          variant === "primary" && "bg-gradient-to-r from-brand-500 via-primary to-magenta-350",
        )}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

function Meter({
  label,
  value,
  progress,
  variant,
  hint,
}: {
  label: string;
  value: string;
  progress: number;
  variant: "primary" | "success" | "warning";
  hint: string;
}) {
  return (
    <div className="min-w-0 space-y-2.5">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-[13px] text-muted-foreground">{label}</span>
        <span className="num text-sm font-medium text-foreground">{value}</span>
      </div>
      <ProgressTrack value={progress} variant={variant} />
      <p className="num hidden truncate text-xs text-muted-foreground sm:block">
        {hint}
      </p>
    </div>
  );
}

const ATTENTION_DOT: Record<AttentionItem["variant"], string> = {
  destructive: "bg-ruby-400",
  warning: "bg-lemon-200",
  muted: "bg-neutral-300 dark:bg-navy-500",
};

function formatNextDue(ymd: string | null | undefined): string {
  if (!ymd) return "—";
  return new Date(`${ymd}T00:00:00`).toLocaleDateString("en-PH", {
    month: "short",
    day: "numeric",
  });
}

function formatDaysAway(daysAway: number): string {
  if (daysAway < 0) return `${Math.abs(daysAway)}d overdue`;
  if (daysAway === 0) return "Due today";
  if (daysAway === 1) return "Due tomorrow";
  return `Due in ${daysAway}d`;
}

export function OverviewPeriodMission({
  periodLabel,
  soaHref,
  paidCardCount,
  cardCount,
  totalPaid,
  outstandingDue,
  grossStatementDue,
  grossMinimumDue,
  minimumRemaining,
  minimumMetCardCount,
  nextDueYmd,
  periodCards,
  upcomingDues,
  remindersReady,
  remindersInWindow,
  unanalyzedCount,
  className,
}: OverviewPeriodMissionProps) {
  const statementTotal =
    grossStatementDue > 0 ? grossStatementDue : totalPaid + outstandingDue;
  const paymentProgress =
    statementTotal > 0 ? Math.round((totalPaid / statementTotal) * 100) : 100;
  const minimumCleared = minimumMetCardCount >= cardCount && cardCount > 0;
  const minimumProgress =
    cardCount > 0 ? Math.round((minimumMetCardCount / cardCount) * 100) : 100;
  const cardsBelowMinimum = periodCards.filter(
    (card) => !card.minimumMet && card.grossMinimumDue > 0,
  );
  const cardsComplete = cardCount > 0 && paidCardCount >= cardCount;
  const cardProgress =
    cardCount > 0 ? Math.round((paidCardCount / cardCount) * 100) : 0;

  const attention: AttentionItem[] = [];

  const upcomingDueKeys = new Set(
    upcomingDues.map(
      (due) => `${due.issuerId}:${due.cardLast4}:${due.statementPeriodKey}`,
    ),
  );

  for (const card of cardsBelowMinimum) {
    const key = `${card.issuerId}:${card.cardLast4}:${card.statementPeriodKey}`;
    if (upcomingDueKeys.has(key)) continue;

    attention.push({
      id: `min-${key}`,
      label: card.label,
      detail: card.markedPaid
        ? `Paid ${formatPhpAmount(card.paidAmount)} · min ${formatPhpAmount(card.grossMinimumDue)}`
        : `Min ${formatPhpAmount(card.grossMinimumDue)} · not paid`,
      href: ROUTES.dashboard.reminders,
      variant: card.markedPaid ? "warning" : "destructive",
    });
  }

  for (const due of upcomingDues) {
    const awaitingStatement = due.source === "expected";
    const soaMissing = awaitingStatement && due.soaMissing === true;
    attention.push({
      id: due.id,
      label: formatDueCardTitle(due),
      detail: awaitingStatement
        ? soaMissing
          ? `SOA missing · ${formatDaysAway(due.daysAway)}`
          : `Pending · ${formatDaysAway(due.daysAway)}`
        : `${due.totalDue} · ${formatDaysAway(due.daysAway)}`,
      href: ROUTES.dashboard.reminders,
      variant:
        awaitingStatement && !soaMissing
          ? "muted"
          : due.daysAway < 0
            ? "destructive"
            : due.daysAway <= 3
              ? "warning"
              : "muted",
    });
  }

  if (remindersReady > 0) {
    attention.push({
      id: "reminders-ready",
      label: `${remindersReady} reminder${remindersReady === 1 ? "" : "s"} ready to send`,
      href: ROUTES.dashboard.reminders,
      variant: "warning",
    });
  }

  if (unanalyzedCount > 0) {
    attention.push({
      id: "unanalyzed",
      label: `${unanalyzedCount} uncategorized transaction${unanalyzedCount === 1 ? "" : "s"}`,
      href: soaHref,
      variant: "muted",
    });
  }

  const allClear =
    cardsComplete && outstandingDue <= 0 && attention.length === 0;

  return (
    <Card className={cn("flex h-full flex-col overflow-hidden", className)}>
      <div className="flex flex-1 flex-col gap-6 p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              {allClear ? (
                <CheckCircle2 className="size-4 text-success" />
              ) : (
                <Circle className="size-4 text-primary" />
              )}
              <h2 className="text-title text-foreground">
                {allClear ? "All caught up" : periodLabel}
              </h2>
              {cardsComplete && !allClear ? (
                <StatusBadge label="Cards paid" variant="success" />
              ) : null}
            </div>
            <p className="text-sm text-muted-foreground">
              {allClear
                ? `${periodLabel} — every card is paid`
                : nextDueYmd
                  ? `Next due ${formatNextDue(nextDueYmd)}`
                  : null}
            </p>
          </div>
          <Button variant="outline" size="sm" asChild>
            <Link href={soaHref}>
              View SOA
              <ArrowRight />
            </Link>
          </Button>
        </div>

        <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr] lg:items-end">
          <div className="min-w-0">
            <p className="text-[13px] text-muted-foreground">Outstanding</p>
            <p className="num mt-1 break-words text-[40px] font-light leading-none tracking-[-0.03em] text-foreground sm:text-[48px]">
              {formatPhpAmount(outstandingDue)}
            </p>
            <div className="mt-5 space-y-2">
              <div className="flex items-baseline justify-between gap-2 text-[13px]">
                <span className="text-muted-foreground">Paid vs statement</span>
                <span className="num font-medium text-foreground">
                  {paymentProgress}%
                </span>
              </div>
              <ProgressTrack
                value={paymentProgress}
                variant={paymentProgress >= 100 ? "success" : "primary"}
              />
              <p className="num hidden text-xs text-muted-foreground sm:block">
                {formatPhpAmount(totalPaid)} paid ·{" "}
                {formatPhpAmount(outstandingDue)} outstanding
              </p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-5 lg:gap-6">
            <Meter
              label="Minimum met"
              value={minimumCleared ? "All" : `${minimumMetCardCount}/${cardCount}`}
              progress={minimumProgress}
              variant={minimumCleared ? "success" : "warning"}
              hint={
                minimumCleared
                  ? `Sum of mins ${formatPhpAmount(grossMinimumDue)}`
                  : cardsBelowMinimum.length === 1
                    ? `${cardsBelowMinimum[0]!.label} · min ${formatPhpAmount(cardsBelowMinimum[0]!.minimumRemaining || cardsBelowMinimum[0]!.grossMinimumDue)}`
                    : `${cardsBelowMinimum.length} cards below minimum`
              }
            />
            <Meter
              label="Cards"
              value={`${paidCardCount}/${cardCount}`}
              progress={cardProgress}
              variant={cardsComplete ? "success" : "primary"}
              hint={
                cardsComplete
                  ? "All cards marked paid"
                  : `${cardCount - paidCardCount} card${cardCount - paidCardCount === 1 ? "" : "s"} unpaid`
              }
            />
          </div>
        </div>
      </div>

      {attention.length > 0 ? (
        <div className="mt-auto border-t">
          <div className="flex items-center justify-between bg-muted/70 px-5 py-2.5 sm:px-6">
            <p className="text-eyebrow uppercase text-quiet">Needs attention</p>
            <span className="num text-xs text-muted-foreground">
              {attention.length}
            </span>
          </div>
          <ul className="divide-y">
            {attention.map((item) => (
              <li key={item.id}>
                <Link
                  href={item.href}
                  className="group flex min-h-12 items-center justify-between gap-3 px-5 py-2.5 transition-colors duration-150 hover:bg-muted/60 sm:px-6"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className={cn(
                        "size-2 shrink-0 rounded-full",
                        ATTENTION_DOT[item.variant],
                      )}
                      aria-hidden
                    />
                    <div className="min-w-0 sm:flex sm:items-baseline sm:gap-3">
                      <p className="truncate text-sm font-medium text-foreground">
                        {item.label}
                      </p>
                      {item.detail ? (
                        <p className="num truncate text-xs text-muted-foreground sm:text-[13px]">
                          {item.detail}
                        </p>
                      ) : null}
                    </div>
                  </div>
                  <ArrowRight className="size-3.5 shrink-0 text-quiet transition-transform duration-240 ease-stripe group-hover:translate-x-0.5 group-hover:text-primary" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ) : remindersInWindow > 0 ? (
        <div className="mt-auto flex items-center gap-2 border-t px-5 py-3 text-sm text-muted-foreground sm:px-6">
          <Bell className="size-4 shrink-0" />
          <span>
            {remindersInWindow} card
            {remindersInWindow === 1 ? "" : "s"} in reminder window
          </span>
        </div>
      ) : null}
    </Card>
  );
}

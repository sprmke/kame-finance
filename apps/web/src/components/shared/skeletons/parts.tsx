import { Sparkles } from "lucide-react";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { SettingsCard } from "@/components/shared/SettingsCard";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { tableCardClassName } from "@/components/shared/TableCard";
import { statGridClassName } from "@/components/shared/StatCard";
import { cn } from "@/lib/utils/cn";

type SkeletonShellProps = {
  className?: string;
  children: React.ReactNode;
  label?: string;
};

export function SkeletonShell({
  className,
  children,
  label = "Loading content",
}: SkeletonShellProps) {
  return (
    <div
      className={className}
      aria-busy="true"
      aria-live="polite"
      role="status"
    >
      <span className="sr-only">{label}</span>
      {children}
    </div>
  );
}

/** Muted bar for skeleton bars placed on top of muted/segmented surfaces. */
function ToggleBar({ className }: { className?: string }) {
  return (
    <Skeleton className={cn("h-4 bg-muted-foreground/20", className)} />
  );
}

/* -------------------------------------------------------------------------- */
/* Header + actions                                                           */
/* -------------------------------------------------------------------------- */

export function SkeletonPageActions({ count = 1 }: { count?: number }) {
  return (
    <div className="flex min-w-0 flex-wrap items-center justify-end gap-2">
      {Array.from({ length: count }).map((_, i) => (
        <Skeleton
          key={i}
          className={cn(
            "h-11 shrink-0 rounded-md lg:h-9",
            i === 0 ? "w-28" : "w-24",
          )}
        />
      ))}
    </div>
  );
}

/**
 * Mirrors `PageActionBar`: secondary actions are inline from `lg`, and collapse
 * into the “More actions” icon button below it. The primary action is always
 * visible and is 44px tall on mobile, 36px from `lg`.
 */
export function PageActionBarSkeleton({
  secondaryCount = 0,
  primaryWidth = "w-28",
}: {
  secondaryCount?: number;
  primaryWidth?: string;
}) {
  return (
    <div className="flex w-full min-w-0 items-center justify-end gap-2 sm:w-auto">
      {secondaryCount > 0 ? (
        <>
          <div className="hidden items-center gap-1.5 lg:flex">
            {Array.from({ length: secondaryCount }).map((_, i) => (
              <Skeleton
                key={i}
                className={cn("h-9 rounded-md", i % 2 === 0 ? "w-32" : "w-28")}
              />
            ))}
          </div>
          <Skeleton className="h-11 w-11 shrink-0 rounded-md lg:hidden" />
        </>
      ) : null}
      <Skeleton
        className={cn("h-11 shrink-0 rounded-md lg:h-9", primaryWidth)}
      />
    </div>
  );
}

/** Overview header: period switcher (prev / label / next) + Run SOA. */
export function OverviewHeaderActionsSkeleton() {
  return (
    <div className="flex w-full min-w-0 items-center gap-2 sm:w-auto">
      <div className="flex min-w-0 flex-1 items-stretch sm:flex-none">
        <Skeleton className="h-11 w-11 shrink-0 rounded-l-sm sm:h-9 sm:w-9" />
        <Skeleton className="h-11 min-w-0 flex-1 rounded-none sm:h-9 sm:w-[9.5rem] sm:flex-none" />
        <Skeleton className="h-11 w-11 shrink-0 rounded-r-sm sm:h-9 sm:w-9" />
      </div>
      <Skeleton className="h-11 w-[5.75rem] shrink-0 rounded-md sm:h-9" />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Stat cards                                                                 */
/* -------------------------------------------------------------------------- */

export function StatCardSkeleton({ title }: { title?: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-2 bg-card px-4 py-4 sm:px-5">
      {title ? (
        <p className="truncate text-[13px] text-muted-foreground">{title}</p>
      ) : (
        <Skeleton className="h-4 w-20 sm:w-24" />
      )}
      <Skeleton className="h-7 w-24 sm:w-28" />
    </div>
  );
}

export function StatCardsRowSkeleton({
  count = 4,
  titles,
}: {
  count?: number;
  titles?: string[];
}) {
  return (
    <div className={statGridClassName}>
      {Array.from({ length: count }).map((_, i) => (
        <StatCardSkeleton key={i} title={titles?.[i]} />
      ))}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Toolbars + toggles                                                         */
/* -------------------------------------------------------------------------- */

/**
 * Mirrors the segmented control used by `ViewToggle`, `ReceiptGroupToggle`, and
 * `ReminderGroupToggle` (two icon+label buttons inside a bordered muted pill).
 */
export function SegmentedToggleSkeleton({
  count = 2,
  className,
}: {
  count?: number;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "inline-flex max-w-full items-center gap-0.5 overflow-x-auto rounded-sm border bg-muted p-0.5",
        className,
      )}
    >
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className={cn(
            "inline-flex h-8 flex-1 shrink-0 items-center justify-center gap-1.5 rounded-xs px-2.5 sm:flex-none sm:px-3",
            i === 0 && "bg-background shadow-xs",
          )}
        >
          <ToggleBar className="size-3.5 rounded-xs" />
          <ToggleBar className="hidden h-3 w-10 sm:block" />
        </div>
      ))}
    </div>
  );
}

/** Kept for callers that only need the two-option month/card toggle. */
export function GroupToggleSkeleton({ className }: { className?: string }) {
  return <SegmentedToggleSkeleton count={2} className={className} />;
}

/**
 * Mirrors `ListViewToolbar`: count on the left, view toggle on the right which
 * is hidden below `md` (mobile always renders cards).
 */
export function ListViewToolbarSkeleton() {
  return (
    <div className="flex items-center justify-between gap-2">
      <div className="flex flex-wrap items-center gap-3">
        <Skeleton className="h-5 w-20" />
      </div>
      <div className="hidden md:block">
        <SegmentedToggleSkeleton count={2} />
      </div>
    </div>
  );
}

/**
 * Mirrors the receipts/reminders toolbar: count on top on phones and the
 * month/card toggle full width until `sm`.
 */
export function GroupedListToolbarSkeleton({
  toggleCount = 2,
}: {
  toggleCount?: number;
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <Skeleton className="h-5 w-24" />
      <SegmentedToggleSkeleton
        count={toggleCount}
        className="w-full shrink-0 sm:w-auto"
      />
    </div>
  );
}

/** @deprecated Prefer `GroupedListToolbarSkeleton` or `ListViewToolbarSkeleton`. */
export function ListCountToolbarSkeleton() {
  return <GroupedListToolbarSkeleton />;
}

/** Mirrors the reminders “Due dates” stat strip and filter row. */
export function DueDatesSummarySkeleton() {
  return (
    <div className="space-y-3">
      <StatCardsRowSkeleton
        titles={["Entries", "Unpaid", "SOA missing", "Ready to send"]}
      />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <Skeleton className="hidden h-4 w-28 sm:block" />
          <Skeleton className="h-5 w-16 rounded-xs" />
          <Skeleton className="h-5 w-20 rounded-xs" />
          <Skeleton className="hidden h-5 w-24 rounded-xs sm:block" />
        </div>
        <SegmentedToggleSkeleton className="w-full shrink-0 sm:w-auto" />
      </div>
    </div>
  );
}

export const StatusBarSkeleton = DueDatesSummarySkeleton;

/* -------------------------------------------------------------------------- */
/* Overview                                                                   */
/* -------------------------------------------------------------------------- */

function OverviewMetricSkeleton({
  label,
  valueWidth = "w-10",
}: {
  label: string;
  valueWidth?: string;
}) {
  return (
    <div className="min-w-0 space-y-2.5">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-[13px] text-muted-foreground">{label}</span>
        <Skeleton className={cn("h-4 shrink-0", valueWidth)} />
      </div>
      <Skeleton className="h-1.5 w-full rounded-full" />
      <Skeleton className="hidden h-3 w-full max-w-[11rem] sm:block" />
    </div>
  );
}

export function OverviewPeriodMissionSkeleton() {
  return (
    <Card className="overflow-hidden">
      <div className="flex flex-col gap-6 p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 space-y-2">
            <div className="flex items-center gap-2">
              <Skeleton className="size-4 shrink-0 rounded-full" />
              <Skeleton className="h-5 w-36" />
            </div>
            <Skeleton className="h-4 w-28" />
          </div>
          <Skeleton className="h-8 w-24 shrink-0 rounded-sm" />
        </div>

        <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr] lg:items-end">
          <div className="min-w-0">
            <p className="text-[13px] text-muted-foreground">Outstanding</p>
            <Skeleton className="mt-1 h-10 w-56 sm:h-12" />
            <div className="mt-5 space-y-2">
              <div className="flex items-baseline justify-between gap-2 text-[13px]">
                <span className="text-muted-foreground">Paid vs statement</span>
                <Skeleton className="h-4 w-8" />
              </div>
              <Skeleton className="h-1.5 w-full rounded-full" />
              <Skeleton className="hidden h-3 w-52 sm:block" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-5 lg:gap-6">
            <OverviewMetricSkeleton label="Minimum met" valueWidth="w-10" />
            <OverviewMetricSkeleton label="Cards" valueWidth="w-8" />
          </div>
        </div>
      </div>

      <div className="border-t">
        <div className="flex items-center justify-between bg-muted/70 px-5 py-2.5 sm:px-6">
          <p className="text-eyebrow uppercase text-quiet">Needs attention</p>
          <Skeleton className="h-3 w-3" />
        </div>
        <ul className="divide-y">
          {Array.from({ length: 3 }).map((_, i) => (
            <li
              key={i}
              className="flex min-h-12 items-center justify-between gap-3 px-5 py-2.5 sm:px-6"
            >
              <div className="flex min-w-0 items-center gap-3">
                <Skeleton className="size-2 shrink-0 rounded-full" />
                <Skeleton className="h-4 w-32" />
                <Skeleton className="hidden h-3 w-28 sm:block" />
              </div>
              <Skeleton className="size-3.5 shrink-0" />
            </li>
          ))}
        </ul>
      </div>
    </Card>
  );
}

export function CategoryDonutSkeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "relative mx-auto flex h-44 w-full max-w-xs items-center justify-center sm:h-56 lg:h-64",
        className,
      )}
    >
      <div className="aspect-square h-[86%] rounded-full border-[18px] border-muted sm:border-[22px] dark:border-navy-800" />
      <div className="absolute flex flex-col items-center gap-1.5">
        <Skeleton className="h-2.5 w-12" />
        <Skeleton className="h-5 w-20" />
      </div>
    </div>
  );
}

function CategoryLegendSkeleton({ items = 5 }: { items?: number }) {
  return (
    <ul className="mt-4 flex flex-wrap justify-center gap-x-2 gap-y-2">
      {Array.from({ length: items }).map((_, i) => (
        <li key={i} className="inline-flex items-center gap-1.5 px-2 py-1.5">
          <Skeleton className="size-2 shrink-0 rounded-full" />
          <Skeleton className={cn("h-3", i % 3 === 0 ? "w-16" : "w-12")} />
        </li>
      ))}
    </ul>
  );
}

function CategoryLegendListSkeleton({ items = 5 }: { items?: number }) {
  return (
    <ul className="divide-y">
      {Array.from({ length: items }).map((_, i) => (
        <li key={i} className="flex items-center gap-3 py-2.5">
          <Skeleton className="size-2 shrink-0 rounded-full" />
          <Skeleton className={cn("h-4", i % 2 === 0 ? "w-28" : "w-20")} />
          <Skeleton className="ml-auto hidden h-1 w-24 rounded-full sm:block" />
          <Skeleton className="h-3 w-8" />
          <Skeleton className="h-4 w-16" />
        </li>
      ))}
    </ul>
  );
}

/** Mirrors `SoaPeriodSpendByCategoryCard` with the real card title. */
export function SpendByCategoryCardSkeleton({
  className,
  title = "Spend by category",
  layout = "stacked",
}: {
  className?: string;
  title?: string;
  layout?: "stacked" | "wide";
}) {
  const wide = layout === "wide";
  return (
    <Card className={className}>
      <CardHeader className="flex-row items-baseline justify-between space-y-0 pb-2">
        <CardTitle>{title}</CardTitle>
        {wide ? <Skeleton className="h-4 w-20" /> : null}
      </CardHeader>
      <CardContent
        className={
          wide
            ? "grid gap-6 md:grid-cols-[minmax(0,260px)_1fr] md:items-center"
            : undefined
        }
      >
        <CategoryDonutSkeleton />
        {wide ? <CategoryLegendListSkeleton /> : <CategoryLegendSkeleton />}
      </CardContent>
    </Card>
  );
}

function SummaryRowSkeleton() {
  return (
    <div className="flex items-baseline justify-between gap-4 py-1.5">
      <Skeleton className="h-4 w-20" />
      <Skeleton className="h-4 w-16" />
    </div>
  );
}

/** Mirrors `SoaPeriodSummaryCard`. */
export function PeriodSummaryCardSkeleton({
  className,
  title = "Period summary",
}: {
  className?: string;
  title?: string;
}) {
  return (
    <Card className={className}>
      <CardHeader className="pb-2">
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent className="text-sm">
        <SummaryRowSkeleton />
        <SummaryRowSkeleton />
        <SummaryRowSkeleton />
        <SummaryRowSkeleton />
        <div className="hidden sm:block">
          <div className="my-2 border-t" />
          <SummaryRowSkeleton />
          <SummaryRowSkeleton />
          <SummaryRowSkeleton />
          <SummaryRowSkeleton />
          <SummaryRowSkeleton />
        </div>
      </CardContent>
    </Card>
  );
}

export function OverviewListCardSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <Card>
      <CardHeader>
        <Skeleton className="h-5 w-36" />
        <Skeleton className="mt-2 h-3 w-44" />
      </CardHeader>
      <CardContent className="space-y-3">
        {Array.from({ length: rows }).map((_, i) => (
          <div
            key={i}
            className="flex items-center justify-between rounded-md border border-border bg-muted px-3 py-2"
          >
            <div className="space-y-1.5">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-3 w-40" />
            </div>
            <Skeleton className="h-5 w-14 rounded-full" />
          </div>
        ))}
        <Skeleton className="h-8 w-full rounded-md" />
      </CardContent>
    </Card>
  );
}

export function QuickActionCardSkeleton() {
  return (
    <Card className="h-full border-border">
      <CardHeader className="pb-2">
        <Skeleton className="h-4 w-20" />
        <Skeleton className="mt-2 h-3 w-32" />
      </CardHeader>
    </Card>
  );
}

/* -------------------------------------------------------------------------- */
/* Due entries                                                                */
/* -------------------------------------------------------------------------- */

/** Kept in sync with `DUE_ROW_GRID` in the reminders feature. */
const DUE_ROW_GRID_SKELETON =
  "md:grid md:grid-cols-[minmax(0,1.5fr)_minmax(0,1.3fr)_7.5rem_7.5rem_auto] md:items-center md:gap-4";

export function DueEntryCardSkeleton() {
  return (
    <li className={cn("flex flex-col gap-3 px-4 py-3.5", DUE_ROW_GRID_SKELETON)}>
      <div className="flex min-w-0 items-center gap-3">
        <Skeleton className="h-6 w-9 shrink-0 rounded-[3px]" />
        <div className="min-w-0 flex-1 space-y-1.5">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-3 w-24" />
        </div>
      </div>
      <div className="flex flex-col items-start gap-1.5">
        <Skeleton className="h-5 w-16 rounded-xs" />
        <Skeleton className="h-3 w-28" />
      </div>
      <div className="grid grid-cols-2 gap-3 md:contents">
        <Skeleton className="h-4 w-16 md:ml-auto" />
        <Skeleton className="h-4 w-20 md:ml-auto" />
      </div>
      <div className="flex items-center gap-2 md:justify-end">
        <Skeleton className="size-11 rounded-sm md:size-8" />
        <Skeleton className="h-11 flex-1 rounded-sm md:h-8 md:w-[7.5rem] md:flex-none" />
      </div>
    </li>
  );
}

/** One reminders group card: header, column labels and due rows. */
export function DueEntryGridSkeleton({ count = 4 }: { count?: number }) {
  return (
    <Card className="overflow-hidden">
      <ReminderGroupHeaderSkeleton />
      <div
        className={cn(
          "hidden border-b bg-muted/70 px-4 py-2 text-xs font-medium text-muted-foreground",
          DUE_ROW_GRID_SKELETON,
        )}
        aria-hidden
      >
        <span>Card</span>
        <span>Status</span>
        <span className="text-right">Minimum</span>
        <span className="text-right">Total due</span>
        <span className="w-[calc(7.5rem+2.5rem)]" />
      </div>
      <ul className="divide-y">
        {Array.from({ length: count }).map((_, i) => (
          <DueEntryCardSkeleton key={i} />
        ))}
      </ul>
    </Card>
  );
}

export function ReminderGroupHeaderSkeleton() {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b px-4 py-3">
      <Skeleton className="h-5 w-28" />
      <div className="flex items-center gap-3">
        <Skeleton className="hidden h-1 w-24 rounded-full sm:block" />
        <Skeleton className="h-4 w-16" />
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Automations                                                                */
/* -------------------------------------------------------------------------- */

export function AutomationCardSkeleton() {
  return (
    <Card className="flex flex-col overflow-hidden">
      <div className="flex items-start justify-between gap-4 p-5 pb-4">
        <div className="flex min-w-0 items-start gap-3">
          <Skeleton className="size-9 shrink-0 rounded-sm" />
          <div className="min-w-0 space-y-1.5">
            <div className="flex items-center gap-2">
              <Skeleton className="h-5 w-36" />
              <Skeleton className="h-5 w-14 rounded-xs" />
            </div>
            <Skeleton className="h-4 w-28" />
          </div>
        </div>
        <Skeleton className="mt-1.5 h-5 w-9 shrink-0 rounded-full" />
      </div>
      <div className="flex-1 px-5 pb-5">
        <div className="divide-y rounded-sm border">
          {["Schedule", "Next run", "Last run"].map((label) => (
            <div
              key={label}
              className="flex items-baseline justify-between gap-4 px-3 py-2 text-sm"
            >
              <span className="text-muted-foreground">{label}</span>
              <Skeleton className="h-4 w-28" />
            </div>
          ))}
        </div>
      </div>
      <div className="flex items-center gap-1 border-t bg-muted/50 px-3 py-2.5">
        <Skeleton className="h-11 w-16 rounded-sm sm:h-8" />
        <Skeleton className="h-11 w-20 rounded-sm sm:h-8" />
        <Skeleton className="ml-auto h-11 w-24 rounded-sm sm:h-8" />
      </div>
    </Card>
  );
}

/* -------------------------------------------------------------------------- */
/* Receipts                                                                   */
/* -------------------------------------------------------------------------- */

export function ReceiptCardSkeleton() {
  return (
    <Card className="relative overflow-hidden">
      <Skeleton className="absolute right-2 top-2 z-10 size-11 rounded-sm sm:size-8" />
      <div className="flex min-h-[8rem] items-stretch">
        <div className="relative w-[5.5rem] shrink-0 sm:w-24">
          <Skeleton className="absolute inset-y-3 left-3 right-0 rounded-sm" />
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-2 p-3 pr-12">
          <div className="min-w-0 space-y-1">
            <Skeleton className="h-4 w-4/5" />
            <Skeleton className="h-3 w-1/2" />
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <Skeleton className="h-5 w-14 rounded-xs" />
            <Skeleton className="h-5 w-16 rounded-xs" />
          </div>
          <div className="mt-auto space-y-1">
            <Skeleton className="h-5 w-28" />
            <Skeleton className="h-3 w-20" />
          </div>
        </div>
      </div>
    </Card>
  );
}

/** Mirrors `ReceiptSlotPlaceholder` (the per-card placeholder in the board). */
export function ReceiptSlotSkeleton() {
  return (
    <Card className="relative flex flex-col overflow-hidden">
      <Skeleton className="absolute right-2 top-2 z-10 size-11 rounded-sm sm:size-8" />
      <div className="flex min-h-[8rem] items-stretch">
        <div className="flex w-[5.5rem] shrink-0 p-3 pr-0 sm:w-24">
          <div className="flex w-full flex-col items-center justify-center gap-1.5 rounded-sm border border-dashed border-border-strong bg-muted/50 px-1">
            <Skeleton className="size-5 rounded-xs" />
            <Skeleton className="h-2.5 w-12" />
          </div>
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-2.5 p-3 pr-12">
          <div className="flex min-w-0 items-center gap-2.5">
            <Skeleton className="h-5 w-7 shrink-0 rounded-[3px]" />
            <div className="min-w-0 flex-1 space-y-1">
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-3 w-16" />
            </div>
          </div>
          <div className="mt-auto space-y-1.5">
            <Skeleton className="h-5 w-24" />
            <Skeleton className="h-3 w-36" />
          </div>
        </div>
      </div>
      <div className="mt-auto flex gap-2 border-t bg-muted/50 p-2.5">
        <Skeleton className="h-11 flex-1 rounded-sm sm:h-8" />
        <Skeleton className="h-11 flex-1 rounded-sm sm:h-8" />
      </div>
    </Card>
  );
}

export function ReceiptGridSkeleton({
  count = 4,
  variant = "slot",
}: {
  count?: number;
  variant?: "slot" | "receipt";
}) {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 2xl:grid-cols-3">
      {Array.from({ length: count }).map((_, i) =>
        variant === "receipt" ? (
          <ReceiptCardSkeleton key={i} />
        ) : (
          <ReceiptSlotSkeleton key={i} />
        ),
      )}
    </div>
  );
}

export function ReceiptGroupHeaderSkeleton() {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b pb-3">
      <Skeleton className="h-5 w-32" />
      <div className="flex items-center gap-3">
        <Skeleton className="hidden h-1 w-24 rounded-full sm:block" />
        <Skeleton className="h-4 w-16" />
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Credit cards                                                               */
/* -------------------------------------------------------------------------- */

export function CreditCardCardSkeleton() {
  return (
    <Card className="flex flex-col overflow-hidden">
      <div className="p-3 pb-0">
        <Skeleton className="aspect-[1.9] w-full rounded-lg" />
      </div>
      <div className="flex flex-wrap items-center gap-1.5 px-4 pt-3">
        <Skeleton className="h-5 w-14 rounded-xs" />
        <Skeleton className="h-5 w-20 rounded-xs" />
      </div>
      <div className="flex-1 divide-y px-4 py-2 text-sm">
        {["Billing", "Reminders", "Gmail"].map((label, i) => (
          <div
            key={label}
            className={cn(
              "items-baseline justify-between gap-4 py-2",
              i === 2 ? "hidden sm:flex" : "flex",
            )}
          >
            <span className="text-muted-foreground">{label}</span>
            <Skeleton className="h-4 w-28" />
          </div>
        ))}
      </div>
      <div className="hidden border-t bg-muted/50 px-4 py-2.5 sm:block">
        <Skeleton className="h-8 w-24 rounded-sm" />
      </div>
    </Card>
  );
}

export function CreditCardGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
      {Array.from({ length: count }).map((_, i) => (
        <CreditCardCardSkeleton key={i} />
      ))}
    </div>
  );
}

export function CreditCardsTableSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div className={tableCardClassName}>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Card</TableHead>
            <TableHead>Bank</TableHead>
            <TableHead>Last 4</TableHead>
            <TableHead className="hidden lg:table-cell">Gmail</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Billing</TableHead>
            <TableHead>Reminders</TableHead>
            <TableHead className="w-[52px]" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {Array.from({ length: rows }).map((_, row) => (
            <TableRow key={row}>
              <TableCell>
                <Skeleton className="h-4 w-28" />
              </TableCell>
              <TableCell>
                <Skeleton className="h-4 w-20" />
              </TableCell>
              <TableCell>
                <Skeleton className="h-4 w-16" />
              </TableCell>
              <TableCell className="hidden lg:table-cell">
                <Skeleton className="h-4 w-32" />
              </TableCell>
              <TableCell>
                <div className="flex flex-wrap gap-1.5">
                  <Skeleton className="h-5 w-14 rounded-full" />
                </div>
              </TableCell>
              <TableCell>
                <Skeleton className="h-4 w-24" />
              </TableCell>
              <TableCell>
                <Skeleton className="h-4 w-24" />
              </TableCell>
              <TableCell>
                <Skeleton className="h-8 w-8 rounded-md" />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* SOA periods                                                                */
/* -------------------------------------------------------------------------- */

export function SoaPeriodCardSkeleton() {
  return (
    <Card className="relative flex h-full flex-col overflow-hidden">
      <Skeleton className="absolute right-3 top-3 z-10 size-8 rounded-sm" />
      <CardHeader className="space-y-0 pb-3 pr-12 pt-4">
        <Skeleton className="mb-3 size-8 rounded-sm" />
        <div className="flex min-h-10 flex-col justify-center gap-1.5">
          <Skeleton className="h-4 w-4/5" />
        </div>
        <Skeleton className="mt-1 h-4 w-28" />
        <div className="mt-2 flex min-h-[22px] flex-wrap items-center gap-1.5">
          <Skeleton className="h-5 w-14 rounded-xs" />
          <Skeleton className="h-5 w-16 rounded-xs" />
        </div>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col gap-3 pt-0">
        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-sm border bg-border">
          {["Total due", "Next due"].map((label) => (
            <div key={label} className="min-w-0 bg-card px-3 py-2">
              <p className="text-xs text-muted-foreground">{label}</p>
              <Skeleton className="mt-1 h-5 w-20" />
            </div>
          ))}
        </div>
        <div className="flex min-h-[22px] flex-wrap items-center gap-1.5">
          <Skeleton className="h-5 w-16 rounded-xs" />
          <Skeleton className="h-5 w-12 rounded-xs" />
        </div>
        <Skeleton className="h-4 w-28" />
        <Skeleton className="mt-auto h-9 w-full rounded-sm" />
      </CardContent>
    </Card>
  );
}

export function SoaPeriodGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 auto-rows-fr gap-4 md:grid-cols-2 xl:grid-cols-3">
      {Array.from({ length: count }).map((_, i) => (
        <SoaPeriodCardSkeleton key={i} />
      ))}
    </div>
  );
}

export function SoaPeriodTableSkeleton({ rows = 7 }: { rows?: number }) {
  return (
    <div className={tableCardClassName}>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Period</TableHead>
            <TableHead>Type</TableHead>
            <TableHead className="text-right">Cards</TableHead>
            <TableHead className="text-right">Outstanding</TableHead>
            <TableHead>Next due</TableHead>
            <TableHead>Channels</TableHead>
            <TableHead>Last run</TableHead>
            <TableHead className="w-[52px]" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {Array.from({ length: rows }).map((_, row) => (
            <TableRow key={row}>
              <TableCell className="font-medium">
                <div className="min-w-0 space-y-1">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-3 w-24" />
                </div>
              </TableCell>
              <TableCell>
                <Skeleton className="h-5 w-16 rounded-full" />
              </TableCell>
              <TableCell>
                <Skeleton className="ml-auto h-4 w-6" />
              </TableCell>
              <TableCell>
                <Skeleton className="ml-auto h-4 w-20" />
              </TableCell>
              <TableCell>
                <Skeleton className="h-4 w-14" />
              </TableCell>
              <TableCell>
                <div className="flex flex-wrap gap-1">
                  <Skeleton className="h-5 w-10 rounded-full" />
                  <Skeleton className="h-5 w-12 rounded-full" />
                </div>
              </TableCell>
              <TableCell>
                <Skeleton className="h-4 w-28" />
              </TableCell>
              <TableCell>
                <Skeleton className="h-8 w-8 rounded-md" />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* SOA statements                                                             */
/* -------------------------------------------------------------------------- */

export function SoaStatementCardSkeleton() {
  return (
    <Card className="flex flex-col overflow-hidden">
      <div className="flex items-center gap-3 border-b px-4 py-3">
        <Skeleton className="h-6 w-9 shrink-0 rounded-[3px]" />
        <div className="min-w-0 flex-1 space-y-1.5">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-3 w-16" />
        </div>
        <Skeleton className="h-5 w-16 rounded-xs" />
      </div>
      <div className="flex-1 space-y-4 p-4">
        <div>
          <p className="text-sm text-muted-foreground">Total due</p>
          <Skeleton className="mt-1 h-7 w-32" />
        </div>
        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-sm border bg-border text-sm">
          {["Minimum", "Due"].map((label) => (
            <div key={label} className="bg-card px-3 py-2">
              <p className="text-xs text-muted-foreground">{label}</p>
              <Skeleton className="mt-1 h-4 w-20" />
            </div>
          ))}
        </div>
        <Skeleton className="h-9 w-full rounded-sm" />
      </div>
      <div className="flex flex-wrap gap-2 border-t bg-muted/50 px-4 py-3">
        <Skeleton className="h-11 w-24 rounded-sm sm:h-8" />
        <Skeleton className="h-11 w-28 rounded-sm sm:h-8" />
      </div>
    </Card>
  );
}

export function SoaStatementGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
      {Array.from({ length: count }).map((_, i) => (
        <SoaStatementCardSkeleton key={i} />
      ))}
    </div>
  );
}

export function SoaStatementsTableSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div className={tableCardClassName}>
      <Table className="min-w-[980px]">
        <TableHeader>
          <TableRow>
            <TableHead>Card</TableHead>
            <TableHead>Last 4</TableHead>
            <TableHead>Statement</TableHead>
            <TableHead className="text-right">Total due</TableHead>
            <TableHead className="text-right">Minimum</TableHead>
            <TableHead>Due</TableHead>
            <TableHead className="w-[104px]">Paid</TableHead>
            <TableHead className="w-[72px] text-center">SOA</TableHead>
            <TableHead className="w-[88px] text-center">Payment</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {Array.from({ length: rows }).map((_, row) => (
            <TableRow key={row}>
              <TableCell>
                <Skeleton className="h-4 w-20" />
              </TableCell>
              <TableCell>
                <Skeleton className="h-4 w-16" />
              </TableCell>
              <TableCell>
                <Skeleton className="h-4 w-20" />
              </TableCell>
              <TableCell>
                <Skeleton className="ml-auto h-4 w-20" />
              </TableCell>
              <TableCell>
                <Skeleton className="ml-auto h-4 w-16" />
              </TableCell>
              <TableCell>
                <Skeleton className="h-4 w-14" />
              </TableCell>
              <TableCell>
                <Skeleton className="h-5 w-14 rounded-full" />
              </TableCell>
              <TableCell>
                <Skeleton className="mx-auto h-8 w-8 rounded-md" />
              </TableCell>
              <TableCell>
                <Skeleton className="mx-auto h-8 w-8 rounded-md" />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

/** Mirrors the statement detail hero card. */
export function StatementHeroSkeleton() {
  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b px-5 py-3">
        <Skeleton className="h-6 w-9 rounded-[3px]" />
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-4 w-16" />
        <div className="flex items-center gap-1.5 sm:ml-auto">
          <Skeleton className="h-5 w-14 rounded-xs" />
          <Skeleton className="h-5 w-20 rounded-xs" />
        </div>
      </div>
      <dl className="grid grid-cols-2 gap-px bg-border sm:grid-cols-4">
        {[
          { label: "Total due", big: true },
          { label: "Minimum" },
          { label: "Due" },
          { label: "Statement date" },
        ].map((cell) => (
          <div key={cell.label} className="bg-card px-5 py-4">
            <dt className="text-sm text-muted-foreground">{cell.label}</dt>
            <dd>
              <Skeleton
                className={cell.big ? "mt-1 h-7 w-28" : "mt-1.5 h-6 w-20"}
              />
            </dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}

/* -------------------------------------------------------------------------- */
/* Transactions                                                               */
/* -------------------------------------------------------------------------- */

export function TransactionRowSkeleton() {
  return (
    <div className="hidden max-h-[min(70vh,720px)] overflow-auto rounded-md border bg-card md:block">
      <Table>
        <TableHeader className="sticky top-0 z-10 bg-muted shadow-[0_1px_0_0_hsl(var(--border))]">
          <TableRow className="hover:bg-transparent">
            <TableHead className="w-[100px]">Date</TableHead>
            <TableHead>Description</TableHead>
            <TableHead className="w-[13rem]">Category</TableHead>
            <TableHead className="w-[120px]">Type</TableHead>
            <TableHead className="w-[120px] text-right">Amount</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {Array.from({ length: 8 }).map((_, row) => (
            <TableRow key={row}>
              <TableCell className="py-2.5">
                <Skeleton className="h-4 w-14" />
              </TableCell>
              <TableCell className="py-2.5">
                <Skeleton className="h-4 w-3/4 max-w-xs" />
              </TableCell>
              <TableCell className="py-2.5">
                <Skeleton className="h-7 w-[11rem] rounded-xs" />
              </TableCell>
              <TableCell className="py-2.5">
                <Skeleton className="h-5 w-14 rounded-sm" />
              </TableCell>
              <TableCell className="py-2.5">
                <Skeleton className="ml-auto h-4 w-16" />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

/** Mobile transaction cards, mirroring `SoaTransactionCards`. */
export function TransactionCardListSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="space-y-3 md:hidden">
      {Array.from({ length: count }).map((_, i) => (
        <article
          key={i}
          className="rounded-md border bg-card p-4"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1 space-y-1">
              <Skeleton className="h-4 w-4/5" />
              <Skeleton className="h-3 w-32" />
            </div>
            <Skeleton className="h-4 w-16 shrink-0" />
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Skeleton className="h-7 w-[11rem] rounded-xs" />
            <Skeleton className="h-5 w-14 rounded-sm" />
          </div>
        </article>
      ))}
    </div>
  );
}

export function TransactionListSkeleton({ rows = 8 }: { rows?: number }) {
  return (
    <>
      <TransactionCardListSkeleton count={Math.min(rows, 6)} />
      <TransactionRowSkeleton />
    </>
  );
}

/* -------------------------------------------------------------------------- */
/* Forms + settings                                                           */
/* -------------------------------------------------------------------------- */

export function FieldSkeleton({
  labelWidth = "w-16",
  inputHeight = "h-10",
}: {
  labelWidth?: string;
  inputHeight?: string;
}) {
  return (
    <div className="space-y-2">
      <Skeleton className={cn("h-4", labelWidth)} />
      <Skeleton className={cn("w-full rounded-md", inputHeight)} />
    </div>
  );
}

/** Mirrors the add/edit credit card form. */
export function CardFormSkeleton() {
  return (
    <div className="space-y-4">
      <FieldSkeleton labelWidth="w-24" />
      <FieldSkeleton labelWidth="w-10" />
      <FieldSkeleton labelWidth="w-12" />
      <FieldSkeleton labelWidth="w-28" />
      <FieldSkeleton labelWidth="w-24" />
      <FieldSkeleton labelWidth="w-16" />
      <FieldSkeleton labelWidth="w-20" />
      <FieldSkeleton labelWidth="w-20" />
      <Skeleton className="h-4 w-40" />
      <Skeleton className="h-10 w-full rounded-md" />
    </div>
  );
}

export function SwitchRowSkeleton() {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex items-center gap-2">
        <Skeleton className="h-4 w-4 rounded-sm" />
        <Skeleton className="h-4 w-36" />
      </div>
      <Skeleton className="h-6 w-10 rounded-full" />
    </div>
  );
}

/** Mirrors `EditSoaPeriodDialog` content while the period loads. */
export function EditSoaPeriodFormSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-4 w-32" />
      <div className="space-y-4 py-2">
        <SwitchRowSkeleton />
        <SwitchRowSkeleton />
        <SwitchRowSkeleton />
      </div>
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Skeleton className="h-10 w-full rounded-md sm:w-20" />
        <Skeleton className="h-10 w-full rounded-md sm:w-16" />
      </div>
    </div>
  );
}

/** Mirrors the Google account rows in Settings. */
export function GoogleAccountsListSkeleton({ rows = 2 }: { rows?: number }) {
  return (
    <ul className="-m-4 divide-y sm:-m-5">
      {Array.from({ length: rows }).map((_, i) => (
        <li
          key={i}
          className="flex flex-wrap items-center gap-3 px-4 py-3.5 sm:px-5"
        >
          <Skeleton className="size-9 shrink-0 rounded-full" />
          <div className="min-w-0 flex-1 space-y-1.5">
            <Skeleton className="h-4 w-44" />
            <Skeleton className="h-3 w-52" />
          </div>
          <div className="flex w-full items-center gap-2 sm:w-auto">
            <Skeleton className="h-5 w-20 rounded-xs" />
            <Skeleton className="ml-auto h-8 w-20 rounded-sm sm:ml-2" />
            <Skeleton className="h-8 w-24 rounded-sm" />
            <Skeleton className="size-8 rounded-sm" />
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Mirrors a group of pickable credit cards inside the Google dialogs. */
export function CreditCardChecklistSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <ul className="max-h-64 divide-y overflow-y-auto rounded-md border">
      {Array.from({ length: rows }).map((_, i) => (
        <li key={i} className="flex min-h-11 items-center gap-3 px-3 py-2">
          <Skeleton className="size-4 shrink-0 rounded-xs" />
          <Skeleton className="h-5 w-7 shrink-0 rounded-[3px]" />
          <Skeleton className="h-4 w-44" />
        </li>
      ))}
    </ul>
  );
}

export function CategoryRulesSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="max-h-80 divide-y overflow-y-auto rounded-md border">
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="flex items-center justify-between gap-3 py-1.5 pl-3 pr-1.5 text-sm"
        >
          <Skeleton className="h-4 w-48" />
          <Skeleton className="size-11 shrink-0 rounded-sm sm:size-8" />
        </div>
      ))}
    </div>
  );
}

/** Mirrors the two provider panels in `AiApiKeysSettings`. */
export function AiKeysCardSkeleton() {
  return (
    <SettingsCard
      icon={Sparkles}
      title="Receipt AI"
      bodyClassName="grid grid-cols-1 gap-4 xl:grid-cols-2"
    >
      {Array.from({ length: 2 }).map((_, i) => (
        <div key={i} className="flex flex-col gap-3 rounded-md border p-4">
          <div className="flex items-center gap-2">
            <Skeleton className="h-4 w-16" />
            <Skeleton className="ml-auto h-3 w-28" />
          </div>
          <Skeleton className="h-9 w-full rounded-sm" />
          <div className="flex gap-2">
            <Skeleton className="h-8 flex-1 rounded-sm sm:w-28 sm:flex-none" />
            <Skeleton className="h-8 flex-1 rounded-sm sm:w-16 sm:flex-none" />
          </div>
        </div>
      ))}
    </SettingsCard>
  );
}

/* -------------------------------------------------------------------------- */
/* Misc                                                                       */
/* -------------------------------------------------------------------------- */

export function BreadcrumbSkeleton() {
  return <Skeleton className="h-4 w-24" />;
}

/** Static-looking tab bar so the real tab strip doesn’t change height. */
export function TabsSkeleton({
  tabs = ["Overview", "Cards", "Transactions", "Analytics"],
  active = "Overview",
}: {
  tabs?: string[];
  active?: string;
}) {
  return (
    <div className="flex h-10 w-full items-stretch gap-6 overflow-x-auto border-b scrollbar-hide">
      {tabs.map((tab) => (
        <span
          key={tab}
          className={cn(
            "-mb-px inline-flex items-center whitespace-nowrap border-b-2 px-0.5 text-sm font-medium",
            tab === active
              ? "border-primary text-primary dark:border-brand-300 dark:text-accent-foreground"
              : "border-transparent text-muted-foreground",
          )}
        >
          {tab}
        </span>
      ))}
    </div>
  );
}

export function MediaPreviewSkeleton({ className }: { className?: string }) {
  return (
    <Skeleton
      className={cn(
        "h-full w-full min-h-[240px] rounded-md lg:min-h-[380px]",
        className,
      )}
    />
  );
}

export function PdfPreviewSkeleton() {
  return <MediaPreviewSkeleton className="min-h-[70vh] rounded-none" />;
}

export function ReceiptPreviewDetailsSkeleton() {
  return (
    <div className="space-y-5 p-4 sm:p-5">
      <div className="flex flex-wrap gap-2">
        <Skeleton className="h-6 w-20 rounded-full" />
        <Skeleton className="h-6 w-16 rounded-full" />
      </div>
      <Skeleton className="h-3 w-32" />
      <div className="space-y-2">
        <Skeleton className="h-4 w-12" />
        <div className="space-y-2 rounded-md border border-border bg-muted p-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex justify-between gap-3">
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-4 w-24" />
            </div>
          ))}
        </div>
      </div>
      <div className="space-y-2">
        <Skeleton className="h-4 w-16" />
        <Skeleton className="h-20 w-full rounded-md" />
      </div>
    </div>
  );
}

export function ThumbnailSkeleton({
  layout = "sidebar",
}: {
  layout?: "sidebar" | "cover";
}) {
  return (
    <Skeleton
      className={cn(
        "rounded-none",
        layout === "cover"
          ? "aspect-[4/3] w-full"
          : "absolute inset-0 h-full w-full",
      )}
    />
  );
}

/* -------------------------------------------------------------------------- */
/* Data table (generic, retained for callers)                                 */
/* -------------------------------------------------------------------------- */

export function DataTableSkeleton({
  columns = 6,
  rows = 7,
}: {
  columns?: number;
  rows?: number;
}) {
  return (
    <div className={tableCardClassName}>
      <div className="border-b border-border bg-muted px-4 py-3">
        <div className="flex gap-4">
          {Array.from({ length: columns }).map((_, i) => (
            <Skeleton
              key={i}
              className={cn("h-4", i === columns - 1 ? "ml-auto w-8" : "w-20")}
            />
          ))}
        </div>
      </div>
      <div className="divide-y divide-border/60">
        {Array.from({ length: rows }).map((_, row) => (
          <div key={row} className="flex items-center gap-4 px-4 py-3.5">
            {Array.from({ length: columns }).map((_, col) => (
              <Skeleton
                key={col}
                className={cn(
                  "h-4",
                  col === 0
                    ? "w-32"
                    : col === columns - 1
                      ? "ml-auto w-8"
                      : "w-20",
                )}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

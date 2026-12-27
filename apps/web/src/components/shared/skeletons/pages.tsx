import Link from "next/link";
import type { Route } from "next";
import {
  ArrowLeft,
  Bot,
  CalendarClock,
  Mail,
  MessageCircle,
  Slack,
  Tags,
  Wand,
} from "lucide-react";

import { DashboardPageHeader } from "@/components/shared/DashboardPageHeader";
import { DashboardSection } from "@/components/shared/DashboardSection";
import {
  SettingsCard,
  SettingsSection,
} from "@/components/shared/SettingsCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ROUTES } from "@/config/routes";
import type { ViewMode } from "@/components/shared/ViewToggle";

/** Kept local so shared skeletons do not import feature modules. */
export type SoaPeriodSkeletonTab =
  | "overview"
  | "cards"
  | "transactions"
  | "analytics";

import {
  AiKeysCardSkeleton,
  AutomationCardSkeleton,
  BreadcrumbSkeleton,
  CardFormSkeleton,
  CategoryRulesSkeleton,
  CreditCardCardSkeleton,
  CreditCardsTableSkeleton,
  DueDatesSummarySkeleton,
  DueEntryGridSkeleton,
  GoogleAccountsListSkeleton,
  GroupedListToolbarSkeleton,
  ListViewToolbarSkeleton,
  OverviewHeaderActionsSkeleton,
  OverviewPeriodMissionSkeleton,
  PageActionBarSkeleton,
  PeriodSummaryCardSkeleton,
  ReceiptGroupHeaderSkeleton,
  ReceiptGridSkeleton,
  SegmentedToggleSkeleton,
  SkeletonShell,
  SoaPeriodCardSkeleton,
  SoaPeriodGridSkeleton,
  SoaPeriodTableSkeleton,
  SoaStatementGridSkeleton,
  SoaStatementsTableSkeleton,
  SpendByCategoryCardSkeleton,
  StatementHeroSkeleton,
  StatCardsRowSkeleton,
  TabsSkeleton,
  TransactionListSkeleton,
} from "./parts";

/* -------------------------------------------------------------------------- */
/* Shared chrome                                                              */
/* -------------------------------------------------------------------------- */

function DynamicPageHeaderSkeleton({
  titleWidth = "w-48",
  actions,
}: {
  titleWidth?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <Skeleton className={`h-8 sm:h-9 ${titleWidth}`} />
      </div>
      {actions ? (
        <div className="min-w-0 sm:max-w-[70%] sm:shrink-0">{actions}</div>
      ) : null}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Overview                                                                   */
/* -------------------------------------------------------------------------- */

export function OverviewContentSkeleton() {
  return (
    <SkeletonShell label="Loading overview">
      <div className="space-y-4">
        <div className="grid grid-cols-1 items-stretch gap-2 lg:grid-cols-3">
          <div className="min-w-0 lg:col-span-2">
            <OverviewPeriodMissionSkeleton />
          </div>
          <PeriodSummaryCardSkeleton className="hidden lg:flex" />
        </div>
        <SpendByCategoryCardSkeleton layout="wide" />
      </div>
    </SkeletonShell>
  );
}

export function OverviewPageSkeleton() {
  return (
    <div className="space-y-6">
      <DashboardPageHeader
        title="Overview"
        actions={<OverviewHeaderActionsSkeleton />}
      />
      <OverviewContentSkeleton />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Reminders                                                                  */
/* -------------------------------------------------------------------------- */

function ReminderGroupsSkeleton() {
  return (
    <div className="space-y-4">
      {Array.from({ length: 2 }).map((_, group) => (
        <DueEntryGridSkeleton key={group} count={3} />
      ))}
    </div>
  );
}

export function RemindersContentSkeleton() {
  return (
    <SkeletonShell label="Loading due dates">
      <div className="space-y-4">
        <DueDatesSummarySkeleton />
        <ReminderGroupsSkeleton />
      </div>
    </SkeletonShell>
  );
}

export function RemindersHubContentSkeleton() {
  return (
    <SkeletonShell label="Loading reminders">
      <div className="space-y-8">
        <DashboardSection title="Schedule">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <AutomationCardSkeleton />
            <AutomationCardSkeleton />
          </div>
        </DashboardSection>

        <DashboardSection title="Due dates">
          <div className="space-y-4">
            <DueDatesSummarySkeleton />
            <ReminderGroupsSkeleton />
          </div>
        </DashboardSection>
      </div>
    </SkeletonShell>
  );
}

export function RemindersPageSkeleton() {
  return (
    <div className="space-y-8">
      <DashboardPageHeader title="Reminders" />
      <RemindersHubContentSkeleton />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Receipts                                                                   */
/* -------------------------------------------------------------------------- */

export function ReceiptsContentSkeleton() {
  return (
    <SkeletonShell label="Loading receipts">
      <div className="space-y-8">
        <GroupedListToolbarSkeleton />
        {Array.from({ length: 2 }).map((_, group) => (
          <section key={group} className="space-y-4">
            <ReceiptGroupHeaderSkeleton />
            <ReceiptGridSkeleton count={4} variant="slot" />
          </section>
        ))}
      </div>
    </SkeletonShell>
  );
}

export function ReceiptsPageSkeleton() {
  return (
    <div className="space-y-4">
      <DashboardPageHeader
        title="Receipts"
        inlineActions
        actions={<PageActionBarSkeleton primaryWidth="w-32" />}
      />
      <ReceiptsContentSkeleton />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Credit cards                                                               */
/* -------------------------------------------------------------------------- */

export function CreditCardsContentSkeleton({
  viewMode = "table",
}: {
  viewMode?: ViewMode;
}) {
  return (
    <SkeletonShell label="Loading credit cards">
      <div className="space-y-4">
        <ListViewToolbarSkeleton />
        {viewMode === "table" ? (
          <>
            <div className="hidden md:block">
              <CreditCardsTableSkeleton rows={5} />
            </div>
            <div className="md:hidden">
              <div className="grid grid-cols-1 gap-4">
                {Array.from({ length: 4 }).map((_, i) => (
                  <CreditCardCardSkeleton key={i} />
                ))}
              </div>
            </div>
          </>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <CreditCardCardSkeleton key={i} />
            ))}
          </div>
        )}
      </div>
    </SkeletonShell>
  );
}

export function CreditCardsPageSkeleton({
  viewMode = "table",
}: {
  viewMode?: ViewMode;
}) {
  return (
    <div className="space-y-4">
      <DashboardPageHeader
        title="Credit cards"
        inlineActions
        actions={<PageActionBarSkeleton primaryWidth="w-24" />}
      />
      <CreditCardsContentSkeleton viewMode={viewMode} />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* SOA list                                                                   */
/* -------------------------------------------------------------------------- */

export function SoaListContentSkeleton({
  viewMode = "table",
}: {
  viewMode?: ViewMode;
}) {
  return (
    <SkeletonShell label="Loading SOA runs">
      <div className="space-y-4">
        <StatCardsRowSkeleton
          titles={["SOA runs", "Statements", "Latest total due", "Last run"]}
        />
        <ListViewToolbarSkeleton />
        {viewMode === "table" ? (
          <>
            <div className="hidden md:block">
              <SoaPeriodTableSkeleton rows={4} />
            </div>
            <div className="md:hidden">
              <div className="grid grid-cols-1 auto-rows-fr gap-4">
                {Array.from({ length: 4 }).map((_, i) => (
                  <SoaPeriodCardSkeleton key={i} />
                ))}
              </div>
            </div>
          </>
        ) : (
          <SoaPeriodGridSkeleton />
        )}
      </div>
    </SkeletonShell>
  );
}

export function SoaListPageSkeleton({
  viewMode = "table",
}: {
  viewMode?: ViewMode;
}) {
  return (
    <div className="space-y-4">
      <DashboardPageHeader
        title="SOA"
        inlineActions
        actions={
          <PageActionBarSkeleton secondaryCount={1} primaryWidth="w-24" />
        }
      />
      <SoaListContentSkeleton viewMode={viewMode} />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* SOA period detail                                                          */
/* -------------------------------------------------------------------------- */

const TAB_KEYS: Record<SoaPeriodSkeletonTab, string> = {
  overview: "Overview",
  cards: "Cards",
  transactions: "Transactions",
  analytics: "Analytics",
};

function SoaOverviewTabSkeleton() {
  return (
    <div className="space-y-4">
      <StatCardsRowSkeleton
        titles={["Spend tracked", "Transactions", "Categories", "Cannot analyze"]}
      />
      <div className="grid grid-cols-1 items-stretch gap-2 lg:grid-cols-3">
        <SpendByCategoryCardSkeleton layout="wide" className="lg:col-span-2" />
        <PeriodSummaryCardSkeleton />
      </div>
    </div>
  );
}

function SoaStatementsTabSkeleton() {
  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Skeleton className="h-5 w-24" />
        <div className="hidden md:block">
          <SegmentedToggleSkeleton count={2} />
        </div>
      </div>
      <div className="space-y-5">
        <div className="hidden md:block">
          <SoaStatementsTableSkeleton rows={4} />
        </div>
        <div className="md:hidden">
          <SoaStatementGridSkeleton count={3} />
        </div>
      </div>
    </div>
  );
}

function SoaTransactionsTabSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 lg:flex-row lg:flex-wrap lg:items-center">
        <Skeleton className="h-10 min-w-[12rem] flex-1 rounded-md" />
        <Skeleton className="h-10 w-full rounded-md sm:w-[11rem] lg:w-[11rem]" />
        <Skeleton className="h-10 w-full rounded-md sm:w-[11rem] lg:w-[11rem]" />
        <Skeleton className="h-10 w-full rounded-md sm:w-[9.5rem] lg:w-[9.5rem]" />
        <Skeleton className="h-10 w-full rounded-md sm:w-[9.5rem] lg:w-[9.5rem]" />
        <Skeleton className="h-10 w-full rounded-md sm:w-[10.5rem] lg:w-[10.5rem]" />
      </div>
      <Skeleton className="h-5 w-32" />
      <TransactionListSkeleton rows={6} />
    </div>
  );
}

function SoaAnalyticsTabSkeleton() {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-5">
        <Card className="xl:col-span-3">
          <CardHeader className="flex flex-row items-center justify-between gap-3 space-y-0 pb-4">
            <CardTitle>Category breakdown</CardTitle>
            <Skeleton className="h-4 w-20" />
          </CardHeader>
          <CardContent>
            <div className="-mx-2 space-y-1">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="rounded-sm px-2 py-2">
                  <div className="mb-1.5 flex items-start justify-between gap-3">
                    <div className="flex min-w-0 flex-1 items-center gap-1.5">
                      <Skeleton className="size-2 shrink-0 rounded-full" />
                      <Skeleton className="h-4 w-28" />
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <Skeleton className="h-3 w-8" />
                      <Skeleton className="h-4 w-16" />
                    </div>
                  </div>
                  <Skeleton className="h-1.5 w-full rounded-full" />
                  <Skeleton className="mt-1 h-3 w-20" />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <SpendByCategoryCardSkeleton
          title="Distribution"
          className="xl:col-span-2"
        />
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle>Tips</CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          <ul className="divide-y">
            {Array.from({ length: 3 }).map((_, i) => (
              <li key={i} className="flex gap-3 py-3 first:pt-0 last:pb-0">
                <Skeleton className="mt-0.5 size-4 shrink-0 rounded-xs" />
                <Skeleton className="h-4 w-full" />
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}

function SoaTabContentSkeleton({ tab }: { tab: SoaPeriodSkeletonTab }) {
  if (tab === "cards") return <SoaStatementsTabSkeleton />;
  if (tab === "transactions") return <SoaTransactionsTabSkeleton />;
  if (tab === "analytics") return <SoaAnalyticsTabSkeleton />;
  return <SoaOverviewTabSkeleton />;
}

export function SoaPeriodDetailContentSkeleton({
  tab = "overview",
}: {
  tab?: SoaPeriodSkeletonTab;
}) {
  return (
    <SkeletonShell label="Loading SOA period">
      <div className="space-y-4">
        <Link
          href={ROUTES.dashboard.soa as Route}
          className="inline-flex items-center gap-1.5 rounded-xs text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" />
          SOA
        </Link>

        <DynamicPageHeaderSkeleton
          titleWidth="w-52"
          actions={
            <PageActionBarSkeleton
              secondaryCount={4}
              primaryWidth="w-24"
            />
          }
        />

        <StatCardsRowSkeleton
          titles={["Outstanding", "Minimum due", "Total paid", "Next due"]}
        />

        <div className="space-y-5">
          <TabsSkeleton active={TAB_KEYS[tab]} />
          <SoaTabContentSkeleton tab={tab} />
        </div>
      </div>
    </SkeletonShell>
  );
}

export function SoaPeriodPageSkeleton({
  tab = "overview",
}: {
  tab?: SoaPeriodSkeletonTab;
}) {
  return (
    <div className="space-y-4">
      <SoaPeriodDetailContentSkeleton tab={tab} />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* SOA statement detail                                                       */
/* -------------------------------------------------------------------------- */

export function SoaStatementDetailContentSkeleton() {
  return (
    <SkeletonShell label="Loading statement">
      <div className="space-y-4">
        <BreadcrumbSkeleton />

        <DynamicPageHeaderSkeleton
          titleWidth="w-40"
          actions={
            <PageActionBarSkeleton secondaryCount={1} primaryWidth="w-20" />
          }
        />

        <StatementHeroSkeleton />

        <StatCardsRowSkeleton
          count={3}
          titles={["Transactions", "Charges", "Credits"]}
        />

        <section className="space-y-4">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="text-title text-foreground">Transactions</h2>
            <Skeleton className="h-4 w-16" />
          </div>
          <TransactionListSkeleton />
        </section>
      </div>
    </SkeletonShell>
  );
}

export function SoaStatementPageSkeleton() {
  return (
    <div className="space-y-4">
      <SoaStatementDetailContentSkeleton />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Automations                                                                */
/* -------------------------------------------------------------------------- */

export function AutomationsContentSkeleton() {
  return (
    <SkeletonShell label="Loading automations">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <AutomationCardSkeleton />
        <AutomationCardSkeleton />
      </div>
    </SkeletonShell>
  );
}

/* -------------------------------------------------------------------------- */
/* Settings                                                                   */
/* -------------------------------------------------------------------------- */

function FieldRowSkeleton({ labelWidth = "w-20" }: { labelWidth?: string }) {
  return (
    <div className="space-y-1.5">
      <Skeleton className={`h-4 ${labelWidth}`} />
      <Skeleton className="h-9 w-full rounded-sm" />
    </div>
  );
}

export function IntegrationsSettingsSkeleton() {
  return (
    <SkeletonShell label="Loading integrations" className="flex flex-col gap-4">
      <SettingsCard icon={Mail} title="Gmail & Google Calendar">
        <GoogleAccountsListSkeleton rows={1} />
      </SettingsCard>
      <SettingsCard
        icon={MessageCircle}
        title="Telegram"
        bodyClassName="grid gap-4 sm:grid-cols-2"
        footer={<Skeleton className="h-9 w-full rounded-sm sm:w-32" />}
      >
        <FieldRowSkeleton labelWidth="w-16" />
        <FieldRowSkeleton labelWidth="w-14" />
        <div className="sm:col-span-2">
          <FieldRowSkeleton labelWidth="w-28" />
        </div>
      </SettingsCard>
      <SettingsCard
        icon={Slack}
        title="Slack"
        footer={<Skeleton className="h-9 w-full rounded-sm sm:w-24" />}
      >
        <FieldRowSkeleton labelWidth="w-24" />
      </SettingsCard>
    </SkeletonShell>
  );
}

export function SoaWorkflowSettingsSkeleton() {
  return (
    <SettingsCard
      icon={CalendarClock}
      title="Early run reminder"
      footer={<Skeleton className="h-9 w-full rounded-sm sm:w-16" />}
    >
      <div className="max-w-[12rem]">
        <FieldRowSkeleton labelWidth="w-24" />
      </div>
    </SettingsCard>
  );
}

export function CustomTransactionCategoriesSettingsSkeleton() {
  return (
    <SettingsCard icon={Tags} title="Custom categories" bodyClassName="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row">
        <Skeleton className="h-9 w-full rounded-sm sm:flex-1" />
        <Skeleton className="h-9 w-full rounded-sm sm:w-20" />
      </div>
      <CategoryRulesSkeleton />
    </SettingsCard>
  );
}

export function TransactionCategoryRulesSettingsSkeleton() {
  return (
    <SettingsCard icon={Wand} title="Category rules" bodyClassName="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row">
        <Skeleton className="h-9 w-full rounded-sm sm:flex-1" />
        <Skeleton className="h-9 w-full rounded-sm sm:w-[200px]" />
        <Skeleton className="h-9 w-full rounded-sm sm:w-20" />
      </div>
      <CategoryRulesSkeleton />
    </SettingsCard>
  );
}

export function TransactionCategoryRulesContentSkeleton() {
  return (
    <SkeletonShell label="Loading category rules">
      <CategoryRulesSkeleton />
    </SkeletonShell>
  );
}

export function AgentAccessSettingsSkeleton() {
  return (
    <SettingsCard
      icon={Bot}
      title="Access tokens"
      bodyClassName="space-y-4"
      footer={<Skeleton className="h-11 w-full rounded-sm sm:h-9 sm:w-28" />}
    >
      <Skeleton className="h-4 w-full max-w-md" />
      <CategoryRulesSkeleton />
    </SettingsCard>
  );
}

export function AgentTokensContentSkeleton() {
  return (
    <SkeletonShell label="Loading tokens">
      <CategoryRulesSkeleton />
    </SkeletonShell>
  );
}

export function SettingsPageSkeleton() {
  return (
    <div className="space-y-8">
      <DashboardPageHeader title="Settings" />
      <SettingsSection title="Integrations">
        <IntegrationsSettingsSkeleton />
      </SettingsSection>
      <SettingsSection title="AI">
        <AiKeysCardSkeleton />
      </SettingsSection>
      <SettingsSection title="SOA">
        <SoaWorkflowSettingsSkeleton />
      </SettingsSection>
      <SettingsSection title="Categories">
        <CustomTransactionCategoriesSettingsSkeleton />
        <TransactionCategoryRulesSettingsSkeleton />
      </SettingsSection>
      <SettingsSection title="Agent access">
        <AgentAccessSettingsSkeleton />
      </SettingsSection>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Dialog content                                                             */
/* -------------------------------------------------------------------------- */

export function CreditCardFormDialogSkeleton() {
  return (
    <SkeletonShell label="Loading card">
      <div className="py-2">
        <CardFormSkeleton />
      </div>
    </SkeletonShell>
  );
}

export * from "./parts";

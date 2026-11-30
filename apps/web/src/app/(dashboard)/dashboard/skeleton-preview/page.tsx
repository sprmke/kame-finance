import {
  CreditCardsPageSkeleton,
  OverviewPageSkeleton,
  ReceiptsPageSkeleton,
  RemindersPageSkeleton,
  SettingsPageSkeleton,
  SoaListPageSkeleton,
  SoaPeriodPageSkeleton,
  SoaStatementPageSkeleton,
} from "@/components/shared/skeletons";

export default async function SkeletonPreview({
  searchParams,
}: {
  searchParams: Promise<{ s?: string }>;
}) {
  const { s } = await searchParams;
  switch (s) {
    case "overview":
      return <OverviewPageSkeleton />;
    case "reminders":
      return <RemindersPageSkeleton />;
    case "receipts":
      return <ReceiptsPageSkeleton />;
    case "cards":
      return <CreditCardsPageSkeleton viewMode="grid" />;
    case "cards-table":
      return <CreditCardsPageSkeleton />;
    case "soa":
      return <SoaListPageSkeleton />;
    case "soa-grid":
      return <SoaListPageSkeleton viewMode="grid" />;
    case "period":
      return <SoaPeriodPageSkeleton />;
    case "period-cards":
      return <SoaPeriodPageSkeleton tab="cards" />;
    case "period-analytics":
      return <SoaPeriodPageSkeleton tab="analytics" />;
    case "period-tx":
      return <SoaPeriodPageSkeleton tab="transactions" />;
    case "statement":
      return <SoaStatementPageSkeleton />;
    default:
      return <SettingsPageSkeleton />;
  }
}

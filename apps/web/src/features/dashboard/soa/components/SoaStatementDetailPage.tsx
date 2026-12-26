'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import type { inferRouterOutputs } from '@trpc/server';
import {
  ArrowLeft,
  Calendar,
  FileText,
  PhilippinePeso,
  Receipt,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';

import { DashboardPageHeader } from '@/components/shared/DashboardPageHeader';
import { PageActionBar } from '@/components/shared/PageActionBar';
import { MissingSoaNotice } from '@/components/shared/MissingSoaBadge';
import { SoaStatementDetailContentSkeleton } from '@/components/shared/skeletons';
import { StatCard, statGridClassName } from '@/components/shared/StatCard';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { ViewPaymentReceiptButton } from '@/components/shared/ViewPaymentReceiptButton';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Card } from '@/components/ui/card';
import { ROUTES } from '@/config/routes';
import { toast } from 'sonner';
import { api } from '@/lib/api/client';
import type { AppRouter } from '@/server/routers/_app';
import { isMissingSoaForStatementPeriod } from '@/lib/credit-cards/billing-cycle';
import { canSkipDueEntry, canUnskipDueEntry } from '@/lib/due/cycle-status';
import { normalizeCardLast4 } from '@/lib/due/normalize';
import { resolveDueEntryForStatement } from '@/lib/soa/statement-due-entry';
import { todayYmdLocal } from '@/lib/reminders/reminder-status';
import { formatPhpAmount } from '@/lib/utils/format-money';
import {
  isStatementMarkedPaid,
  statementSettlementStatus,
} from '@/lib/soa/paid-status';
import { receiptsForStatement } from '@/lib/soa/statement-receipts';
import type { ReceiptListItem } from '@/features/dashboard/receipts/lib/receipt-utils';

import {
  CategorizeWithAiProvider,
  useCategorizeWithAiActions,
} from './CategorizeWithAiProvider';
import { SoaPdfPreview } from './SoaPdfPreview';
import { PaymentReceiptPreview } from '@/features/dashboard/receipts/components/PaymentReceiptPreview';
import { StatementPaidBadge } from './StatementSettlement';
import { SoaTransactionList } from './SoaTransactionList';
import { CardBankLabel } from '@/lib/credit-cards/CardBankLabel';
import { CardChip } from '@/lib/credit-cards/CardVisual';

import {
  daysUntilDue,
  dueCountdownLabel,
  formatDisplayAmount,
  periodLabel,
  statementTitle,
} from '../lib/soa-utils';
import {
  classifyTransaction,
  parseTransactionAmount,
  sumTransactionsByKind,
} from '../lib/transaction-utils';

type SoaStatementDetailPageProps = {
  periodId: string;
  statementId: string;
};

type SoaStatementDetail = NonNullable<
  inferRouterOutputs<AppRouter>['soa']['getStatement']
>;

function statementRichness(statement: {
  totalDue?: string | null;
  minimumDue?: string | null;
  statementDate?: string | null;
  dueDate?: string | null;
  transactions?: unknown[] | null;
}): number {
  const filled = (v: string | null | undefined) =>
    Boolean(v && v.trim() && v !== '—');
  return (
    Number(filled(statement.totalDue)) +
    Number(filled(statement.minimumDue)) +
    Number(filled(statement.statementDate)) +
    Number(filled(statement.dueDate)) +
    Number((statement.transactions?.length ?? 0) > 0) * 2
  );
}

export function SoaStatementDetailPage({
  periodId,
  statementId,
}: SoaStatementDetailPageProps) {
  const utils = api.useUtils();
  const { data, isLoading, isFetching } = api.soa.getStatement.useQuery(
    { periodId, statementId },
    {
      staleTime: 0,
      placeholderData: () => {
        const period = utils.soa.getPeriod.getData({ periodId });
        if (!period) return undefined;
        const statement = period.statements.find((s) => s.id === statementId);
        if (!statement) return undefined;
        return {
          period: {
            id: period.id,
            mode: period.mode,
            fromMonth: period.fromMonth,
            fromYear: period.fromYear,
            toMonth: period.toMonth,
            toYear: period.toYear,
            label: period.label,
          },
          statement,
        } as SoaStatementDetail;
      },
    },
  );

  const periodCached = utils.soa.getPeriod.getData({ periodId });
  const fromPeriod = periodCached?.statements.find((s) => s.id === statementId);
  const statement =
    data?.statement && fromPeriod
      ? statementRichness(fromPeriod) > statementRichness(data.statement)
        ? fromPeriod
        : data.statement
      : (data?.statement ?? fromPeriod);
  const period = data?.period ??
    (periodCached
      ? {
          id: periodCached.id,
          mode: periodCached.mode,
          fromMonth: periodCached.fromMonth,
          fromYear: periodCached.fromYear,
          toMonth: periodCached.toMonth,
          toYear: periodCached.toYear,
          label: periodCached.label,
        }
      : null);

  if (isLoading && !statement) {
    return <SoaStatementDetailContentSkeleton />;
  }

  if (!period || !statement) {
    return (
      <div className="py-12 space-y-4 text-center">
        <p className="text-sm text-muted-foreground">
          {isFetching ? 'Loading statement…' : 'Statement not found.'}
        </p>
        <Button variant="outline" asChild>
          <Link href={ROUTES.dashboard.soaPeriod(periodId)}>
            <ArrowLeft />
            Back
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <CategorizeWithAiProvider
      periodId={periodId}
      statementId={statementId}
      transactions={statement.transactions ?? []}
    >
      <SoaStatementDetailBody
        periodId={periodId}
        period={period}
        statement={statement}
      />
    </CategorizeWithAiProvider>
  );
}

function SoaStatementDetailBody({
  periodId,
  period,
  statement,
}: {
  periodId: string;
  period: { label: string };
  statement: SoaStatementDetail['statement'];
}) {
  const utils = api.useUtils();
  const { data: dues } = api.reminders.listDue.useQuery({ unpaidOnly: false });
  const skipMonth = api.reminders.skipMonth.useMutation({
    onSuccess: () => {
      toast.success('Skipped this month');
      void utils.reminders.listDue.invalidate();
      void utils.overview.stats.invalidate();
      void utils.creditCards.list.invalidate();
      void utils.soa.getStatement.invalidate();
    },
    onError: (e) => toast.error(e.message),
  });
  const unskipMonth = api.reminders.unskipMonth.useMutation({
    onSuccess: () => {
      toast.success('Month reopened');
      void utils.reminders.listDue.invalidate();
      void utils.overview.stats.invalidate();
      void utils.creditCards.list.invalidate();
      void utils.soa.getStatement.invalidate();
    },
    onError: (e) => toast.error(e.message),
  });
  const { data: receipts } = api.receipts.list.useQuery();
  const { data: cards } = api.creditCards.list.useQuery(undefined, {
    enabled: Boolean(statement.soaUnavailable),
  });
  const categorize = useCategorizeWithAiActions();
  const [pdfOpen, setPdfOpen] = useState(false);
  const [paymentOpen, setPaymentOpen] = useState(false);

  const dueEntries = useMemo(
    () =>
      (dues ?? []).map((due) => ({
        id: due.id,
        issuerId: due.issuerId,
        cardLast4: due.cardLast4,
        dueDateYmd: due.dueDateYmd,
        paidAt: due.paidAt,
        skippedAt: due.skippedAt,
        source: due.source,
        statementPeriodKey: due.statementPeriodKey,
        paidAmount: due.paidAmount,
        totalDue: due.totalDue,
        minimumDue: due.minimumDue,
      })),
    [dues],
  );

  const paid = useMemo(() => {
    if (!dues) return false;
    return isStatementMarkedPaid(statement, dueEntries);
  }, [statement, dues, dueEntries]);

  const settlement = useMemo(() => {
    if (!dues) return "unpaid" as const;
    return statementSettlementStatus(statement, dueEntries);
  }, [statement, dues, dueEntries]);

  const linkedReceipts = useMemo(
    () =>
      receiptsForStatement(
        statement,
        dueEntries,
        (receipts ?? []) as ReceiptListItem[],
      ) as ReceiptListItem[],
    [statement, dueEntries, receipts],
  );

  const txStats = useMemo(() => {
    const transactions = statement.transactions ?? [];
    const charges = transactions.reduce((sum, t) => {
      const kind = classifyTransaction(
        t.description,
        t.amount,
        t.categorySlug,
      );
      if (kind === 'purchase' || kind === 'interest' || kind === 'fee') {
        return sum + parseTransactionAmount(t.amount);
      }
      return sum;
    }, 0);
    const credits = sumTransactionsByKind(transactions, ['credit', 'payment']);
    const interest = sumTransactionsByKind(transactions, ['interest']);
    const fees = sumTransactionsByKind(transactions, ['fee']);

    return { charges, credits, interest, fees, count: transactions.length };
  }, [statement.transactions]);

  const days = daysUntilDue(statement.dueDateYmd);
  const countdown = dueCountdownLabel(days);
  const hasPdf =
    !!statement.pdfFileName &&
    statement.pdfFileName !== '—' &&
    !statement.soaUnavailable;
  const matchedCard = (cards ?? []).find(
    (card) =>
      card.issuer.toLowerCase() === statement.issuerId.toLowerCase() &&
      normalizeCardLast4(card.last4) ===
        normalizeCardLast4(statement.cardLast4),
  );
  const matchedDue = resolveDueEntryForStatement(statement, dueEntries);
  const missingSoa =
    !matchedDue?.skippedAt &&
    isMissingSoaForStatementPeriod(
      todayYmdLocal(),
      statement,
      matchedCard?.statementDay,
    );

  const urgencyVariant =
    paid || days === null
      ? ('muted' as const)
      : days < 0
        ? ('destructive' as const)
        : days <= 4
          ? ('warning' as const)
          : ('default' as const);

  const stmtMonthLabel = periodLabel(
    statement.statementMonth,
    statement.statementYear,
  );

  return (
    <div className="space-y-4">
      <Link
        href={ROUTES.dashboard.soaPeriod(periodId)}
        className="inline-flex max-w-full items-center gap-1.5 rounded-xs text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[hsl(var(--focus-ring))]"
      >
        <ArrowLeft className="size-3.5 shrink-0" />
        <span className="truncate">{period.label}</span>
      </Link>

      <DashboardPageHeader
        title={statementTitle(statement)}
        actions={
          hasPdf || txStats.count > 0 || linkedReceipts.length > 0 ? (
            <PageActionBar
              secondary={[
                ...(hasPdf && txStats.count > 0
                  ? [
                      {
                        id: "categorize-ai",
                        label: "Categorize with AI",
                        icon: <Sparkles />,
                        disabled: categorize.isPending,
                        onSelect: () => categorize.openChoiceDialog(),
                      },
                    ]
                  : []),
                ...(hasPdf && linkedReceipts.length > 0
                  ? [
                      {
                        id: "view-payment",
                        label:
                          linkedReceipts.length > 1
                            ? `View ${linkedReceipts.length} payments`
                            : "View payment",
                        icon: <Receipt />,
                        onSelect: () => setPaymentOpen(true),
                      },
                    ]
                  : []),
                ...(!hasPdf &&
                linkedReceipts.length > 0 &&
                txStats.count > 0
                  ? [
                      {
                        id: "categorize-ai",
                        label: "Categorize with AI",
                        icon: <Sparkles />,
                        disabled: categorize.isPending,
                        onSelect: () => categorize.openChoiceDialog(),
                      },
                    ]
                  : []),
              ]}
              primary={
                hasPdf ? (
                  <Button variant="outline" onClick={() => setPdfOpen(true)}>
                    <FileText />
                    View SOA
                  </Button>
                ) : linkedReceipts.length > 0 ? (
                  <ViewPaymentReceiptButton
                    count={linkedReceipts.length}
                    label="View payment"
                    className="w-auto"
                    onClick={() => setPaymentOpen(true)}
                  />
                ) : (
                  <Button
                    variant="outline"
                    onClick={() => categorize.openChoiceDialog()}
                    disabled={categorize.isPending}
                  >
                    <Sparkles />
                    Categorize with AI
                  </Button>
                )
              }
            />
          ) : null
        }
      />

      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b px-5 py-3">
          <CardChip issuerId={statement.issuerId} color={statement.cardColor} />
          <CardBankLabel
            issuerId={statement.issuerId}
            color={statement.cardColor}
            label={statement.cardDisplayLabel}
            showSwatch={false}
          />
          <span className="text-sm text-muted-foreground">{stmtMonthLabel}</span>
          <div className="flex flex-wrap items-center gap-1.5 sm:ml-auto">
            {dues ? (
              <StatementPaidBadge status={settlement} />
            ) : (
              <Skeleton className="h-5 w-20 rounded-sm" />
            )}
            {countdown && !paid && (
              <StatusBadge label={countdown} variant={urgencyVariant} />
            )}
          </div>
        </div>

        <dl className="grid grid-cols-2 gap-px bg-border sm:grid-cols-4">
          <div className="bg-card px-5 py-4">
            <dt className="text-sm text-muted-foreground">Total due</dt>
            <dd className="num mt-1 text-[28px] font-light leading-none tracking-[-0.02em] text-foreground">
              {formatDisplayAmount(statement.totalDue)}
            </dd>
          </div>
          <div className="bg-card px-5 py-4">
            <dt className="text-sm text-muted-foreground">Minimum</dt>
            <dd className="num mt-1.5 text-lg text-foreground">
              {formatDisplayAmount(statement.minimumDue)}
            </dd>
          </div>
          <div className="bg-card px-5 py-4">
            <dt className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <Calendar className="size-3.5" />
              Due
            </dt>
            <dd className="mt-1.5 text-lg text-foreground">
              {statement.dueDate ?? '—'}
            </dd>
          </div>
          <div className="bg-card px-5 py-4">
            <dt className="text-sm text-muted-foreground">Statement date</dt>
            <dd className="mt-1.5 text-lg text-foreground">
              {statement.statementDate ?? '—'}
            </dd>
          </div>
        </dl>
      </Card>

      {missingSoa ? <MissingSoaNotice /> : null}

      {matchedDue && canSkipDueEntry(matchedDue) ? (
        <Button
          variant="outline"
          onClick={() => skipMonth.mutate({ dueEntryId: matchedDue.id })}
          disabled={skipMonth.isPending || unskipMonth.isPending}
        >
          Skip
        </Button>
      ) : null}
      {matchedDue && canUnskipDueEntry(matchedDue) ? (
        <Button
          variant="outline"
          onClick={() => unskipMonth.mutate({ dueEntryId: matchedDue.id })}
          disabled={skipMonth.isPending || unskipMonth.isPending}
        >
          Unskip
        </Button>
      ) : null}

      {txStats.count > 0 && (
        <div className={statGridClassName}>
          <StatCard title="Transactions" value={txStats.count} icon={Receipt} />
          <StatCard
            title="Charges"
            value={formatPhpAmount(txStats.charges)}
            icon={TrendingUp}
          />
          <StatCard
            title="Credits"
            value={formatPhpAmount(txStats.credits)}
            icon={TrendingDown}
          />
          {(txStats.interest > 0 || txStats.fees > 0) && (
            <StatCard
              title="Interest & fees"
              value={formatPhpAmount(txStats.interest + txStats.fees)}
              icon={PhilippinePeso}
            />
          )}
        </div>
      )}

      <section className="space-y-4">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-title text-foreground">Transactions</h2>
          {txStats.count > 0 && (
            <p className="text-sm num text-muted-foreground">
              {txStats.count} {txStats.count === 1 ? 'line' : 'lines'}
            </p>
          )}
        </div>
        <SoaTransactionList
          transactions={statement.transactions ?? []}
          issuerId={statement.issuerId}
        />
      </section>

      {hasPdf && (
        <SoaPdfPreview
          open={pdfOpen}
          onOpenChange={setPdfOpen}
          title={statementTitle(statement)}
          pdfUrl={`/api/soa/pdf?statementId=${statement.id}`}
        />
      )}

      <PaymentReceiptPreview
        receipts={paymentOpen ? linkedReceipts : null}
        onOpenChange={setPaymentOpen}
      />
    </div>
  );
}

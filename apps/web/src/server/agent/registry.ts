import "server-only";

import { z } from "zod";

import { currentOverviewPeriod } from "@/features/dashboard/overview/lib/overview-period";
import { isGoogleReconnectRequiredMessage } from "@/lib/auth/google-reconnect";
import {
  formatAutomationRunSummary,
  parseAutomationRunResult,
} from "@/lib/automation-run-summary";
import { normalizeCardLast4 } from "@/lib/due/normalize";
import { todayYmdInTimezone } from "@/lib/soa/calendar-dates";
import { BANK_ISSUERS } from "@/lib/db/schema/credit-cards";
import { soaPeriodMonthKey } from "@/lib/soa/period";
import { cardIdInput } from "@/server/routers/credit-cards";
import { overviewStatsInput } from "@/server/routers/overview";
import { dueActionInput } from "@/server/routers/reminders";
import { periodInput, statementInput } from "@/server/routers/soa";
import { updateTransactionCategoryInput } from "@/server/routers/transaction-categories";
import { automationService } from "@/server/services/automation.service";
import { creditCardService } from "@/server/services/credit-card.service";
import { dueEntryService } from "@/server/services/due-entry.service";
import { overviewService } from "@/server/services/overview.service";
import { receiptService } from "@/server/services/receipt.service";
import { reminderService } from "@/server/services/reminder.service";
import { soaPeriodService } from "@/server/services/soa-period.service";
import { transactionCategoryService } from "@/server/services/transaction-category.service";

import {
  fileInput,
  NO_INPUT,
  readOperation,
  writeOperation,
  type AgentOperation,
} from "./operation";
import { ingestStatement, statementSearches } from "./statements";
import { agentSummary } from "./summary";
import {
  cardView,
  dueSummaryView,
  dueView,
  money,
  statementView,
  text,
  transactionView,
} from "./views";

const statementMonthInput = z.object({
  month: z.number().int().min(1).max(12),
  year: z.number().int().min(2000).max(2100),
});

type RunRow = {
  id: string;
  status: string;
  startedAt: Date;
  completedAt: Date | null;
  resultSummary: string | null;
  errorMessage: string | null;
};

/** A result's own message can quote a mailbox, a bot URL or a parser error, so only our count phrases go out. */
function runSummary(run: RunRow, jobType: string): string | null {
  const result = parseAutomationRunResult(jobType, run.resultSummary);
  if (typeof result !== "object" || result === null) return null;
  const isOwnWords =
    jobType === "run_soa_pipeline"
      ? !("ok" in result && result.ok === false)
      : !("message" in result && result.message);
  return isOwnWords ? formatAutomationRunSummary(jobType, result) : null;
}

function runView(run: RunRow, jobType: string) {
  return {
    id: run.id,
    status: run.status,
    started_at: run.startedAt,
    completed_at: run.completedAt,
    summary: runSummary(run, jobType),
    error: !run.errorMessage
      ? null
      : isGoogleReconnectRequiredMessage(run.errorMessage)
        ? "google_reconnect_required"
        : "failed",
  };
}

/**
 * Everything an agent token can reach. A route that is not here answers 403.
 *
 * Never list: token management, integration settings, AI keys, Google account
 * links, card create/update/delete, or any clear, bulk or period delete.
 */
export const AGENT_OPERATIONS: readonly AgentOperation[] = [
  readOperation({
    id: "summary",
    title: "Due dates, missing statements and Google status",
    path: "/api/agent/summary",
    schema: NO_INPUT,
    run: (userId) => agentSummary(userId),
  }),
  readOperation({
    id: "overview.stats",
    title: "Totals for a month or a year",
    schema: overviewStatsInput.unwrap().partial(),
    run: async (userId, input) => {
      const stats = await overviewService.getStats(userId, {
        ...currentOverviewPeriod(),
        ...input,
      });
      const { period } = stats;
      return {
        cards: stats.cards,
        unpaid_dues: stats.unpaidDues,
        statements: stats.statements,
        missing_statements: stats.missingSoaCount,
        last_statement_at: stats.lastSoaAt,
        period: period && {
          label: period.label,
          cards: period.cardCount,
          paid_cards: period.paidCardCount,
          statements: period.statementCount,
          statement_total: period.grossStatementDue,
          minimum_total: period.grossMinimumDue,
          outstanding_total: period.totalDue,
          outstanding_minimum: period.totalMinimum,
          paid_total: period.totalPaid,
          next_due_date: period.nextDueYmd,
          spend_total: period.spendTotal,
          interest_and_fees: period.interestFeesTotal,
          categories: period.analyzedCategoryRows.map((row) => ({
            category: row.slug,
            label: text(row.label),
            total: row.total,
            count: row.count,
          })),
        },
        due: stats.upcomingDues.map((due) =>
          dueSummaryView({ ...due, creditCardId: null }),
        ),
      };
    },
  }),
  readOperation({
    id: "cards.list",
    title: "Credit cards",
    schema: NO_INPUT,
    run: async (userId) => ({
      cards: (await creditCardService.list(userId)).map(cardView),
    }),
  }),
  readOperation({
    id: "cards.get",
    title: "One credit card",
    schema: cardIdInput,
    run: async (userId, { id }) => {
      const card = await creditCardService.getById(userId, id);
      return card && cardView(card);
    },
  }),
  readOperation({
    id: "dues.list",
    title: "Payment due dates",
    schema: z.object({
      status: z.enum(["unpaid", "overdue", "all"]).default("unpaid"),
    }),
    run: async (userId, { status }) => {
      const today = todayYmdInTimezone("Asia/Manila");
      const dues = await reminderService.listDueEntries(
        userId,
        status !== "all",
      );
      return {
        dues: dues
          .filter((due) => status !== "overdue" || due.dueDateYmd < today)
          .map(dueView),
      };
    },
  }),
  writeOperation({
    id: "dues.mark_paid",
    title: "Mark a due date as paid",
    risk: "high",
    schema: dueActionInput.pick({ dueEntryId: true }),
    run: async (userId, { dueEntryId }) => {
      await dueEntryService.markPaid(userId, dueEntryId);
      return { ok: true };
    },
  }),
  writeOperation({
    id: "dues.mark_unpaid",
    title: "Mark a due date as unpaid. Its payment receipts stay",
    risk: "high",
    schema: dueActionInput.pick({ dueEntryId: true }),
    run: async (userId, { dueEntryId }) => {
      await dueEntryService.markUnpaid(userId, dueEntryId, {
        keepReceipts: true,
      });
      return { ok: true };
    },
  }),
  readOperation({
    id: "statements.periods",
    title: "Statement periods",
    schema: NO_INPUT,
    run: async (userId) => ({
      periods: (await soaPeriodService.listPeriods(userId)).map((period) => ({
        id: period.id,
        label: period.label,
        from: soaPeriodMonthKey(period.fromYear, period.fromMonth),
        to: soaPeriodMonthKey(period.toYear, period.toMonth),
        cards: period.cardCount,
        paid_cards: period.paidCardCount,
        statements: period.statementCount,
        outstanding_total: period.totalDue,
        outstanding_minimum: period.totalMinimum,
        next_due_date: period.nextDueYmd,
      })),
    }),
  }),
  readOperation({
    id: "statements.list",
    title: "Statements in a period",
    schema: periodInput,
    run: async (userId, { periodId }) => {
      const period = await soaPeriodService.getPeriod(userId, periodId);
      return (
        period && {
          period: { id: period.id, label: period.label },
          statements: period.statements.map((statement) =>
            statementView(statement, period.id),
          ),
        }
      );
    },
  }),
  readOperation({
    id: "statements.get",
    title: "One statement with its transactions",
    schema: statementInput,
    run: async (userId, { periodId, statementId }) => {
      const found = await soaPeriodService.getStatement(
        userId,
        periodId,
        statementId,
      );
      return (
        found && {
          ...statementView(found.statement, periodId),
          transactions: found.statement.transactions.map(transactionView),
        }
      );
    },
  }),
  readOperation({
    id: "soa.searches",
    title: "Gmail searches that find a month's statements",
    path: "/api/agent/soa/searches",
    schema: statementMonthInput,
    run: statementSearches,
  }),
  writeOperation({
    id: "soa.ingest",
    title: "Save a statement PDF from an email",
    path: "/api/agent/soa/ingest",
    risk: "high",
    in: "form",
    schema: statementMonthInput.extend({
      file: fileInput,
      gmail_message_id: z.string().trim().min(1).max(128),
      attachment_name: z.string().trim().min(1).max(255),
      email_subject: z.string().max(200).optional(),
      issuer: z.enum(BANK_ISSUERS),
    }),
    run: ingestStatement,
  }),
  readOperation({
    id: "categories.list",
    title: "Spend categories",
    schema: NO_INPUT,
    run: async (userId) => ({
      categories: (await transactionCategoryService.listOptions(userId)).map(
        (option) => ({
          category: option.slug,
          label: text(option.label),
          custom: option.isCustom,
        }),
      ),
    }),
  }),
  readOperation({
    id: "categories.rules",
    title: "Category rules",
    schema: NO_INPUT,
    run: async (userId) => ({
      rules: (await transactionCategoryService.listRules(userId)).map(
        (rule) => ({
          id: rule.id,
          keyword: text(rule.keyword),
          category: rule.categorySlug,
          priority: rule.priority,
          source: rule.source,
        }),
      ),
    }),
  }),
  writeOperation({
    id: "transactions.set_category",
    title:
      "Set a transaction's category. Also saves a rule for that shop when learn is true",
    risk: "low",
    schema: updateTransactionCategoryInput.extend({
      learn: z.boolean().default(false),
    }),
    run: async (userId, input) => {
      const transaction =
        await transactionCategoryService.updateTransactionCategory(
          userId,
          input.transactionId,
          input,
        );
      return { transaction: transactionView(transaction) };
    },
  }),
  readOperation({
    id: "receipts.list",
    title: "Payment receipts",
    schema: NO_INPUT,
    run: async (userId) => ({
      receipts: (await receiptService.list(userId)).map((receipt) => ({
        id: receipt.id,
        due_id: receipt.dueEntryId,
        card_label: text(receipt.cardDisplayLabel) ?? text(receipt.bankLabel),
        last4:
          receipt.parsedCardLast4 &&
          normalizeCardLast4(receipt.parsedCardLast4),
        amount: receipt.parsedAmount,
        due_date: receipt.dueDateYmd,
        minimum_due: money(receipt.minimumDue),
        total_due: money(receipt.totalDue),
        payment_status: receipt.paymentStatus,
        check: receipt.aiVerdict,
        created_at: receipt.createdAt,
      })),
    }),
  }),
  readOperation({
    id: "automations.list",
    title: "Automations with their last run",
    schema: NO_INPUT,
    run: async (userId) => ({
      automations: (await automationService.list(userId)).map((job) => ({
        id: job.id,
        name: text(job.name),
        type: job.jobType,
        schedule: job.schedule,
        active: job.isActive,
        last_run_at: job.lastRunAt,
        next_run_at: job.nextRunAt,
        last_run: job.lastRun && runView(job.lastRun, job.jobType),
      })),
    }),
  }),
  readOperation({
    id: "automations.runs",
    title: "Automation run history",
    schema: z.object({
      jobId: z.string().uuid().optional(),
      limit: z.number().int().min(1).max(100).default(20),
    }),
    run: async (userId, input) => ({
      runs: (await automationService.listRuns(userId, input)).map((run) => ({
        ...runView(run, run.job.jobType),
        automation_id: run.jobId,
        automation: text(run.job.name),
      })),
    }),
  }),
];

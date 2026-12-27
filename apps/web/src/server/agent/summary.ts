import "server-only";

import { and, desc, eq } from "drizzle-orm";

import { isGoogleReconnectRequiredMessage } from "@/lib/auth/google-reconnect";
import { targetStatementMonthForCard } from "@/lib/credit-cards/billing-cycle";
import { db } from "@/lib/db";
import {
  accounts,
  automationJobs,
  automationRuns,
  integrations,
} from "@/lib/db/schema";
import { normalizeCardLast4 } from "@/lib/due/normalize";
import { daysUntilYmd } from "@/lib/reminders/reminder-status";
import { todayYmdInTimezone } from "@/lib/soa/calendar-dates";
import { soaPeriodMonthKey } from "@/lib/soa/period";
import { creditCardService } from "@/server/services/credit-card.service";
import { loadDueEntryRows } from "@/server/services/user-rows.service";

import { cardLabel, dueSummaryView } from "./views";

const DUE_WINDOW_DAYS = 45;
const MAX_DUE = 30;

/**
 * Read from saved rows only. The live check refreshes a Google token over the
 * network, so this uses the last statement run instead: it needs a new sign-in
 * when that run failed on Google and no one has reconnected since.
 */
async function googleStatus(userId: string) {
  const [linked, gmail, [lastRun]] = await Promise.all([
    db.query.accounts.findMany({
      where: and(eq(accounts.userId, userId), eq(accounts.provider, "google")),
      columns: { refreshToken: true },
    }),
    db.query.integrations.findFirst({
      where: and(
        eq(integrations.userId, userId),
        eq(integrations.provider, "gmail"),
      ),
      columns: { updatedAt: true },
    }),
    db
      .select({
        startedAt: automationRuns.startedAt,
        errorMessage: automationRuns.errorMessage,
      })
      .from(automationRuns)
      .innerJoin(automationJobs, eq(automationJobs.id, automationRuns.jobId))
      .where(
        and(
          eq(automationRuns.userId, userId),
          eq(automationJobs.jobType, "run_soa_pipeline"),
        ),
      )
      .orderBy(desc(automationRuns.startedAt))
      .limit(1),
  ]);
  if (linked.length === 0) return { connected: false, needs_reauth: false };

  const failedOnGoogle =
    lastRun != null &&
    isGoogleReconnectRequiredMessage(lastRun.errorMessage ?? "") &&
    (gmail == null || gmail.updatedAt < lastRun.startedAt);
  return {
    connected: true,
    needs_reauth: failedOnGoogle || linked.every((row) => !row.refreshToken),
  };
}

export async function agentSummary(userId: string) {
  const today = todayYmdInTimezone("Asia/Manila");
  const [dues, cards, google] = await Promise.all([
    loadDueEntryRows(userId),
    creditCardService.list(userId),
    googleStatus(userId),
  ]);

  const due = dues
    .map((row) => ({ row, days: daysUntilYmd(row.dueDateYmd, today) }))
    .filter(
      ({ row, days }) =>
        days <= DUE_WINDOW_DAYS && (days >= 0 || row.paidAt == null),
    )
    // Nearest first, so an old unpaid row never pushes out this week's.
    .sort((a, b) => Math.abs(a.days) - Math.abs(b.days))
    .slice(0, MAX_DUE)
    .sort((a, b) => a.days - b.days)
    .map(({ row }) => dueSummaryView(row));

  const missing = cards
    .filter((card) => card.soaMissing)
    .map((card) => {
      const { year, month } = targetStatementMonthForCard(
        today,
        card.gmailMonthOffset ?? 0,
      );
      return {
        card_label: cardLabel(card.label, card.issuer),
        last4: normalizeCardLast4(card.last4),
        month: soaPeriodMonthKey(year, month),
      };
    });

  return {
    as_of: new Date().toISOString(),
    currency: "PHP",
    due,
    missing_statements: missing,
    google,
  };
}

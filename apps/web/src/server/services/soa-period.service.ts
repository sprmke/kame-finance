import { and, desc, eq, inArray, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { dueEntries, soaPeriods, soaStatements } from "@/lib/db/schema";
import {
  computeOutstandingTotals,
  computeTotalPaid,
  type DuePaymentLookupRow,
} from "@/lib/soa/outstanding";
import { isReadOnlyRequest } from "@/server/lib/request-cache";

import { enrichDueEntriesWithSoaPeriod } from "./due-statement-period.service";
import { ensureDueEntryCardIdentity } from "./statement-card-identity.service";
import {
  loadDueEntryRows,
  loadSoaStatementRows,
  withoutDuplicateStatements,
} from "./user-rows.service";

import { transactionCategoryService } from "./transaction-category.service";
import { creditCardService } from "./credit-card.service";
import { soaPersistService } from "./soa-persist.service";

type CardIdentity = {
  color: string | null;
  label: string | null;
};

type CardIdentityLookup = Map<string, CardIdentity>;

async function loadCardIdentityLookup(
  userId: string,
): Promise<CardIdentityLookup> {
  const cards = await creditCardService.list(userId);
  const lookup = new Map<string, CardIdentity>();

  for (const card of cards) {
    const identity: CardIdentity = {
      color: card.color ?? null,
      label: card.label ?? null,
    };
    lookup.set(card.id, identity);
    lookup.set(`${card.issuer.toLowerCase()}:${card.last4}`, identity);
  }

  return lookup;
}

function cardIdentityForStatement(
  lookup: CardIdentityLookup,
  statement: {
    creditCardId: string | null;
    issuerId: string;
    cardLast4: string;
  },
): CardIdentity {
  if (statement.creditCardId) {
    const byId = lookup.get(statement.creditCardId);
    if (byId) return byId;
  }
  return (
    lookup.get(`${statement.issuerId.toLowerCase()}:${statement.cardLast4}`) ?? {
      color: null,
      label: null,
    }
  );
}

export type SoaPeriodMode = "single" | "range";

export type SoaPeriodRecord = typeof soaPeriods.$inferSelect;

function monthOrdinal(month: number, year: number): number {
  return year * 12 + month;
}

function statementMonthOrdinalExpr() {
  return sql<number>`${soaStatements.statementYear} * 12 + ${soaStatements.statementMonth}`;
}

function statementsInPeriodWhere(
  userId: string,
  fromMonth: number,
  fromYear: number,
  toMonth: number,
  toYear: number,
) {
  const fromOrd = monthOrdinal(fromMonth, fromYear);
  const toOrd = monthOrdinal(toMonth, toYear);

  return and(
    eq(soaStatements.userId, userId),
    sql`${statementMonthOrdinalExpr()} >= ${fromOrd}`,
    sql`${statementMonthOrdinalExpr()} <= ${toOrd}`,
  );
}

function isMonthInRange(
  month: number,
  year: number,
  fromMonth: number,
  fromYear: number,
  toMonth: number,
  toYear: number,
): boolean {
  const value = monthOrdinal(month, year);
  return (
    value >= monthOrdinal(fromMonth, fromYear) &&
    value <= monthOrdinal(toMonth, toYear)
  );
}

function periodLabel(month: number, year: number): string {
  const names = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ];
  const name = names[month - 1];
  return name ? `${name} ${year}` : `${month}/${year}`;
}

export function formatSoaPeriodRange(period: {
  mode: string;
  fromMonth: number;
  fromYear: number;
  toMonth: number;
  toYear: number;
}): string {
  if (
    period.mode === "single" ||
    (period.fromMonth === period.toMonth && period.fromYear === period.toYear)
  ) {
    return periodLabel(period.fromMonth, period.fromYear);
  }
  return `${periodLabel(period.fromMonth, period.fromYear)} → ${periodLabel(period.toMonth, period.toYear)}`;
}

export function isMultiMonthPeriod(period: {
  mode: string;
  fromMonth: number;
  fromYear: number;
  toMonth: number;
  toYear: number;
}): boolean {
  if (period.mode === "range") return true;
  return (
    period.fromMonth !== period.toMonth || period.fromYear !== period.toYear
  );
}

function monthCoveredByMultiMonthPeriod(
  month: number,
  year: number,
  periods: SoaPeriodRecord[],
): boolean {
  return periods.some(
    (p) =>
      isMultiMonthPeriod(p) &&
      isMonthInRange(month, year, p.fromMonth, p.fromYear, p.toMonth, p.toYear),
  );
}

function redundantSinglePeriodIds(periods: SoaPeriodRecord[]): string[] {
  const multiMonth = periods.filter(isMultiMonthPeriod);
  if (multiMonth.length === 0) return [];

  return periods
    .filter((p) => !isMultiMonthPeriod(p))
    .filter((p) =>
      monthCoveredByMultiMonthPeriod(p.fromMonth, p.fromYear, multiMonth),
    )
    .map((p) => p.id);
}

function findCoveringMultiMonthPeriod(
  month: number,
  year: number,
  periods: SoaPeriodRecord[],
): SoaPeriodRecord | undefined {
  return periods.find(
    (p) =>
      isMultiMonthPeriod(p) &&
      isMonthInRange(month, year, p.fromMonth, p.fromYear, p.toMonth, p.toYear),
  );
}

type PeriodStatsInputs = {
  statements: (typeof soaStatements.$inferSelect)[];
  dueRows: DuePaymentLookupRow[];
};

/**
 * Statement and due rows are identical for every period of a user, so load them
 * once and let each period filter in memory rather than re-scanning per period.
 */
async function loadPeriodStatsInputs(
  userId: string,
): Promise<PeriodStatsInputs> {
  await ensureDueEntryCardIdentity(userId);

  const [statements, dues] = await Promise.all([
    loadSoaStatementRows(userId),
    loadDueEntryRows(userId),
  ]);

  const enrichedDues = await enrichDueEntriesWithSoaPeriod(userId, dues);
  const dueRows: DuePaymentLookupRow[] = enrichedDues.map((due) => ({
    issuerId: due.issuerId,
    cardLast4: due.cardLast4,
    dueDateYmd: due.dueDateYmd,
    statementPeriodKey: due.statementPeriodKey,
    bankLabel: due.bankLabel,
    cardDisplayLabel: due.cardDisplayLabel,
    paidAt: due.paidAt,
    paidAmount: due.paidAmount,
    totalDue: due.totalDue,
    minimumDue: due.minimumDue,
  }));

  return { statements, dueRows };
}

function periodStatsFrom(
  { statements, dueRows }: PeriodStatsInputs,
  period: SoaPeriodRecord,
) {
  const inRange = statements.filter((s) =>
    isMonthInRange(
      s.statementMonth,
      s.statementYear,
      period.fromMonth,
      period.fromYear,
      period.toMonth,
      period.toYear,
    ),
  );

  const outstanding = computeOutstandingTotals(inRange, dueRows);

  return {
    cardCount: outstanding.cardCount,
    paidCardCount: outstanding.paidCardCount,
    minimumMetCardCount: outstanding.minimumMetCardCount,
    statementCount: inRange.length,
    totalDue: outstanding.totalDue,
    totalMinimum: outstanding.totalMinimum,
    grossStatementDue: outstanding.grossStatementDue,
    grossMinimumDue: outstanding.grossMinimumDue,
    totalPaid: computeTotalPaid(inRange, dueRows),
    nextDueYmd: outstanding.nextDueYmd,
    periodCards: outstanding.cards,
  };
}

async function aggregatePeriodStats(userId: string, period: SoaPeriodRecord) {
  return periodStatsFrom(await loadPeriodStatsInputs(userId), period);
}

export const soaPeriodService = {
  /** Drop single-month periods that fall inside an existing range period. */
  async pruneRedundantSinglePeriods(userId: string) {
    const periods = await db.query.soaPeriods.findMany({
      where: eq(soaPeriods.userId, userId),
    });
    const deleteIds = redundantSinglePeriodIds(periods);
    if (deleteIds.length === 0) return { removed: 0 };

    await db.delete(soaPeriods).where(inArray(soaPeriods.id, deleteIds));
    return { removed: deleteIds.length };
  },

  async ensureBackfillFromStatements(userId: string) {
    if (isReadOnlyRequest()) return;
    const [statements, existing] = await Promise.all([
      loadSoaStatementRows(userId),
      db.query.soaPeriods.findMany({
        where: eq(soaPeriods.userId, userId),
      }),
    ]);
    const existingKeys = new Set(
      existing.map(
        (p) => `${p.fromYear}-${p.fromMonth}-${p.toYear}-${p.toMonth}`,
      ),
    );

    const monthKeys = new Map<string, { month: number; year: number }>();
    for (const s of statements) {
      const key = `${s.statementYear}-${s.statementMonth}`;
      if (!monthKeys.has(key)) {
        monthKeys.set(key, {
          month: s.statementMonth,
          year: s.statementYear,
        });
      }
    }

    for (const { month, year } of monthKeys.values()) {
      if (monthCoveredByMultiMonthPeriod(month, year, existing)) continue;

      const rangeKey = `${year}-${month}-${year}-${month}`;
      if (existingKeys.has(rangeKey)) continue;
      await db.insert(soaPeriods).values({
        userId,
        mode: "single",
        fromMonth: month,
        fromYear: year,
        toMonth: month,
        toYear: year,
        lastRunAt: new Date(),
      });
      existingKeys.add(rangeKey);
    }
  },

  async listPeriods(userId: string) {
    await soaPersistService.collapseDuplicateStatements(userId);
    await this.ensureBackfillFromStatements(userId);

    const [periods, statsInputs] = await Promise.all([
      db.query.soaPeriods.findMany({
        where: eq(soaPeriods.userId, userId),
        orderBy: [
          desc(soaPeriods.lastRunAt),
          desc(soaPeriods.fromYear),
          desc(soaPeriods.fromMonth),
          desc(soaPeriods.createdAt),
        ],
      }),
      loadPeriodStatsInputs(userId),
    ]);

    const multiMonthPeriods = periods.filter(isMultiMonthPeriod);

    return periods.map((period) => {
      const coveringRange = isMultiMonthPeriod(period)
        ? null
        : findCoveringMultiMonthPeriod(
            period.fromMonth,
            period.fromYear,
            multiMonthPeriods,
          );

      return {
        ...period,
        label: formatSoaPeriodRange(period),
        withinRangeLabel: coveringRange
          ? formatSoaPeriodRange(coveringRange)
          : null,
        ...periodStatsFrom(statsInputs, period),
      };
    });
  },

  async getStatement(userId: string, periodId: string, statementId: string) {
    const period = await db.query.soaPeriods.findFirst({
      where: and(eq(soaPeriods.id, periodId), eq(soaPeriods.userId, userId)),
    });
    if (!period) return null;

    const statement = await db.query.soaStatements.findFirst({
      where: and(
        eq(soaStatements.id, statementId),
        eq(soaStatements.userId, userId),
      ),
      with: { transactions: true },
    });
    if (!statement) return null;

    const inRange = isMonthInRange(
      statement.statementMonth,
      statement.statementYear,
      period.fromMonth,
      period.fromYear,
      period.toMonth,
      period.toYear,
    );
    if (!inRange) return null;

    const transactions = await transactionCategoryService.enrichTransactions(
      userId,
      statement.transactions,
    );
    const cardLookup = await loadCardIdentityLookup(userId);
    const identity = cardIdentityForStatement(cardLookup, statement);

    return {
      period: {
        ...period,
        label: formatSoaPeriodRange(period),
      },
      statement: {
        ...statement,
        transactions,
        cardColor: identity.color,
        cardDisplayLabel: identity.label,
      },
    };
  },

  async getPeriod(userId: string, periodId: string) {
    const period = await db.query.soaPeriods.findFirst({
      where: and(eq(soaPeriods.id, periodId), eq(soaPeriods.userId, userId)),
    });
    if (!period) return null;

    await soaPersistService.collapseDuplicateStatements(userId);

    const statements = withoutDuplicateStatements(
      await db.query.soaStatements.findMany({
        where: statementsInPeriodWhere(
          userId,
          period.fromMonth,
          period.fromYear,
          period.toMonth,
          period.toYear,
        ),
        orderBy: [desc(soaStatements.createdAt)],
        with: { transactions: true },
      }),
    );

    const stats = await aggregatePeriodStats(userId, period);
    const cardLookup = await loadCardIdentityLookup(userId);

    const enrichedStatements = await Promise.all(
      statements.map(async (statement) => {
        const identity = cardIdentityForStatement(cardLookup, statement);
        return {
          ...statement,
          cardColor: identity.color,
          cardDisplayLabel: identity.label,
          transactions: await transactionCategoryService.enrichTransactions(
            userId,
            statement.transactions,
          ),
        };
      }),
    );

    return {
      ...period,
      label: formatSoaPeriodRange(period),
      ...stats,
      statements: enrichedStatements,
    };
  },

  /** Statements and due rows for an arbitrary month or year window. */
  async loadRangeBundle(
    userId: string,
    range: {
      fromMonth: number;
      fromYear: number;
      toMonth: number;
      toYear: number;
    },
  ) {
    await soaPersistService.collapseDuplicateStatements(userId);

    const [statements, statsInputs, cardLookup] = await Promise.all([
      db.query.soaStatements.findMany({
        where: statementsInPeriodWhere(
          userId,
          range.fromMonth,
          range.fromYear,
          range.toMonth,
          range.toYear,
        ),
        orderBy: [desc(soaStatements.createdAt)],
        with: { transactions: true },
      }),
      loadPeriodStatsInputs(userId),
      loadCardIdentityLookup(userId),
    ]);

    const enrichedStatements = await Promise.all(
      statements.map(async (statement) => {
        const identity = cardIdentityForStatement(cardLookup, statement);
        return {
          ...statement,
          cardColor: identity.color,
          cardDisplayLabel: identity.label,
          transactions: await transactionCategoryService.enrichTransactions(
            userId,
            statement.transactions,
          ),
        };
      }),
    );

    return {
      statements: enrichedStatements,
      dueRows: statsInputs.dueRows,
    };
  },

  /** Return the period the user just ran — do not redirect singles into a covering range. */
  async resolveNavigationPeriodId(
    _userId: string,
    period: SoaPeriodRecord,
  ): Promise<string> {
    return period.id;
  },

  async upsertPeriod(
    userId: string,
    input: {
      mode: SoaPeriodMode;
      fromMonth: number;
      fromYear: number;
      toMonth: number;
      toYear: number;
      notifyTelegram: boolean;
      notifySlack: boolean;
      createCalendar: boolean;
    },
  ) {
    const allPeriods = await db.query.soaPeriods.findMany({
      where: eq(soaPeriods.userId, userId),
    });

    const existing = allPeriods.find(
      (period) =>
        period.fromMonth === input.fromMonth &&
        period.fromYear === input.fromYear &&
        period.toMonth === input.toMonth &&
        period.toYear === input.toYear,
    );

    if (existing) {
      const [updated] = await db
        .update(soaPeriods)
        .set({
          mode: input.mode,
          notifyTelegram: input.notifyTelegram,
          notifySlack: input.notifySlack,
          createCalendar: input.createCalendar,
          lastRunAt: new Date(),
        })
        .where(eq(soaPeriods.id, existing.id))
        .returning();

      return updated!;
    }

    const [created] = await db
      .insert(soaPeriods)
      .values({
        userId,
        mode: input.mode,
        fromMonth: input.fromMonth,
        fromYear: input.fromYear,
        toMonth: input.toMonth,
        toYear: input.toYear,
        notifyTelegram: input.notifyTelegram,
        notifySlack: input.notifySlack,
        createCalendar: input.createCalendar,
        lastRunAt: new Date(),
      })
      .returning();

    return created!;
  },

  /** The period that shows this month, created with the default settings when there is none. */
  async ensurePeriodForMonth(
    userId: string,
    { month, year }: { month: number; year: number },
  ): Promise<string> {
    const find = async () => {
      const periods = await db.query.soaPeriods.findMany({
        where: eq(soaPeriods.userId, userId),
        orderBy: [desc(soaPeriods.createdAt)],
      });
      const covering = periods.filter((p) =>
        isMonthInRange(
          month,
          year,
          p.fromMonth,
          p.fromYear,
          p.toMonth,
          p.toYear,
        ),
      );
      return (covering.find((p) => p.mode === "single") ?? covering[0])?.id;
    };

    const existing = await find();
    if (existing) return existing;
    await db
      .insert(soaPeriods)
      .values({
        userId,
        fromMonth: month,
        fromYear: year,
        toMonth: month,
        toYear: year,
        lastRunAt: new Date(),
      })
      .onConflictDoNothing();
    return (await find())!;
  },

  async updatePeriod(
    userId: string,
    periodId: string,
    input: {
      notifyTelegram?: boolean;
      notifySlack?: boolean;
      createCalendar?: boolean;
    },
  ) {
    const [updated] = await db
      .update(soaPeriods)
      .set(input)
      .where(and(eq(soaPeriods.id, periodId), eq(soaPeriods.userId, userId)))
      .returning();
    return updated ?? null;
  },

  async deletePeriod(userId: string, periodId: string) {
    const period = await db.query.soaPeriods.findFirst({
      where: and(eq(soaPeriods.id, periodId), eq(soaPeriods.userId, userId)),
    });
    if (!period) return { removed: 0 };

    const statements = await db.query.soaStatements.findMany({
      where: eq(soaStatements.userId, userId),
    });

    const deleteIds = statements
      .filter((s) =>
        isMonthInRange(
          s.statementMonth,
          s.statementYear,
          period.fromMonth,
          period.fromYear,
          period.toMonth,
          period.toYear,
        ),
      )
      .map((s) => s.id);

    if (deleteIds.length > 0) {
      await db
        .delete(soaStatements)
        .where(inArray(soaStatements.id, deleteIds));
    }

    await db
      .delete(soaPeriods)
      .where(and(eq(soaPeriods.id, periodId), eq(soaPeriods.userId, userId)));

    return { removed: deleteIds.length };
  },
};

/**
 * Mark zero-balance due entries as paid, clear receipt links, suppress
 * reminders, and reconcile Google Calendar paid status.
 *
 * Usage:
 *   DRY_RUN=1 bun --env-file=apps/web/.env.local run scripts/fix-zero-balance-dues.ts
 *   bun --env-file=apps/web/.env.local run scripts/fix-zero-balance-dues.ts
 *   USER_ID=<uuid> bun --env-file=apps/web/.env.local run scripts/fix-zero-balance-dues.ts
 */
import { eq } from "drizzle-orm";

import { db } from "../apps/web/src/lib/db";
import { dueEntries } from "../apps/web/src/lib/db/schema";
import { isZeroBalanceStatement } from "../apps/web/src/lib/soa/paid-status";
import { googleCalendarService } from "../apps/web/src/server/services/google-calendar.service";
import { reminderLogService } from "../apps/web/src/server/services/reminder-log.service";

const dryRun = (process.env.DRY_RUN ?? "").trim() === "1";
const userIdFilter = process.env.USER_ID?.trim() || null;

async function main() {
  const rows = await db.query.dueEntries.findMany({
    where: userIdFilter ? eq(dueEntries.userId, userIdFilter) : undefined,
    columns: {
      id: true,
      userId: true,
      issuerId: true,
      cardLast4: true,
      dueDateYmd: true,
      totalDue: true,
      minimumDue: true,
      paidAt: true,
      paidAmount: true,
      receiptId: true,
      creditCardId: true,
    },
  });

  const targets = rows.filter((row) =>
    isZeroBalanceStatement({
      totalDue: row.totalDue,
      minimumDue: row.minimumDue,
    }),
  );

  let markedPaid = 0;
  let clearedReceipt = 0;
  let skipped = 0;
  const usersToReconcile = new Set<string>();

  for (const row of targets) {
    const needsPaid = !row.paidAt;
    const needsClearReceipt = row.receiptId != null;
    if (!needsPaid && !needsClearReceipt) {
      skipped++;
      usersToReconcile.add(row.userId);
      continue;
    }

    console.log(
      [
        dryRun ? "[dry-run]" : "[update]",
        row.issuerId,
        row.cardLast4,
        row.dueDateYmd,
        needsPaid ? "set paidAt" : null,
        needsClearReceipt ? `clear receiptId=${row.receiptId}` : null,
      ]
        .filter(Boolean)
        .join(" "),
    );

    usersToReconcile.add(row.userId);

    if (dryRun) {
      if (needsPaid) markedPaid++;
      if (needsClearReceipt) clearedReceipt++;
      continue;
    }

    await db
      .update(dueEntries)
      .set({
        ...(needsPaid
          ? { paidAt: new Date(), paidAmount: row.paidAmount ?? "0.00" }
          : {}),
        ...(needsClearReceipt ? { receiptId: null } : {}),
      })
      .where(eq(dueEntries.id, row.id));

    if (needsPaid) {
      markedPaid++;
      await reminderLogService.suppressForDueEntry(
        row.userId,
        {
          issuerId: row.issuerId,
          cardLast4: row.cardLast4,
          dueDateYmd: row.dueDateYmd,
        },
        Math.max(0, Number(process.env.DUE_REMINDERS_WINDOW_DAYS ?? "4") || 4) +
          2,
      );
    }
    if (needsClearReceipt) clearedReceipt++;
  }

  let calendarPaid = 0;
  let calendarErrors: string[] = [];
  if (!dryRun) {
    for (const userId of usersToReconcile) {
      const result = await googleCalendarService.reconcileDueEvents(userId);
      calendarPaid += result.paid;
      if (result.error) calendarErrors.push(`${userId}: ${result.error}`);
    }
  }

  console.log(
    JSON.stringify(
      {
        dryRun,
        userId: userIdFilter,
        zeroBalanceRows: targets.length,
        markedPaid,
        clearedReceipt,
        alreadyClean: skipped,
        usersReconciled: usersToReconcile.size,
        calendarPaid,
        calendarErrors,
      },
      null,
      2,
    ),
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

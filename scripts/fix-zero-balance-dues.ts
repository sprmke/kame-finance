/**
 * Mark zero-balance due entries as paid and clear any receipt link.
 *
 * Zero total/minimum SOA cycles need no payment proof. Prior-cycle receipts
 * must not stay attached via due.receiptId.
 *
 * Usage:
 *   DRY_RUN=1 bun run scripts/fix-zero-balance-dues.ts
 *   bun run scripts/fix-zero-balance-dues.ts
 *   USER_ID=<uuid> bun run scripts/fix-zero-balance-dues.ts
 */
import { eq } from "drizzle-orm";

import { db } from "../apps/web/src/lib/db";
import { dueEntries } from "../apps/web/src/lib/db/schema";
import { isZeroBalanceStatement } from "../apps/web/src/lib/soa/paid-status";

const dryRun = (process.env.DRY_RUN ?? "").trim() === "1";
const userId = process.env.USER_ID?.trim() || null;

async function main() {
  const rows = await db.query.dueEntries.findMany({
    where: userId ? eq(dueEntries.userId, userId) : undefined,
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

  for (const row of targets) {
    const needsPaid = !row.paidAt;
    const needsClearReceipt = row.receiptId != null;
    if (!needsPaid && !needsClearReceipt) {
      skipped++;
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

    if (needsPaid) markedPaid++;
    if (needsClearReceipt) clearedReceipt++;
  }

  console.log(
    JSON.stringify(
      {
        dryRun,
        userId,
        zeroBalanceRows: targets.length,
        markedPaid,
        clearedReceipt,
        alreadyClean: skipped,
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

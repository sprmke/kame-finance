import { and, eq } from "drizzle-orm";

import { normalizeCardLast4 } from "@/lib/due/normalize";
import { parseDueDateToYmd } from "@/lib/due/parse-due-date";
import { formatInterestCharges } from "@/lib/soa/interest-charges";
import { dueEntryKey } from "@/lib/soa/outstanding";
import { dueStatementAmountKey } from "@/lib/soa/due-statement-match";
import { isZeroBalanceStatement } from "@/lib/soa/paid-status";
import { db } from "@/lib/db";
import { creditCards, dueEntries } from "@/lib/db/schema";

import { googleCalendarService } from "./google-calendar.service";
import { reminderLogService } from "./reminder-log.service";
import { invalidateDueEntryRows } from "./user-rows.service";

type SoaRow = {
  issuerId: string;
  cardLast4: string;
  bankLabel: string;
  cardDisplayLabel?: string;
  fullPan?: string;
  dueDate: string;
  minimumDue: string;
  totalDue: string;
  contactLine?: string;
  soaUnavailable?: boolean;
  transactions?: { date: string; description: string; amount: string }[];
};

export type DueUpsertResult = {
  added: number;
  updated: number;
  skipped: number;
};

export const dueEntryUpsertService = {
  async upsertFromSoaRows(
    userId: string,
    rows: SoaRow[],
  ): Promise<DueUpsertResult> {
    const userCards = await db.query.creditCards.findMany({
      where: eq(creditCards.userId, userId),
    });
    const cardByKey = new Map(
      userCards.map((c) => [
        `${c.issuer.toLowerCase()}:${normalizeCardLast4(c.last4)}`,
        c,
      ]),
    );

    const existingRows = await db.query.dueEntries.findMany({
      where: eq(dueEntries.userId, userId),
    });
    const byKey = new Map(
      existingRows.map((d) => [
        dueEntryKey(d.issuerId, d.cardLast4, d.dueDateYmd),
        d,
      ]),
    );
    const byAmount = new Map<string, (typeof existingRows)[number]>();
    const expectedByCardMonth = new Map<
      string,
      (typeof existingRows)[number]
    >();
    for (const d of existingRows) {
      const amountKey = dueStatementAmountKey(
        d.issuerId,
        d.dueDateYmd,
        d.totalDue,
      );
      if (amountKey) byAmount.set(amountKey, d);
      if (d.source === "expected" && d.creditCardId) {
        expectedByCardMonth.set(
          `${d.creditCardId}:${d.dueDateYmd.slice(0, 7)}`,
          d,
        );
      }
    }

    let added = 0;
    let updated = 0;
    let skipped = 0;
    let calendarDirty = false;
    const cardsWithSoaUpsert = new Set<string>();
    const convertedExpectedIds = new Set<string>();
    const newlyPaidZeroEntries: Array<{
      issuerId: string;
      cardLast4: string;
      dueDateYmd: string;
      creditCardId: string | null;
    }> = [];

    for (const r of rows) {
      if (r.soaUnavailable) {
        skipped++;
        continue;
      }
      const ymd = parseDueDateToYmd(r.dueDate);
      if (!ymd) {
        skipped++;
        continue;
      }

      const issuerId = r.issuerId.trim().toLowerCase();
      const cardLast4 = normalizeCardLast4(r.cardLast4);

      const amountKey = dueStatementAmountKey(issuerId, ymd, r.totalDue);
      const card = cardByKey.get(`${issuerId}:${cardLast4}`);

      const values = {
        issuerId,
        cardLast4,
        bankLabel: r.bankLabel,
        cardDisplayLabel: card?.label ?? r.cardDisplayLabel ?? null,
        fullPan: r.fullPan?.trim() || card?.fullPan || null,
        dueDate: r.dueDate,
        dueDateYmd: ymd,
        minimumDue: r.minimumDue,
        totalDue: r.totalDue,
        interestCharges: formatInterestCharges(r.transactions) ?? null,
        contactLine: r.contactLine?.trim() || card?.contactLine || null,
        creditCardId: card?.id ?? null,
        source: "soa",
      };

      // Exact identity (issuer + card + due date) must win over the amount-based
      // fallback. The amount key intentionally omits card last-4 to repair rows
      // where last-4 detection failed, but checking it first meant two different
      // cards from the same issuer with the same due date and total due could
      // collide — the second row would silently take over the first card's due
      // entry (and its `paidAt`), making an unpaid card show up as "Paid".
      const key = dueEntryKey(issuerId, cardLast4, ymd);
      const existing =
        byKey.get(key) ??
        (amountKey ? byAmount.get(amountKey) : undefined) ??
        (card
          ? expectedByCardMonth.get(`${card.id}:${ymd.slice(0, 7)}`)
          : undefined);

      const zeroBalance = isZeroBalanceStatement({
        totalDue: r.totalDue,
        minimumDue: r.minimumDue,
      });

      if (!existing) {
        const [inserted] = await db
          .insert(dueEntries)
          .values({
            userId,
            ...values,
            // Zero due needs no payment receipt — mark paid without linking one.
            ...(zeroBalance
              ? { paidAt: new Date(), paidAmount: "0.00" }
              : {}),
          })
          .returning();
        byKey.set(key, inserted!);
        if (card?.id) cardsWithSoaUpsert.add(card.id);
        added++;
        calendarDirty = true;
        if (zeroBalance) {
          newlyPaidZeroEntries.push({
            issuerId,
            cardLast4,
            dueDateYmd: ymd,
            creditCardId: card?.id ?? null,
          });
        }
        continue;
      }

      if (existing.source === "expected") convertedExpectedIds.add(existing.id);

      const newlyPaidZero = zeroBalance && !existing.paidAt;
      const paidAt =
        existing.paidAt ?? (zeroBalance ? new Date() : null);
      const paidAmount =
        existing.paidAmount ?? (zeroBalance ? "0.00" : null);
      const clearingSkip = Boolean(existing.skippedAt);

      // Newly auto-paid zero balances must refresh calendar (paidAt was null).
      if (
        existing.dueDateYmd !== ymd ||
        existing.paidAt ||
        newlyPaidZero ||
        clearingSkip
      ) {
        calendarDirty = true;
      }

      await db
        .update(dueEntries)
        .set({
          ...values,
          paidAt,
          paidAmount,
          skippedAt: null,
          // Zero-balance cycles need no payment proof — drop any prior-cycle link.
          receiptId: zeroBalance ? null : existing.receiptId,
        })
        .where(
          and(eq(dueEntries.id, existing.id), eq(dueEntries.userId, userId)),
        );

      if (clearingSkip && !zeroBalance) {
        const windowDays = await reminderSuppressWindowDays(
          userId,
          card?.id ?? existing.creditCardId ?? null,
        );
        await reminderLogService.clearForDueEntry(
          userId,
          {
            issuerId,
            cardLast4,
            dueDateYmd: ymd,
          },
          windowDays,
        );
        try {
          await googleCalendarService.markEventsUnpaid(userId, existing);
        } catch {
          // Calendar is optional.
        }
      }
      if (card?.id) cardsWithSoaUpsert.add(card.id);
      updated++;
      if (newlyPaidZero) {
        newlyPaidZeroEntries.push({
          issuerId,
          cardLast4,
          dueDateYmd: ymd,
          creditCardId: card?.id ?? existing.creditCardId ?? null,
        });
      }
    }

    if (cardsWithSoaUpsert.size > 0) {
      const removedEstimate = existingRows.some(
        (entry) =>
          entry.source === "expected" &&
          entry.creditCardId != null &&
          cardsWithSoaUpsert.has(entry.creditCardId) &&
          !convertedExpectedIds.has(entry.id),
      );
      if (removedEstimate) calendarDirty = true;
      for (const cardId of cardsWithSoaUpsert) {
        await db
          .delete(dueEntries)
          .where(
            and(
              eq(dueEntries.userId, userId),
              eq(dueEntries.creditCardId, cardId),
              eq(dueEntries.source, "expected"),
            ),
          );
      }
    }

    if (added > 0 || updated > 0 || cardsWithSoaUpsert.size > 0) {
      invalidateDueEntryRows();
    }

    for (const entry of newlyPaidZeroEntries) {
      const windowDays = await reminderSuppressWindowDays(
        userId,
        entry.creditCardId,
      );
      await reminderLogService.suppressForDueEntry(
        userId,
        {
          issuerId: entry.issuerId,
          cardLast4: entry.cardLast4,
          dueDateYmd: entry.dueDateYmd,
        },
        windowDays,
      );
    }

    if (calendarDirty) {
      await googleCalendarService.reconcileDueEvents(userId);
    }

    return { added, updated, skipped };
  },
};

async function reminderSuppressWindowDays(
  userId: string,
  creditCardId: string | null,
): Promise<number> {
  if (creditCardId) {
    const card = await db.query.creditCards.findFirst({
      where: and(
        eq(creditCards.id, creditCardId),
        eq(creditCards.userId, userId),
      ),
      columns: { reminderWindowDays: true },
    });
    if (card?.reminderWindowDays != null) {
      return card.reminderWindowDays + 2;
    }
  }
  return (
    Math.max(0, Number(process.env.DUE_REMINDERS_WINDOW_DAYS ?? "4") || 4) + 2
  );
}

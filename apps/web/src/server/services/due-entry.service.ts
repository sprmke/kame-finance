import { TRPCError } from "@trpc/server";
import { and, eq } from "drizzle-orm";

import { canSkipDueEntry, canUnskipDueEntry } from "@/lib/due/cycle-status";
import { db } from "@/lib/db";
import { creditCards, dueEntries } from "@/lib/db/schema";

import { DueActionProgressReporter } from "./due-action-progress.service";
import { googleCalendarService } from "./google-calendar.service";
import { markPaidService } from "./mark-paid.service";
import { deleteReceiptsForDueEntry } from "./receipt-cleanup.service";
import { reminderLogService } from "./reminder-log.service";
import { invalidateDueEntryRows } from "./user-rows.service";

async function reminderWindowDays(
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

export const dueEntryService = {
  async markPaid(userId: string, dueEntryId: string, processId?: string) {
    let reporter: DueActionProgressReporter | null = null;
    if (processId) {
      reporter = await DueActionProgressReporter.create(
        userId,
        processId,
        "mark_paid",
      );
      await reporter.activate("prepare", "Loading due entry");
    }

    try {
      const entry = await db.query.dueEntries.findFirst({
        where: and(
          eq(dueEntries.id, dueEntryId),
          eq(dueEntries.userId, userId),
        ),
        columns: { source: true },
      });
      if (entry?.source === "expected") {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Wait for the SOA before marking this card as paid",
        });
      }

      await reporter?.completeStep("prepare");
      await reporter?.activate("mark", "Updating paid status");

      const result = await markPaidService.markByDueEntryId(userId, dueEntryId);

      if (!result.ok) {
        await reporter?.fail("Due entry not found");
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Due entry not found",
        });
      }

      await reporter?.completeStep("mark");
      await reporter?.activate(
        "reminders",
        result.remindersSuppressed > 0
          ? `${result.remindersSuppressed} reminder(s) silenced`
          : "Updating reminder status",
      );
      await reporter?.completeStep("reminders");
      await reporter?.activate("sync", "Saving");
      await reporter?.completeStep("sync");
      await reporter?.complete();

      return {
        ok: true,
        mode: "full" as const,
        remindersSuppressed: result.remindersSuppressed,
        calendarUpdated: result.calendarUpdated,
      };
    } catch (error) {
      if (error instanceof TRPCError) throw error;
      const message = error instanceof Error ? error.message : String(error);
      await reporter?.fail(message);
      throw error;
    } finally {
      await reporter?.flush();
    }
  },

  async markUnpaid(userId: string, dueEntryId: string, processId?: string) {
    let reporter: DueActionProgressReporter | null = null;
    if (processId) {
      reporter = await DueActionProgressReporter.create(
        userId,
        processId,
        "mark_unpaid",
      );
      await reporter.activate("prepare", "Loading due entry");
    }

    try {
      await reporter?.completeStep("prepare");
      await reporter?.activate("mark", "Updating unpaid status");

      const result = await markPaidService.markUnpaidByDueEntryId(
        userId,
        dueEntryId,
        { skipReceiptRemoval: true },
      );

      if (!result.ok) {
        if (result.reason === "not_found") {
          await reporter?.fail("Due entry not found");
          throw new TRPCError({
            code: "NOT_FOUND",
            message: "Due entry not found",
          });
        }
        if (result.reason === "already_unpaid") {
          await reporter?.complete();
          return { ok: true, mode: "db_only" as const };
        }
        await reporter?.fail("Could not mark as unpaid");
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Could not mark as unpaid",
        });
      }

      await reporter?.completeStep("mark");
      await reporter?.activate("receipt", "Removing payment receipt");

      const receiptsRemoved = await deleteReceiptsForDueEntry(
        userId,
        result.entry,
      );

      await reporter?.completeStep("receipt");
      await reporter?.activate(
        "sync",
        receiptsRemoved > 0
          ? `${receiptsRemoved} receipt(s) removed`
          : "Saving",
      );
      await reporter?.completeStep("sync");
      await reporter?.complete();

      return {
        ok: true,
        mode: "full" as const,
        remindersRestored: result.remindersRestored,
        receiptsRemoved,
      };
    } catch (error) {
      if (error instanceof TRPCError) throw error;
      const message = error instanceof Error ? error.message : String(error);
      await reporter?.fail(message);
      throw error;
    } finally {
      await reporter?.flush();
    }
  },

  async skipMonth(userId: string, dueEntryId: string) {
    const entry = await db.query.dueEntries.findFirst({
      where: and(eq(dueEntries.id, dueEntryId), eq(dueEntries.userId, userId)),
    });
    if (!entry) {
      throw new TRPCError({
        code: "NOT_FOUND",
        message: "Due entry not found",
      });
    }
    if (!canSkipDueEntry(entry)) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "Only a card with no statement this month can be skipped",
      });
    }

    await db
      .update(dueEntries)
      .set({ skippedAt: new Date(), updatedAt: new Date() })
      .where(and(eq(dueEntries.id, entry.id), eq(dueEntries.userId, userId)));

    const windowDays = await reminderWindowDays(userId, entry.creditCardId);
    const remindersSuppressed = await reminderLogService.suppressForDueEntry(
      userId,
      {
        issuerId: entry.issuerId,
        cardLast4: entry.cardLast4,
        dueDateYmd: entry.dueDateYmd,
      },
      windowDays,
    );

    let calendarUpdated = 0;
    try {
      const calRes = await googleCalendarService.markEventsPaid(userId, entry);
      calendarUpdated = calRes.updated;
    } catch {
      // Calendar is optional; skip still closes the month.
    }

    invalidateDueEntryRows();
    return { ok: true, remindersSuppressed, calendarUpdated };
  },

  async unskipMonth(userId: string, dueEntryId: string) {
    const entry = await db.query.dueEntries.findFirst({
      where: and(eq(dueEntries.id, dueEntryId), eq(dueEntries.userId, userId)),
    });
    if (!entry) {
      throw new TRPCError({
        code: "NOT_FOUND",
        message: "Due entry not found",
      });
    }
    if (!canUnskipDueEntry(entry)) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "This card is not skipped for this month",
      });
    }

    await db
      .update(dueEntries)
      .set({ skippedAt: null, updatedAt: new Date() })
      .where(and(eq(dueEntries.id, entry.id), eq(dueEntries.userId, userId)));

    const windowDays = await reminderWindowDays(userId, entry.creditCardId);
    const remindersRestored = await reminderLogService.clearForDueEntry(
      userId,
      {
        issuerId: entry.issuerId,
        cardLast4: entry.cardLast4,
        dueDateYmd: entry.dueDateYmd,
      },
      windowDays,
    );

    try {
      await googleCalendarService.markEventsUnpaid(userId, entry);
    } catch {
      // Calendar is optional.
    }

    invalidateDueEntryRows();
    return { ok: true, remindersRestored };
  },
};

import "server-only";

import { createHash, randomUUID } from "node:crypto";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { and, eq, isNotNull, isNull, lt, or } from "drizzle-orm";

import { db } from "@/lib/db";
import {
  agentSoaIngests,
  dueEntries,
  soaStatements,
  type BankIssuer,
} from "@/lib/db/schema";
import { normalizeCardLast4 } from "@/lib/due/normalize";
import { parseDueDateToYmd } from "@/lib/due/parse-due-date";
import {
  MANUAL_SOA_MAX_BYTES,
  sniffUploadMime,
} from "@/lib/files/sniff-upload";
import {
  calendarMonthOrdinal,
  parseSoaCalendarDate,
  type CalendarMonth,
} from "@/lib/soa/calendar-month";
import { banks } from "@/lib/soa/config";
import {
  gmailSearchConfigsForIssuer,
  gmailSearchQuery,
} from "@/lib/soa/gmail-searches";
import {
  isBlankSoaField,
  statementHasParsedAmounts,
} from "@/lib/soa/manual-upload-identity";
import { mayaSubjectRule } from "@/lib/soa/maya-statement-subject";
import { buildMonthContext } from "@/lib/soa/month";
import {
  cardHasSoaForMonth,
  coveredKeysByMonth,
} from "@/lib/soa/skip-existing-cards";
import { pickCanonicalSoaStatements } from "@/lib/soa/statement-identity";

import { creditCardService } from "./credit-card.service";
import { dueEntryUpsertService } from "./due-entry-upsert.service";
import {
  credentialsFromPipeline,
  dropRemappedDuplicateStatement,
  finalizeRow,
  readStatementFile,
  storeUnlockedPdf,
} from "./soa-manual-upload.service";
import {
  soaPersistService,
  soaStatementLookupWhere,
} from "./soa-persist.service";
import { soaPeriodService } from "./soa-period.service";
import { storageService } from "./storage.service";
import { loadSoaStatementRows } from "./user-rows.service";

/** Longer than a request can run, so a claim this old belongs to one that died. */
const CLAIM_STALE_MS = 6 * 60_000;
const CLAIM_WAIT_MS = 90_000;
const CLAIM_POLL_MS = 500;

export type AgentSoaIngestInput = {
  bytes: Buffer;
  gmailMessageId: string;
  attachmentName: string;
  emailSubject?: string;
  issuer: BankIssuer;
  month: CalendarMonth;
};

type Saved = {
  status: "saved" | "duplicate";
  statementId: string;
  periodId: string;
};
type NotSaved = {
  status: "needs_confirmation" | "error";
  reason:
    | "unknown_card"
    | "month_mismatch"
    | "missing_amounts"
    | "unreadable"
    | "not_a_pdf"
    | "too_large"
    | "in_progress";
  message: string;
};
export type AgentSoaIngestResult = Saved | NotSaved;

const inProgress: NotSaved = {
  status: "error",
  reason: "in_progress",
  message: "This file is still being read. Try again in a few minutes.",
};

/** Banks send the mail within days, so a statement from the end of a month can arrive in the next. */
const MAIL_DELAY_DAYS = 10;
/** Used when only the due date is printed. */
const LONGEST_DAYS_TO_PAY = 31;

/** True when a mail with this statement could arrive in the month, as an ordinal. */
function fitsMonth(
  { statementDate, dueDate }: { statementDate: string; dueDate: string },
  ordinal: number,
): boolean {
  const printed = parseSoaCalendarDate(statementDate);
  const first = printed ?? parseSoaCalendarDate(dueDate);
  if (!first) return false;
  const last = new Date(first);
  if (printed) last.setDate(last.getDate() + MAIL_DELAY_DAYS);
  else first.setDate(first.getDate() - LONGEST_DAYS_TO_PAY);
  const [from, to] = [first, last].map((date) =>
    calendarMonthOrdinal({
      month: date.getMonth() + 1,
      year: date.getFullYear(),
    }),
  );
  return from! <= ordinal && ordinal <= to!;
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

type FileKey = { userId: string; messageId: string; hash: string };

const fileWhere = (key: FileKey) =>
  and(
    eq(agentSoaIngests.userId, key.userId),
    eq(agentSoaIngests.gmailMessageId, key.messageId),
    eq(agentSoaIngests.contentHash, key.hash),
  );

/** Take the file, or null when another request has it or has saved it. */
async function claim(key: FileKey): Promise<string | null> {
  const claimId = randomUUID();
  const now = new Date();
  const [row] = await db
    .insert(agentSoaIngests)
    .values({
      userId: key.userId,
      gmailMessageId: key.messageId,
      contentHash: key.hash,
      claimId,
      claimedAt: now,
    })
    .onConflictDoUpdate({
      target: [
        agentSoaIngests.userId,
        agentSoaIngests.gmailMessageId,
        agentSoaIngests.contentHash,
      ],
      set: { claimId, claimedAt: now, savedAt: null },
      setWhere: and(
        isNull(agentSoaIngests.statementId),
        or(
          // Saved once, and its statement was deleted since.
          isNotNull(agentSoaIngests.savedAt),
          lt(
            agentSoaIngests.claimedAt,
            new Date(now.getTime() - CLAIM_STALE_MS),
          ),
        ),
      ),
    })
    .returning({ claimId: agentSoaIngests.claimId });
  return row?.claimId === claimId ? claimId : null;
}

/** One save at a time for a card and month, as two mails can carry the same statement. */
async function withCardMonth(
  userId: string,
  card: { issuer: string; last4: string },
  month: CalendarMonth,
  save: () => Promise<AgentSoaIngestResult>,
): Promise<AgentSoaIngestResult> {
  const key: FileKey = {
    userId,
    messageId: `${card.issuer}:${card.last4}:${month.year}-${month.month}`,
    // Never equal to a file's hash, so it cannot meet a mail's own row.
    hash: "card-month",
  };
  const giveUpAt = Date.now() + CLAIM_WAIT_MS;
  let claimId = await claim(key);
  while (!claimId) {
    if (Date.now() > giveUpAt) return inProgress;
    await sleep(CLAIM_POLL_MS);
    claimId = await claim(key);
  }
  try {
    return await save();
  } finally {
    await db
      .delete(agentSoaIngests)
      .where(and(fileWhere(key), eq(agentSoaIngests.claimId, claimId)));
  }
}

/** One bank file can hold several cards, so a stored copy goes only when no statement uses it. */
async function deleteUnusedPdf(userId: string, path: string) {
  const uses = await db.$count(
    soaStatements,
    and(
      eq(soaStatements.userId, userId),
      eq(soaStatements.pdfStoragePath, path),
    ),
  );
  if (uses === 0) await storageService.deletePrivate(path);
}

async function savedStatement(
  userId: string,
  card: { issuer: string; last4: string },
  month: CalendarMonth,
) {
  const rows = await db.query.soaStatements.findMany({
    where: soaStatementLookupWhere(
      userId,
      { issuerId: card.issuer, cardLast4: card.last4 },
      month,
    ),
    with: { transactions: { columns: { id: true } } },
  });
  return pickCanonicalSoaStatements(rows).keep[0] ?? null;
}

/** Read the file and save its statement. Saves nothing unless every check passes. */
async function ingestFile(
  userId: string,
  input: AgentSoaIngestInput,
): Promise<AgentSoaIngestResult> {
  const { issuer, month, attachmentName } = input;
  const unknownCard: NotSaved = {
    status: "needs_confirmation",
    reason: "unknown_card",
    message: "This statement is not for one of your active cards at this bank.",
  };
  const cards = (await creditCardService.listForSoaPipeline(userId)).filter(
    (card) => card.issuer === issuer,
  );
  if (cards.length === 0) return unknownCard;
  const credentials = credentialsFromPipeline(cards);

  const folder = await mkdtemp(join(tmpdir(), "kame-finance-ingest-"));
  try {
    const localPath = join(folder, "statement.pdf");
    await writeFile(localPath, input.bytes);
    const read = await readStatementFile(userId, {
      storagePath: localPath,
      fileName: attachmentName,
      messageId: input.gmailMessageId,
      emailSubject: input.emailSubject,
      cards: credentials,
      // A person picks the bank slot on screen. Here the mail itself must name the card.
      needsCardProof: true,
      periodSlots: [],
    });
    if (read.status === "error") {
      return read.unknownCard
        ? unknownCard
        : { status: "error", reason: "unreadable", message: read.message };
    }

    const row = finalizeRow(read.row, credentials);
    const last4 = normalizeCardLast4(row.cardLast4);
    const card = cards.find(
      (c) => normalizeCardLast4(c.last4) === last4 && c.issuer === row.issuerId,
    );
    if (!card) return unknownCard;
    // Without these there is no reminder, and the month would count as done.
    const dueDateYmd = parseDueDateToYmd(row.dueDate);
    if (!dueDateYmd || isBlankSoaField(row.totalDue)) {
      return {
        status: "needs_confirmation",
        reason: "missing_amounts",
        message: "Could not read the due date or the total in this file.",
      };
    }
    if (!fitsMonth(row, calendarMonthOrdinal(month) + card.gmailMonthOffset)) {
      return {
        status: "needs_confirmation",
        reason: "month_mismatch",
        message: "The date on this statement does not fit the month you sent.",
      };
    }

    return await withCardMonth(userId, card, month, async () => {
      const existing = await savedStatement(userId, card, month);
      const done = async (status: Saved["status"], statementId: string) => ({
        status,
        statementId,
        periodId: await soaPeriodService.ensurePeriodForMonth(userId, month),
      });
      if (
        existing &&
        !existing.soaUnavailable &&
        statementHasParsedAmounts(existing)
      ) {
        // The Gmail run skips a card that has its statement for the month. So does this.
        if (existing.sourceMessageId !== input.gmailMessageId) {
          return done("duplicate", existing.id);
        }
        // Same mail: finish only what an attempt that failed left out. Lines are
        // saved together, so a statement that has them keeps them and their categories.
        if (existing.transactions.length > 0) {
          const hasDue = await db.$count(
            dueEntries,
            and(
              eq(dueEntries.userId, userId),
              eq(dueEntries.issuerId, card.issuer),
              eq(dueEntries.cardLast4, last4),
              eq(dueEntries.dueDateYmd, dueDateYmd),
            ),
          );
          if (hasDue) return done("duplicate", existing.id);
          await dueEntryUpsertService.upsertFromSoaRows(userId, [row]);
          return done("saved", existing.id);
        }
      }

      row.pdfFileName = attachmentName;
      const storedPath =
        (await storeUnlockedPdf(
          userId,
          attachmentName,
          localPath,
          read.unlockPassword,
        )) ??
        (await storageService.uploadPrivate(
          userId,
          attachmentName,
          input.bytes,
          "application/pdf",
          "soa",
        ));
      row.pdfStoragePath = storedPath;
      try {
        await soaPersistService.persistRows(userId, [row], month);
      } catch (error) {
        await deleteUnusedPdf(userId, storedPath);
        throw error;
      }
      if (existing?.pdfStoragePath) {
        await deleteUnusedPdf(userId, existing.pdfStoragePath);
      }
      if (read.printedLast4 && read.printedLast4 !== last4) {
        await dropRemappedDuplicateStatement(
          userId,
          issuer,
          read.printedLast4,
          last4,
          month,
        );
      }
      await dueEntryUpsertService.upsertFromSoaRows(userId, [row]);
      const saved = await savedStatement(userId, card, month);
      if (!saved) throw new Error("Statement missing after save");
      return done("saved", saved.id);
    });
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
}

export const agentSoaIngestService = {
  /** The Gmail searches the statement run makes for this month, without running them. */
  async searches(userId: string, month: CalendarMonth) {
    const [allCards, statements] = await Promise.all([
      creditCardService.list(userId),
      loadSoaStatementRows(userId),
    ]);
    const cards = allCards
      .filter((card) => card.isActive)
      // Which mailbox holds the mail is the caller's to find out.
      .map((card) => ({ ...card, googleAccountId: null }));
    const covered = coveredKeysByMonth(statements);
    const ctx = buildMonthContext(String(month.month), String(month.year));

    return banks.flatMap((bank) =>
      gmailSearchConfigsForIssuer(bank.id, cards)
        .filter((config) => config.cards.length > 0)
        .map((config) => ({
          issuer: bank.id,
          bankLabel: bank.label,
          query: gmailSearchQuery(bank, ctx, config),
          alreadySaved: config.cards.every((card) =>
            cardHasSoaForMonth(
              covered,
              month.year,
              month.month,
              card.issuer,
              card.last4,
            ),
          ),
          cards: config.cards,
          subjectRule:
            bank.id === "maya" ? mayaSubjectRule(config.soaSubject) : null,
        })),
    );
  },

  /**
   * Save one statement PDF from a mail. The same mail and file is saved once,
   * also when two requests arrive together. An attempt that fails can be sent again.
   */
  async ingest(
    userId: string,
    input: AgentSoaIngestInput,
  ): Promise<AgentSoaIngestResult> {
    if (input.bytes.length > MANUAL_SOA_MAX_BYTES) {
      return {
        status: "error",
        reason: "too_large",
        message: "File too large (max 15MB)",
      };
    }
    if (sniffUploadMime(input.bytes) !== "application/pdf") {
      return {
        status: "error",
        reason: "not_a_pdf",
        message: "This file is not a PDF.",
      };
    }

    const key: FileKey = {
      userId,
      messageId: input.gmailMessageId,
      hash: createHash("sha256").update(input.bytes).digest("hex"),
    };
    const giveUpAt = Date.now() + CLAIM_WAIT_MS;
    let claimId = await claim(key);
    while (!claimId) {
      const row = await db.query.agentSoaIngests.findFirst({
        where: fileWhere(key),
        with: { statement: true },
      });
      if (row?.statement) {
        const { statementMonth, statementYear } = row.statement;
        return {
          status: "duplicate",
          statementId: row.statement.id,
          periodId: await soaPeriodService.ensurePeriodForMonth(userId, {
            month: statementMonth,
            year: statementYear,
          }),
        };
      }
      if (Date.now() > giveUpAt) {
        return inProgress;
      }
      await sleep(CLAIM_POLL_MS);
      claimId = await claim(key);
    }

    const held = and(fileWhere(key), eq(agentSoaIngests.claimId, claimId));
    let result: AgentSoaIngestResult | undefined;
    try {
      result = await ingestFile(userId, input);
      if ("statementId" in result) {
        await db
          .update(agentSoaIngests)
          .set({ savedAt: new Date(), statementId: result.statementId })
          .where(held);
      }
      return result;
    } finally {
      if (!result || !("statementId" in result)) {
        await db.delete(agentSoaIngests).where(held);
      }
    }
  },
};

import "server-only";

import type { BankIssuer } from "@/lib/db/schema/credit-cards";
import { normalizeCardLast4 } from "@/lib/due/normalize";
import type { CalendarMonth } from "@/lib/soa/calendar-month";
import { agentSoaIngestService } from "@/server/services/agent-soa-ingest.service";
import { soaPeriodService } from "@/server/services/soa-period.service";

import { statementView } from "./views";

export async function statementSearches(userId: string, month: CalendarMonth) {
  const searches = await agentSoaIngestService.searches(userId, month);
  return {
    searches: searches.map((search) => ({
      issuer: search.issuer,
      bank_label: search.bankLabel,
      query: search.query,
      already_saved: search.alreadySaved,
      card_ids: search.cards.map((card) => card.id),
      last4s: search.cards.map((card) => normalizeCardLast4(card.last4)),
      ...(search.subjectRule && {
        subject_any: search.subjectRule.any,
        subject_none: search.subjectRule.none,
      }),
    })),
  };
}

export async function ingestStatement(
  userId: string,
  input: CalendarMonth & {
    file: File;
    gmail_message_id: string;
    attachment_name: string;
    email_subject?: string;
    issuer: BankIssuer;
  },
) {
  const result = await agentSoaIngestService.ingest(userId, {
    bytes: Buffer.from(await input.file.arrayBuffer()),
    gmailMessageId: input.gmail_message_id,
    attachmentName: input.attachment_name,
    emailSubject: input.email_subject,
    issuer: input.issuer,
    month: { month: input.month, year: input.year },
  });
  if (!("statementId" in result)) return { ...result, statement: null };

  const found = await soaPeriodService.getStatement(
    userId,
    result.periodId,
    result.statementId,
  );
  return {
    status: result.status,
    statement: found && statementView(found.statement, result.periodId),
  };
}

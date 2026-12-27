import { buildGmailQuery, buildGmailQueryWithSubject } from "./config";
import { shiftMonthContext } from "./month";
import type { BankDefinition, GmailMonthContext } from "./types";

type SearchableCard = {
  issuer: string;
  gmailMonthOffset?: number | null;
  soaSubject?: string | null;
  googleAccountId?: string | null;
};

export type GmailSearchConfig<Card = unknown> = {
  offset: number;
  soaSubject?: string;
  googleAccountId?: string;
  cards: Card[];
};

/** Distinct Gmail searches for this issuer (mailbox + month offset + optional subject). */
export function gmailSearchConfigsForIssuer<Card extends SearchableCard>(
  issuerId: string,
  cards: readonly Card[],
): GmailSearchConfig<Card>[] {
  const map = new Map<string, GmailSearchConfig<Card>>();
  for (const card of cards) {
    if (card.issuer.toLowerCase() !== issuerId.toLowerCase()) continue;
    const offset =
      typeof card.gmailMonthOffset === "number" ? card.gmailMonthOffset : 0;
    const soaSubject = card.soaSubject?.trim() || undefined;
    const googleAccountId = card.googleAccountId?.trim() || undefined;
    const key = `${googleAccountId ?? ""}\0${offset}\0${soaSubject ?? ""}`;
    const config = map.get(key);
    if (config) config.cards.push(card);
    else map.set(key, { offset, soaSubject, googleAccountId, cards: [card] });
  }
  if (map.size === 0) return [{ offset: 0, cards: [] }];
  return [...map.values()].sort((a, b) => a.offset - b.offset);
}

/** The Gmail search for one statement month. */
export function gmailSearchQuery(
  bank: BankDefinition,
  statementMonth: GmailMonthContext,
  config: Pick<GmailSearchConfig, "offset" | "soaSubject">,
): string {
  const ctx = shiftMonthContext(statementMonth, config.offset);
  return config.soaSubject
    ? buildGmailQueryWithSubject(bank, ctx, config.soaSubject)
    : buildGmailQuery(bank, ctx);
}

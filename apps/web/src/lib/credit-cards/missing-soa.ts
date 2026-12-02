import { normalizeCardLast4 } from "@/lib/due/normalize";

/**
 * Distinct cards with an expected due row whose statement date has already
 * passed. Rows without `soaMissing` are still waiting for the statement and
 * must not be counted as missing.
 */
export function countMissingSoaCards(
  rows: ReadonlyArray<{
    issuerId: string;
    cardLast4: string;
    soaMissing?: boolean;
  }>,
): number {
  const cards = new Set<string>();
  for (const row of rows) {
    if (!row.soaMissing) continue;
    cards.add(
      `${row.issuerId.trim().toLowerCase()}:${normalizeCardLast4(row.cardLast4)}`,
    );
  }
  return cards.size;
}

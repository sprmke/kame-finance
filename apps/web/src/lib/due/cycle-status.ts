export type DueCycleStatusInput = {
  source?: string | null;
  paidAt?: Date | string | null;
  skippedAt?: Date | string | null;
};

export function isDueEntrySkipped(
  entry: Pick<DueCycleStatusInput, "skippedAt">,
): boolean {
  return Boolean(entry.skippedAt);
}

/** Expected rows have no statement amount, so Skip is the month close action. */
export function canSkipDueEntry(entry: DueCycleStatusInput): boolean {
  return entry.source === "expected" && !entry.paidAt && !entry.skippedAt;
}

export function canUnskipDueEntry(
  entry: Pick<DueCycleStatusInput, "skippedAt">,
): boolean {
  return Boolean(entry.skippedAt);
}

export function isDueCycleClosed(entry: DueCycleStatusInput): boolean {
  return Boolean(entry.paidAt) || Boolean(entry.skippedAt);
}

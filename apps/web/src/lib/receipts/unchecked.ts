import type {
  CreditCardReceiptAiResult,
  ReceiptAiSkipReason,
} from "@/lib/receipts/types";

export type UncheckedReceipt = { fileName: string; reason: string };

const REASON_TEXT: Record<ReceiptAiSkipReason, string> = {
  no_keys: "no AI keys are set",
  out_of_time: "ran out of time",
  unavailable: "the AI was unavailable",
  no_image: "the AI was unavailable",
};

export function uncheckedReceipts(
  items: Array<{
    storagePath: string;
    originalFileName?: string | null;
    ai: Pick<CreditCardReceiptAiResult, "verdict" | "skipReason">;
  }>,
): UncheckedReceipt[] {
  return items
    .filter((item) => item.ai.verdict === "skipped")
    .map((item) => ({
      fileName: item.originalFileName ?? item.storagePath,
      reason: REASON_TEXT[item.ai.skipReason ?? "unavailable"],
    }));
}

const NAMED_FILES = 5;

export function uncheckedWarning(
  unchecked: UncheckedReceipt[],
  paymentHeld: boolean,
): string | null {
  if (unchecked.length === 0) return null;
  const count = unchecked.length;
  const named = unchecked
    .slice(0, NAMED_FILES)
    .map((row) => `${row.fileName} (${row.reason})`)
    .join(", ");
  const more = count > NAMED_FILES ? ` and ${count - NAMED_FILES} more` : "";
  const subject = count === 1 ? "1 receipt was" : `${count} receipts were`;
  const held = paymentHeld ? " The payment was not recorded." : "";
  const retry = count === 1 ? "it" : "them";
  return `${subject} not checked: ${named}${more}.${held} Try ${retry} again later.`;
}

export function isCleanSuccess(job: {
  settled: "success" | "error" | null;
  warning?: string | null;
}): boolean {
  return job.settled === "success" && !job.warning;
}

const STEPS_WITHOUT_AI = new Set(["upload", "prepare", "save"]);
const PAYMENT_STEPS = new Set(["mark_paid", "reminders", "calendar", "sync"]);

export function stepsThatRan<T extends { id: string }>(
  steps: T[],
  outcome: { noneChecked?: boolean; paymentHeld?: boolean },
): T[] {
  if (outcome.noneChecked) {
    return steps.filter((step) => STEPS_WITHOUT_AI.has(step.id));
  }
  if (outcome.paymentHeld) {
    return steps.filter((step) => !PAYMENT_STEPS.has(step.id));
  }
  return steps;
}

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

export function uncheckedWarning(
  unchecked: UncheckedReceipt[],
  paymentHeld: boolean,
): string | null {
  if (unchecked.length === 0) return null;
  const count = unchecked.length;
  const reasons = [...new Set(unchecked.map((row) => row.reason))].join(", ");
  const subject = count === 1 ? "1 receipt was" : `${count} receipts were`;
  const held = paymentHeld ? " The payment was not recorded." : "";
  const retry = count === 1 ? "it" : "them";
  return `${subject} not checked: ${reasons}.${held} Try ${retry} again later.`;
}

export function isCleanSuccess(job: {
  settled: "success" | "error" | null;
  warning?: string | null;
}): boolean {
  return job.settled === "success" && !job.warning;
}

const STEPS_WITHOUT_AI = new Set(["upload", "prepare", "save"]);

export function stepsThatRan<T extends { id: string }>(
  steps: T[],
  noneChecked: boolean | undefined,
): T[] {
  return noneChecked
    ? steps.filter((step) => STEPS_WITHOUT_AI.has(step.id))
    : steps;
}

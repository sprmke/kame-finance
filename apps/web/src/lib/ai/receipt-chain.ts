import { MIN_ATTEMPT_MS, type ChainStepConfig } from "./chain";
import type { AiKeyProvider } from "./types";
import type { JsonSchemaSpec } from "./transports";

/**
 * The one live Groq model for every Groq call in the app.
 * Its reasoning tokens count against max_tokens, so every request turns reasoning off:
 * - reasoning_effort "none" is a supported value: https://console.groq.com/docs/api-reference (read Dec 21, 2026)
 * - reasoning_format "raw" with JSON mode is a 400, so JSON mode sends "hidden": https://console.groq.com/docs/reasoning (read Dec 21, 2026)
 */
export const GROQ_MODEL = "qwen/qwen3.8-27b";

export const GROQ_NO_REASONING = { reasoning_effort: "none" } as const;

export const GROQ_JSON_MODE = {
  response_format: { type: "json_object" },
  reasoning_format: "hidden",
} as const;

/**
 * Receipt validation order: paid credits first, free keys after.
 * Prices are USD per 1M tokens, checked on Dec 20, 2026:
 * - Claude Sonnet 5.5: https://platform.claude.com/docs/en/about-claude/pricing
 * - gpt-5.5 (under 272K context): https://developers.openai.com/api/docs/pricing
 * - Gemini 2.5 Flash paid tier: https://cloud.google.com/vertex-ai/generative-ai/pricing
 * - Groq qwen/qwen3.8-27b (preview): https://console.groq.com/docs/models
 * Groq's llama-4-scout was shut down on Jul 17, 2026 (https://console.groq.com/docs/deprecations).
 */
export const RECEIPT_STEPS: Record<AiKeyProvider, ChainStepConfig> = {
  anthropic: {
    provider: "anthropic",
    model: "claude-sonnet-5-5",
    price: { input: 2, output: 10 },
    timeoutMs: 45_000,
    maxOutputTokens: 4096,
  },
  openai: {
    provider: "openai",
    model: "gpt-5.5",
    price: { input: 5, output: 30 },
    timeoutMs: 45_000,
    maxOutputTokens: 4096,
  },
  gemini: {
    provider: "gemini",
    model: "gemini-3.5-flash-lite",
    price: { input: 0.3, output: 2.5 },
    timeoutMs: 45_000,
  },
  groq: {
    provider: "groq",
    model: GROQ_MODEL,
    price: { input: 0.8, output: 4 },
    timeoutMs: 45_000,
    maxOutputTokens: 2048,
  },
};

export const RECEIPT_CHAIN: ChainStepConfig[] = [
  RECEIPT_STEPS.anthropic,
  RECEIPT_STEPS.openai,
  RECEIPT_STEPS.gemini,
  RECEIPT_STEPS.groq,
];

/** One deadline for one receipt's chain, so failover never stacks timeouts. */
export const RECEIPT_DEADLINE_MS = 55_000;

const TRPC_MAX_DURATION_MS = 300_000;
const BATCH_SAVE_MARGIN_MS = 30_000;
export const RECEIPT_BATCH_DEADLINE_MS =
  TRPC_MAX_DURATION_MS - BATCH_SAVE_MARGIN_MS;

export const RECEIPT_NOT_CHECKED_FOR_TIME =
  "Ran out of time to check this receipt";

export function createReceiptBatchBudget() {
  const endsAt = Date.now() + RECEIPT_BATCH_DEADLINE_MS;
  return {
    endsAt,
    hasTimeLeft: () => endsAt - Date.now() > MIN_ATTEMPT_MS,
  };
}

export async function withinBatchTime<T>(
  work: Promise<T>,
  endsAt: number,
): Promise<{ timedOut: false; value: T } | { timedOut: true }> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const limit = new Promise<{ timedOut: true }>((resolve) => {
    timer = setTimeout(
      () => resolve({ timedOut: true }),
      Math.max(0, endsAt - Date.now()),
    );
  });
  work.catch(() => undefined);
  try {
    return await Promise.race([
      work.then((value) => ({ timedOut: false as const, value })),
      limit,
    ]);
  } finally {
    clearTimeout(timer);
  }
}

export function receiptDeadlineMs(endsAt?: number): number {
  return endsAt === undefined
    ? RECEIPT_DEADLINE_MS
    : Math.min(RECEIPT_DEADLINE_MS, endsAt - Date.now());
}

const nullable = (type: string) => ({ anyOf: [{ type }, { type: "null" }] });

export const RECEIPT_JSON_SCHEMA: JsonSchemaSpec = {
  name: "credit_card_receipt",
  schema: {
    type: "object",
    additionalProperties: false,
    required: [
      "verdict",
      "confidence",
      "summary",
      "has_amount",
      "has_date",
      "has_reference",
      "is_credit_card_payment",
      "card_last4",
      "amount_php",
      "amount_raw",
      "bank_or_wallet",
      "payment_date",
      "reference_number",
    ],
    properties: {
      verdict: {
        type: "string",
        enum: ["valid", "likely_valid", "unclear", "invalid"],
      },
      confidence: { type: "number" },
      summary: { type: "string" },
      has_amount: { type: "boolean" },
      has_date: { type: "boolean" },
      has_reference: { type: "boolean" },
      is_credit_card_payment: { type: "boolean" },
      card_last4: nullable("string"),
      amount_php: nullable("number"),
      amount_raw: nullable("string"),
      bank_or_wallet: nullable("string"),
      payment_date: nullable("string"),
      reference_number: nullable("string"),
    },
  },
};

import "server-only";

import { BANK_ISSUERS } from "@/lib/db/schema/credit-cards";
import { buildChain, runChain, type ChainStep } from "@/lib/ai/chain";
import { AiProviderError, toAiProviderError } from "@/lib/ai/errors";
import { mergeProviderKeys, readPlatformKeys } from "@/lib/ai/platform-keys";
import {
  RECEIPT_CHAIN,
  RECEIPT_STEPS,
  RECEIPT_JSON_SCHEMA,
  receiptDeadlineMs,
} from "@/lib/ai/receipt-chain";
import {
  TRANSPORTS,
  providerAcceptsImage,
  type VisionImage,
} from "@/lib/ai/transports";
import type {
  AiApiKeyVerifyResult,
  AiKeyProvider,
  UserAiKeysSnapshot,
} from "@/lib/ai/types";
import type {
  CreditCardReceiptAiResult,
  CreditCardReceiptExtraction,
  ReceiptAiVerdict,
  ReceiptDueContext,
  ReceiptKnownCard,
} from "@/lib/receipts/types";
import {
  AI_SKIP_NO_KEYS_MESSAGE,
  skippedReceiptAi,
} from "@/lib/receipts/ai-skip";
import { aiApiKeyService } from "./ai-api-key.service";

export const GEMINI_MODEL = "gemini-2.5-flash";

function skipped(summary = "AI validation unavailable") {
  return skippedReceiptAi(summary, "unavailable");
}

function normalizeVerdict(raw: unknown): ReceiptAiVerdict {
  const v = String(raw ?? "")
    .trim()
    .toLowerCase();
  if (
    v === "valid" ||
    v === "likely_valid" ||
    v === "unclear" ||
    v === "invalid"
  ) {
    return v;
  }
  return "unclear";
}

function normalizeLast4(raw: unknown): string | undefined {
  const digits = String(raw ?? "").replace(/\D/g, "");
  return digits.length >= 4 ? digits.slice(-4) : undefined;
}

function normalizeAmount(raw: unknown): number | undefined {
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? n : undefined;
}

function parseAiJson(
  text: string,
  defaultSummary: string,
): CreditCardReceiptAiResult | null {
  const trimmed = text.trim();
  const jsonMatch = trimmed.match(/\{[\s\S]*\}/);
  if (!jsonMatch) return null;

  try {
    const parsed = JSON.parse(jsonMatch[0]) as Record<string, unknown>;
    const confidenceRaw = Number(parsed.confidence);
    const confidence = Number.isFinite(confidenceRaw)
      ? Math.min(1, Math.max(0, confidenceRaw))
      : null;
    const summary =
      String(parsed.summary ?? "")
        .trim()
        .slice(0, 200) || defaultSummary;

    const extraction: CreditCardReceiptExtraction = {
      cardLast4: normalizeLast4(parsed.card_last4 ?? parsed.cardLast4),
      amount: normalizeAmount(parsed.amount_php ?? parsed.amount),
      amountRaw:
        String(parsed.amount_raw ?? parsed.amountRaw ?? "").trim() || undefined,
      bankOrWallet:
        String(parsed.bank_or_wallet ?? parsed.bankOrWallet ?? "")
          .trim()
          .toLowerCase() || undefined,
      paymentDate:
        String(parsed.payment_date ?? parsed.paymentDate ?? "").trim() ||
        undefined,
      referenceNumber:
        String(
          parsed.reference_number ?? parsed.referenceNumber ?? "",
        ).trim() || undefined,
    };

    return {
      verdict: normalizeVerdict(parsed.verdict),
      confidence,
      summary,
      hasAmount: Boolean(parsed.has_amount ?? extraction.amount),
      hasDate: Boolean(parsed.has_date ?? extraction.paymentDate),
      hasReference: Boolean(parsed.has_reference ?? extraction.referenceNumber),
      isCreditCardPayment: Boolean(
        parsed.is_credit_card_payment ?? parsed.isCreditCardPayment ?? true,
      ),
      extraction,
    };
  } catch {
    return null;
  }
}

function bytesToBase64(bytes: Uint8Array): string {
  return Buffer.from(bytes).toString("base64");
}

function normalizeVisionMimeType(mimeType: string, path?: string): string {
  if (mimeType?.startsWith("image/")) return mimeType;
  if (mimeType === "application/pdf") return mimeType;
  const ext = path?.split(".").pop()?.toLowerCase();
  if (ext === "pdf") return "application/pdf";
  if (ext === "png") return "image/png";
  if (ext === "webp") return "image/webp";
  if (ext === "gif") return "image/gif";
  return "image/jpeg";
}

function buildCreditCardReceiptPrompt(
  knownCards: ReceiptKnownCard[],
  dueContext?: ReceiptDueContext,
  imageCount = 1,
): string {
  const cardLines =
    knownCards.length > 0
      ? knownCards
          .map(
            (c) =>
              `- ${c.displayLabel ?? c.bankLabel} (${c.issuerId}) ending ${c.last4}`,
          )
          .join("\n")
      : "- (none on file)";

  const dueBlock = dueContext
    ? `
Expected payment target (if this receipt should match it):
- Bank: ${dueContext.bankLabel} (${dueContext.issuerId})
- Card last 4: ${dueContext.cardLast4}
- Due date: ${dueContext.dueDateYmd}
- Minimum due: ${dueContext.minimumDue}
- Total due: ${dueContext.totalDue}
`
    : "";

  const issuerIds = BANK_ISSUERS.join("|");

  const multiImageBlock =
    imageCount > 1
      ? `
You are looking at ${imageCount} images for the SAME credit card and statement period.
Return ONE JSON object for the whole set, not one result per image.
- amount_php: sum of distinct payments. If two images show the same reference number, count that amount once.
- has_amount, has_date, has_reference, and is_credit_card_payment: true when ANY image shows that field.
- payment_date: a date visible on any image. Prefer a date in the due month.
- reference_number: distinct reference numbers separated by ", ".
- card_last4: the destination card shared by the set.
- summary: one sentence about the combined payment, max 120 characters.
`
      : "";

  return `You are validating a Philippine credit card payment receipt screenshot or PDF.
The payer may use GCash, Maya, MariBank, BDO, Metrobank, BPI, RCBC, Unionbank, or other bank/e-wallet apps to pay a credit card bill.
${multiImageBlock}

Known cards for this account:
${cardLines}
${dueBlock}
Analyze the image${imageCount > 1 ? "s" : ""} and return ONLY valid JSON (no markdown) with this exact shape:
{
  "verdict": "valid" | "likely_valid" | "unclear" | "invalid",
  "confidence": number between 0 and 1,
  "summary": "one short sentence for the user",
  "has_amount": boolean,
  "has_date": boolean,
  "has_reference": boolean,
  "is_credit_card_payment": boolean,
  "card_last4": "1234 or null",
  "amount_php": number or null,
  "amount_raw": "PHP 5,000.00 or null",
  "bank_or_wallet": "gcash|maya|${issuerIds}|other|null",
  "payment_date": "YYYY-MM-DD or null",
  "reference_number": "string or null"
}

Extraction rules (Philippine bank/e-wallet receipts):
- card_last4: last 4 digits of the DESTINATION credit card. Look for labels like "16 Digit Acct No", "Card No", "Credit Card Number", "Customer Number / Card Number", "Acct. No.", masked patterns (*1234, xxxx 1234), or a full 16-digit PAN.
- For GCash/Maya receipts, the credit card is often ABOVE a "From" block; the source wallet account below "From" is NOT the card number.
- For MariBank/instaPay "send to other bank" receipts, the destination card may appear under "To" / "Acct. No." AFTER "From".
- amount_php: the bill payment amount in pesos. Prefer labeled lines: "Bill Amount", "Order Amount", "Transaction Amount", "Transfer Amount", "Amount Paid", "Total", "Total Paid", "Payment Amount", "Your payment worth". Ignore bare "Payment Successful" headers.
- bank_or_wallet: the app or bank shown on the receipt (source app or destination bank).

Verdict rules:
- "valid": clear credit card bill payment screenshot with recognizable amount and card destination.
- "likely_valid": probably a CC payment but blurry, cropped, or missing one field.
- "unclear": cannot tell if this is a credit card payment proof.
- "invalid": clearly NOT a payment receipt (random photo, chat, ID only, unrelated).
- summary: plain English, max 120 characters, no line breaks.`;
}

async function callReceiptStep(
  step: ChainStep,
  apiKey: string,
  timeoutMs: number,
  prompt: string,
  images: VisionImage[],
) {
  const result = await TRANSPORTS[step.provider]({
    apiKey,
    model: step.model,
    prompt,
    images,
    timeoutMs,
    maxOutputTokens: step.maxOutputTokens,
    jsonSchema: RECEIPT_JSON_SCHEMA,
  });
  const value = parseAiJson(result.text, "Receipt analyzed.");
  if (!value) {
    throw new AiProviderError(
      "invalid_output",
      `${step.provider} returned unreadable JSON`,
    );
  }
  return { value, usage: result.usage };
}

const MAX_RECEIPT_IMAGES = 8;

export type ReceiptVisionImage = {
  bytes: Uint8Array;
  mimeType: string;
  path?: string;
};

type UserKeyLoader = (userId: string) => Promise<UserAiKeysSnapshot>;

const loadSavedUserKeys: UserKeyLoader = (userId) =>
  aiApiKeyService.getUserKeysSnapshot(userId);

async function resolveReceiptKeys(
  userId: string,
  loadUserKeys: UserKeyLoader = loadSavedUserKeys,
) {
  return mergeProviderKeys(await loadUserKeys(userId), readPlatformKeys());
}

async function callVisionProviders(
  userId: string,
  prompt: string,
  images: ReceiptVisionImage[],
  logTag: string,
  loadUserKeys: UserKeyLoader,
  deadlineAt: number | undefined,
): Promise<CreditCardReceiptAiResult> {
  const chain = buildChain(
    RECEIPT_CHAIN,
    await resolveReceiptKeys(userId, loadUserKeys),
  );

  if (chain.length === 0) {
    console.warn(`[${logTag}] No AI API keys configured — skipping`);
    return skippedReceiptAi(AI_SKIP_NO_KEYS_MESSAGE, "no_keys");
  }

  const prepared: VisionImage[] = images
    .filter((image) => image.bytes?.length)
    .slice(0, MAX_RECEIPT_IMAGES)
    .map((image) => ({
      base64: bytesToBase64(image.bytes),
      mimeType: normalizeVisionMimeType(image.mimeType, image.path),
    }));

  if (prepared.length === 0) {
    return skippedReceiptAi("No image data to validate", "no_image");
  }

  const steps = chain.filter((step) =>
    prepared.every((image) => providerAcceptsImage(step.provider, image)),
  );

  if (steps.length === 0) {
    return skippedReceiptAi(
      "Your AI providers cannot read this file type or size",
      "unavailable",
    );
  }

  const outcome = await runChain({
    steps,
    scope: userId,
    logTag,
    deadlineMs: receiptDeadlineMs(deadlineAt),
    call: (step, apiKey, timeoutMs) =>
      callReceiptStep(step, apiKey, timeoutMs, prompt, prepared),
  });

  if (!outcome.ok) {
    console.warn(`[${logTag}] AI chain ended: ${outcome.reason}`);
    return skipped();
  }

  console.info(
    `[${logTag}] ${outcome.provider} ${outcome.model} answered (${outcome.usage.inputTokens} in, ${outcome.usage.outputTokens} out, $${outcome.costUsd.toFixed(5)})`,
  );
  return {
    ...outcome.value,
    provider: outcome.provider,
    model: outcome.model,
    costUsd: outcome.costUsd,
  };
}

export function shouldPersistReceiptValidation(
  result: CreditCardReceiptAiResult,
): boolean {
  return !result.aiModelError;
}

export function formatReceiptVerdictLabel(
  verdict: ReceiptAiVerdict | string | null | undefined,
): string {
  switch (String(verdict ?? "").toLowerCase()) {
    case "valid":
      return "Valid";
    case "likely_valid":
      return "Likely valid";
    case "unclear":
      return "Unclear";
    case "invalid":
      return "Invalid";
    case "skipped":
      return "Not checked";
    default:
      return "Unknown";
  }
}

export async function validateCreditCardReceiptImages(
  userId: string,
  images: ReceiptVisionImage[],
  opts: {
    knownCards?: ReceiptKnownCard[];
    dueContext?: ReceiptDueContext;
    loadUserKeys?: UserKeyLoader;
    /** Epoch ms the whole batch must end by; the receipt gets what is left of it when its chain starts. */
    deadlineAt?: number;
  } = {},
): Promise<CreditCardReceiptAiResult> {
  const prompt = buildCreditCardReceiptPrompt(
    opts.knownCards ?? [],
    opts.dueContext,
    images.length,
  );
  return callVisionProviders(
    userId,
    prompt,
    images,
    "cc-receipt-validation",
    opts.loadUserKeys ?? loadSavedUserKeys,
    opts.deadlineAt,
  );
}

export async function validateCreditCardReceiptImage(
  userId: string,
  imageBytes: Uint8Array,
  mimeType: string,
  opts: {
    knownCards?: ReceiptKnownCard[];
    dueContext?: ReceiptDueContext;
    deadlineAt?: number;
  } = {},
): Promise<CreditCardReceiptAiResult> {
  return validateCreditCardReceiptImages(
    userId,
    [{ bytes: imageBytes, mimeType }],
    opts,
  );
}

export async function verifyAiApiKey(
  provider: AiKeyProvider,
  apiKey: string,
): Promise<AiApiKeyVerifyResult> {
  const { model } = RECEIPT_STEPS[provider];
  const started = Date.now();
  try {
    await TRANSPORTS[provider]({
      apiKey,
      model,
      prompt: "Reply with exactly: ok",
      images: [],
      timeoutMs: 15_000,
      maxOutputTokens: 32,
    });
    return {
      provider,
      model,
      ok: true,
      latencyMs: Date.now() - started,
      statusCode: 200,
    };
  } catch (err) {
    const failure = toAiProviderError(err);
    return {
      provider,
      model,
      ok: false,
      latencyMs: Date.now() - started,
      statusCode: failure.status,
      error: failure.message,
    };
  }
}

export async function hasReceiptAiKeys(userId: string): Promise<boolean> {
  return buildChain(RECEIPT_CHAIN, await resolveReceiptKeys(userId)).length > 0;
}

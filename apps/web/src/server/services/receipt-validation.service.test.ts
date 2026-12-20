import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  mock,
  test,
} from "bun:test";

import { TRANSPORTS, type TransportRequest } from "@/lib/ai/transports";
import type { AiKeyProvider } from "@/lib/ai/types";

let userKeys: Record<AiKeyProvider, string[]>;

process.env.DATABASE_URL ??= "postgresql://test:test@127.0.0.1:1/test";
mock.module("server-only", () => ({}));

const { validateCreditCardReceiptImages: validate } =
  await import("./receipt-validation.service");

const validateCreditCardReceiptImages = (
  userId: string,
  images: Parameters<typeof validate>[1],
) => validate(userId, images, { loadUserKeys: async () => userKeys });

const ANSWER = JSON.stringify({
  verdict: "valid",
  confidence: 0.9,
  summary: "Payment to card ending 1234",
  has_amount: true,
  has_date: true,
  has_reference: true,
  is_credit_card_payment: true,
  card_last4: "1234",
  amount_php: 5000,
  amount_raw: "PHP 5,000.00",
  bank_or_wallet: "gcash",
  payment_date: "2026-12-01",
  reference_number: "REF1",
});

const original = { ...TRANSPORTS };
let calls: AiKeyProvider[];

function stubTransports() {
  for (const provider of Object.keys(TRANSPORTS) as AiKeyProvider[]) {
    TRANSPORTS[provider] = async (_req: TransportRequest) => {
      calls.push(provider);
      return {
        text: ANSWER,
        usage: { inputTokens: 1_000_000, outputTokens: 100_000 },
      };
    };
  }
}

function keys(partial: Partial<Record<AiKeyProvider, string[]>>) {
  userKeys = { anthropic: [], openai: [], gemini: [], groq: [], ...partial };
}

const png = { bytes: new Uint8Array([1, 2, 3]), mimeType: "image/png" };
const pdf = { bytes: new Uint8Array([1, 2, 3]), mimeType: "application/pdf" };
const bigJpeg = {
  bytes: new Uint8Array(4_000_000),
  mimeType: "image/jpeg",
};

beforeAll(stubTransports);
beforeEach(() => {
  calls = [];
  delete process.env.AI_PLATFORM_KEYS;
  process.env.ANTHROPIC_API_KEY = "sk-ant-platform-key-0000";
});
afterAll(() => {
  Object.assign(TRANSPORTS, original);
  delete process.env.ANTHROPIC_API_KEY;
});

describe("validateCreditCardReceiptImages", () => {
  test("answers from Claude first and reports provider, model and cost", async () => {
    keys({ anthropic: ["a-key-0000000000"], gemini: ["g-key-0000000000"] });
    const result = await validateCreditCardReceiptImages("user-1", [png]);
    expect(calls).toEqual(["anthropic"]);
    expect(result.provider).toBe("anthropic");
    expect(result.model).toBe("claude-sonnet-5-5");
    expect(result.costUsd).toBeCloseTo(3, 10);
    expect(result.verdict).toBe("valid");
  });

  test("ignores platform env keys until AI_PLATFORM_KEYS is on", async () => {
    keys({});
    const result = await validateCreditCardReceiptImages("user-1", [png]);
    expect(result.skipReason).toBe("no_keys");
    expect(calls).toEqual([]);

    process.env.AI_PLATFORM_KEYS = "on";
    const withPlatform = await validateCreditCardReceiptImages("user-1", [png]);
    expect(withPlatform.provider).toBe("anthropic");
  });

  test("skips providers that cannot take the file", async () => {
    keys({ openai: ["o-key-0000000000"], gemini: ["g-key-0000000000"] });
    const result = await validateCreditCardReceiptImages("user-1", [pdf]);
    expect(calls).toEqual(["gemini"]);
    expect(result.provider).toBe("gemini");
  });

  test("says so when no saved provider can read the file", async () => {
    keys({ openai: ["o-key-0000000000"] });
    const result = await validateCreditCardReceiptImages("user-1", [pdf]);
    expect(calls).toEqual([]);
    expect(result.verdict).toBe("skipped");
    expect(result.summary).toBe(
      "Your AI providers cannot read this file type or size",
    );
  });

  test("leaves Claude out for a photo over its image limit", async () => {
    keys({ anthropic: ["a-key-0000000000"], openai: ["o-key-0000000000"] });
    const result = await validateCreditCardReceiptImages("user-1", [bigJpeg]);
    expect(calls).toEqual(["openai"]);
    expect(result.provider).toBe("openai");
  });
});

import {
  afterAll,
  afterEach,
  beforeEach,
  describe,
  expect,
  jest,
  mock,
  spyOn,
  test,
} from "bun:test";

import { AiProviderError } from "@/lib/ai/errors";
import {
  RECEIPT_BATCH_DEADLINE_MS,
  RECEIPT_NOT_CHECKED_FOR_TIME,
} from "@/lib/ai/receipt-chain";
import { TRANSPORTS, type TransportRequest } from "@/lib/ai/transports";

process.env.SKIP_ENV_VALIDATION ??= "1";
process.env.DATABASE_URL ??= "postgresql://test:test@127.0.0.1:1/test";
mock.module("server-only", () => ({}));

const { receiptService } = await import("./receipt.service");
const { aiApiKeyService } = await import("./ai-api-key.service");
const { creditCardService } = await import("./credit-card.service");
const { storageService } = await import("./storage.service");

const START = new Date("2026-12-21T00:00:00Z").getTime();
const originalGemini = TRANSPORTS.gemini;

let storageReadMs: number;
let reads: number;
let transportCalls: { atMs: number; timeoutMs: number }[];

const elapsed = () => Date.now() - START;
const advance = (ms: number) => jest.setSystemTime(Date.now() + ms);

function items(count: number) {
  return Array.from({ length: count }, (_, i) => ({
    storagePath: `receipts/${i}.png`,
    originalFileName: `${i}.png`,
  }));
}

async function analyze(count: number) {
  const { groups } = await receiptService.analyzeUploadBatch("user-1", {
    items: items(count),
  });
  return groups.flatMap((group) => group.items);
}

beforeEach(() => {
  jest.useFakeTimers();
  jest.setSystemTime(START);
  storageReadMs = 0;
  reads = 0;
  transportCalls = [];
  delete process.env.AI_PLATFORM_KEYS;
  spyOn(console, "warn").mockImplementation(() => {});
  spyOn(creditCardService, "list").mockResolvedValue([]);
  spyOn(aiApiKeyService, "getUserKeysSnapshot").mockResolvedValue({
    anthropic: [],
    openai: [],
    gemini: ["gemini-key-0000000000"],
    groq: [],
  });
  spyOn(storageService, "readPrivate").mockImplementation(async () => {
    reads += 1;
    advance(storageReadMs);
    return Buffer.from([1, 2, 3]);
  });
  TRANSPORTS.gemini = async (req: TransportRequest) => {
    transportCalls.push({ atMs: elapsed(), timeoutMs: req.timeoutMs });
    advance(req.timeoutMs);
    throw new AiProviderError("timeout", "slow");
  };
});

afterEach(() => {
  jest.useRealTimers();
  mock.restore();
});

afterAll(() => {
  TRANSPORTS.gemini = originalGemini;
});

describe("analyzeUploadBatch deadline", () => {
  test("marks receipts after the budget as not checked without reading them", async () => {
    const analyzed = await analyze(8);

    expect(analyzed).toHaveLength(8);
    expect(analyzed.every((item) => item.ai.verdict === "skipped")).toBe(true);
    const outOfTime = analyzed.filter(
      (item) => item.ai.summary === RECEIPT_NOT_CHECKED_FOR_TIME,
    );
    expect(outOfTime.length).toBeGreaterThan(0);
    expect(reads).toBe(8 - outOfTime.length);
    expect(elapsed()).toBeLessThanOrEqual(RECEIPT_BATCH_DEADLINE_MS);
  });

  test("counts slow storage reads against the budget", async () => {
    storageReadMs = 20_000;

    const analyzed = await analyze(8);

    expect(analyzed.every((item) => item.ai.verdict === "skipped")).toBe(true);
    expect(transportCalls.length).toBeGreaterThan(0);
    for (const call of transportCalls) {
      expect(call.atMs + call.timeoutMs).toBeLessThanOrEqual(
        RECEIPT_BATCH_DEADLINE_MS,
      );
    }
  });

  test("skips the combined payment read when a receipt was not checked", async () => {
    const keySnapshot = spyOn(aiApiKeyService, "getUserKeysSnapshot");
    spyOn(storageService, "readPrivate").mockImplementation(async () => {
      reads += 1;
      if (reads === 2) advance(RECEIPT_BATCH_DEADLINE_MS - 1_000);
      return Buffer.from([1, 2, 3]);
    });

    const { groups } = await receiptService.analyzeUploadBatch("user-1", {
      items: items(2),
      transactionMode: "combined",
    });

    expect(groups.flatMap((group) => group.items)).toHaveLength(2);
    expect(reads).toBe(2);
    expect(keySnapshot).toHaveBeenCalledTimes(2);
  });

  test("stops waiting on a storage read that outlasts the batch", async () => {
    spyOn(storageService, "readPrivate").mockImplementation(() => {
      queueMicrotask(() =>
        jest.advanceTimersByTime(RECEIPT_BATCH_DEADLINE_MS + 1),
      );
      return new Promise(() => {});
    });

    const analyzed = await analyze(1);

    expect(analyzed).toHaveLength(1);
    expect(analyzed[0]?.ai.skipReason).toBe("out_of_time");
    expect(analyzed[0]?.ai.summary).toBe(RECEIPT_NOT_CHECKED_FOR_TIME);
  });

  test("marks receipts skipped for time with the out of time reason", async () => {
    const analyzed = await analyze(8);
    const outOfTime = analyzed.filter(
      (item) => item.ai.summary === RECEIPT_NOT_CHECKED_FOR_TIME,
    );
    expect(outOfTime.length).toBeGreaterThan(0);
    expect(
      outOfTime.every((item) => item.ai.skipReason === "out_of_time"),
    ).toBe(true);
  });

  test("labels a receipt out of time when the read used up the batch", async () => {
    storageReadMs = RECEIPT_BATCH_DEADLINE_MS - 1_000;

    const analyzed = await analyze(1);

    expect(analyzed[0]?.ai.skipReason).toBe("out_of_time");
    expect(analyzed[0]?.ai.summary).toBe(RECEIPT_NOT_CHECKED_FOR_TIME);
    expect(transportCalls).toHaveLength(0);
  });

  test("keeps the no keys reason when a read outlasts the batch without keys", async () => {
    spyOn(aiApiKeyService, "getUserKeysSnapshot").mockResolvedValue({
      anthropic: [],
      openai: [],
      gemini: [],
      groq: [],
    });
    spyOn(storageService, "readPrivate").mockImplementation(() => {
      queueMicrotask(() =>
        jest.advanceTimersByTime(RECEIPT_BATCH_DEADLINE_MS + 1),
      );
      return new Promise(() => {});
    });

    const analyzed = await analyze(1);

    expect(analyzed[0]?.ai.skipReason).toBe("no_keys");
  });
});

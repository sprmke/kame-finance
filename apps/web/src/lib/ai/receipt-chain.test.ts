import { afterEach, beforeEach, describe, expect, it, jest } from "bun:test";

import {
  RECEIPT_BATCH_DEADLINE_MS,
  RECEIPT_DEADLINE_MS,
  createReceiptBatchBudget,
  receiptDeadlineMs,
} from "./receipt-chain";

const START = new Date("2026-12-21T00:00:00Z").getTime();
const at = (elapsedMs: number) => jest.setSystemTime(START + elapsedMs);

beforeEach(() => {
  jest.useFakeTimers();
  at(0);
});
afterEach(() => {
  jest.useRealTimers();
});

describe("createReceiptBatchBudget", () => {
  it("stays under the 300 second route limit", () => {
    expect(RECEIPT_BATCH_DEADLINE_MS).toBeLessThan(300_000);
  });

  it("fixes the end time when the batch starts", () => {
    const budget = createReceiptBatchBudget();
    at(100_000);
    expect(budget.endsAt).toBe(START + RECEIPT_BATCH_DEADLINE_MS);
  });

  it("has time left until 3 seconds remain", () => {
    const budget = createReceiptBatchBudget();
    at(RECEIPT_BATCH_DEADLINE_MS - 3_001);
    expect(budget.hasTimeLeft()).toBe(true);
    at(RECEIPT_BATCH_DEADLINE_MS - 3_000);
    expect(budget.hasTimeLeft()).toBe(false);
    at(RECEIPT_BATCH_DEADLINE_MS + 60_000);
    expect(budget.hasTimeLeft()).toBe(false);
  });
});

describe("receiptDeadlineMs", () => {
  it("is the receipt's own deadline without a batch", () => {
    expect(receiptDeadlineMs()).toBe(RECEIPT_DEADLINE_MS);
  });

  it("shrinks to what is left of the batch, measured when asked", () => {
    const budget = createReceiptBatchBudget();
    expect(receiptDeadlineMs(budget.endsAt)).toBe(RECEIPT_DEADLINE_MS);
    at(RECEIPT_BATCH_DEADLINE_MS - 20_000);
    expect(receiptDeadlineMs(budget.endsAt)).toBe(20_000);
  });
});

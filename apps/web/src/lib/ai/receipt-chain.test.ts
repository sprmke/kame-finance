import { afterEach, beforeEach, describe, expect, it, jest } from "bun:test";

import {
  RECEIPT_BATCH_DEADLINE_MS,
  RECEIPT_DEADLINE_MS,
  createReceiptBatchBudget,
} from "./receipt-chain";

describe("createReceiptBatchBudget", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date("2026-12-21T00:00:00Z"));
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  it("stays under the 300 second route limit", () => {
    expect(RECEIPT_BATCH_DEADLINE_MS).toBeLessThan(300_000);
  });

  it("gives each receipt its own deadline while the batch has plenty of time", () => {
    const budget = createReceiptBatchBudget();
    expect(budget.nextReceiptDeadlineMs()).toBe(RECEIPT_DEADLINE_MS);
    jest.advanceTimersByTime(100_000);
    expect(budget.nextReceiptDeadlineMs()).toBe(RECEIPT_DEADLINE_MS);
  });

  it("shrinks the last deadline to what is left and then reports no time", () => {
    const budget = createReceiptBatchBudget();
    jest.advanceTimersByTime(RECEIPT_BATCH_DEADLINE_MS - 20_000);
    expect(budget.nextReceiptDeadlineMs()).toBe(20_000);
    jest.advanceTimersByTime(18_000);
    expect(budget.nextReceiptDeadlineMs()).toBeNull();
    jest.advanceTimersByTime(60_000);
    expect(budget.nextReceiptDeadlineMs()).toBeNull();
  });
});

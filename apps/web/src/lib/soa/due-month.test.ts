import { describe, expect, it } from "bun:test";

import {
  dueMonthPaidSummary,
  isDueEntrySettled,
} from "./due-month";

describe("isDueEntrySettled", () => {
  it("treats paidAt as settled", () => {
    expect(
      isDueEntrySettled({
        paidAt: new Date(),
        totalDue: "1,000.00",
        minimumDue: "500.00",
      }),
    ).toBe(true);
  });

  it("treats zero-balance dues as settled without paidAt", () => {
    expect(
      isDueEntrySettled({
        paidAt: null,
        totalDue: "0.00",
        minimumDue: "0.00",
      }),
    ).toBe(true);
  });

  it("keeps open balances unsettled", () => {
    expect(
      isDueEntrySettled({
        paidAt: null,
        totalDue: "5,000.00",
        minimumDue: "500.00",
      }),
    ).toBe(false);
  });

  it("treats skippedAt as settled", () => {
    expect(
      isDueEntrySettled({
        paidAt: null,
        skippedAt: new Date(),
        totalDue: "—",
        minimumDue: "—",
      }),
    ).toBe(true);
  });
});

describe("dueMonthPaidSummary", () => {
  it("counts zero-balance rows toward paid", () => {
    const summary = dueMonthPaidSummary(
      [
        {
          statementPeriodKey: "2026-11",
          paidAt: null,
          totalDue: "0.00",
          minimumDue: "0.00",
        },
        {
          statementPeriodKey: "2026-11",
          paidAt: null,
          totalDue: "10,000.00",
          minimumDue: "500.00",
        },
      ],
      "2026-11",
    );
    expect(summary).toEqual({ paidCount: 1, totalCount: 2 });
  });
});

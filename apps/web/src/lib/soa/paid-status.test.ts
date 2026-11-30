import { describe, expect, it } from "bun:test";

import {
  isStatementMarkedPaid,
  isZeroBalanceStatement,
  type DueEntryPaidMatchInput,
} from "./paid-status";

const novemberStatement = {
  issuerId: "metrobank",
  cardLast4: "7732",
  dueDateYmd: "2026-12-03",
  statementMonth: 11,
  statementYear: 2026,
  totalDue: "0.00",
  minimumDue: "0.00",
};

const octoberPaidDue: DueEntryPaidMatchInput = {
  issuerId: "metrobank",
  cardLast4: "7732",
  dueDateYmd: "2026-11-03",
  paidAt: new Date("2026-10-19"),
  statementPeriodKey: "2026-10",
};

describe("isZeroBalanceStatement", () => {
  it("treats explicit 0.00 total and minimum as zero", () => {
    expect(
      isZeroBalanceStatement({ totalDue: "0.00", minimumDue: "0.00" }),
    ).toBe(true);
  });

  it("does not treat missing amounts as zero", () => {
    expect(isZeroBalanceStatement({ totalDue: null, minimumDue: null })).toBe(
      false,
    );
    expect(isZeroBalanceStatement({ totalDue: "—", minimumDue: "—" })).toBe(
      false,
    );
  });

  it("requires total due to be non-positive", () => {
    expect(
      isZeroBalanceStatement({ totalDue: "20,711.31", minimumDue: "0.00" }),
    ).toBe(false);
  });
});

describe("isStatementMarkedPaid", () => {
  it("marks an explicit zero-balance SOA as paid without a due receipt", () => {
    expect(isStatementMarkedPaid(novemberStatement, [])).toBe(true);
  });

  it("does not inherit paid from the prior cycle whose due falls in this month", () => {
    expect(
      isStatementMarkedPaid(
        {
          ...novemberStatement,
          totalDue: "5,000.00",
          minimumDue: "500.00",
        },
        [octoberPaidDue],
      ),
    ).toBe(false);
  });

  it("still matches paid when statementPeriodKey equals the SOA billing month", () => {
    expect(
      isStatementMarkedPaid(
        {
          ...novemberStatement,
          totalDue: "5,000.00",
          minimumDue: "500.00",
        },
        [
          {
            ...octoberPaidDue,
            dueDateYmd: "2026-12-03",
            statementPeriodKey: "2026-11",
          },
        ],
      ),
    ).toBe(true);
  });

  it("matches paid by exact due-date key", () => {
    expect(
      isStatementMarkedPaid(
        {
          ...novemberStatement,
          totalDue: "5,000.00",
          minimumDue: "500.00",
        },
        [
          {
            issuerId: "metrobank",
            cardLast4: "7732",
            dueDateYmd: "2026-12-03",
            paidAt: new Date("2026-11-20"),
            statementPeriodKey: null,
          },
        ],
      ),
    ).toBe(true);
  });
});

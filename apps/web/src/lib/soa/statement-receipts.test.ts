import { describe, expect, it } from "bun:test";

import type { StatementDueEntryRow } from "./statement-due-entry";
import {
  receiptsForStatement,
  type StatementReceiptLink,
} from "./statement-receipts";

function due(
  partial: Partial<StatementDueEntryRow> & Pick<StatementDueEntryRow, "id">,
): StatementDueEntryRow {
  return {
    issuerId: "metrobank",
    cardLast4: "3746",
    dueDateYmd: "2026-09-25",
    paidAt: new Date("2026-09-20"),
    statementPeriodKey: "2026-09",
    ...partial,
  };
}

function receipt(
  partial: Partial<StatementReceiptLink>,
): StatementReceiptLink {
  return {
    dueEntryId: "due-1",
    parsedCardLast4: "3746",
    statementPeriodKey: "2026-09",
    dueDateYmd: "2026-09-25",
    bankDetected: "Metrobank",
    createdAt: "2026-09-20T00:00:00.000Z",
    ...partial,
  };
}

const statement = {
  issuerId: "metrobank",
  cardLast4: "3746",
  dueDateYmd: "2026-09-25",
  statementMonth: 9,
  statementYear: 2026,
};

describe("receiptsForStatement", () => {
  it("returns receipts linked to the statement due entry", () => {
    const result = receiptsForStatement(
      statement,
      [due({ id: "due-1" })],
      [
        receipt({ dueEntryId: "due-2", parsedCardLast4: "7015" }),
        receipt({ dueEntryId: "due-1" }),
      ],
    );
    expect(result.map((item) => item.dueEntryId)).toEqual(["due-1"]);
  });

  it("matches an unlinked receipt by card, bank, and statement month", () => {
    const result = receiptsForStatement(statement, [], [
      receipt({
        dueEntryId: null,
        statementPeriodKey: "2026-08",
        dueDateYmd: "2026-08-25",
      }),
      receipt({ dueEntryId: null, createdAt: "2026-09-21T00:00:00.000Z" }),
    ]);

    expect(result).toHaveLength(1);
    expect(result[0]?.statementPeriodKey).toBe("2026-09");
  });

  it("does not attach another bank that shares the last 4", () => {
    const result = receiptsForStatement(statement, [], [
      receipt({ dueEntryId: null, bankDetected: "BPI" }),
    ]);
    expect(result).toEqual([]);
  });

  it("keeps a receipt on its linked due when that due is this statement", () => {
    const result = receiptsForStatement(
      statement,
      [due({ id: "due-1", paidAt: null })],
      [
        receipt({
          dueEntryId: "due-1",
          parsedCardLast4: null,
          statementPeriodKey: null,
          dueDateYmd: null,
        }),
      ],
    );
    expect(result).toHaveLength(1);
  });

  it("orders multiple receipts newest first", () => {
    const result = receiptsForStatement(
      statement,
      [due({ id: "due-1" })],
      [
        receipt({ createdAt: "2026-09-18T00:00:00.000Z" }),
        receipt({ createdAt: "2026-09-22T00:00:00.000Z" }),
      ],
    );
    expect(result.map((item) => item.createdAt)).toEqual([
      "2026-09-22T00:00:00.000Z",
      "2026-09-18T00:00:00.000Z",
    ]);
  });

  it("does not attach a prior-cycle receipt when the new SOA is zero balance", () => {
    const novemberStatement = {
      issuerId: "metrobank",
      cardLast4: "7732",
      dueDateYmd: "2026-12-03",
      statementMonth: 11,
      statementYear: 2026,
    };
    const octoberDue = due({
      id: "due-oct",
      issuerId: "metrobank",
      cardLast4: "7732",
      dueDateYmd: "2026-11-03",
      statementPeriodKey: "2026-10",
      paidAt: new Date("2026-10-19"),
    });
    const novemberDue = due({
      id: "due-nov",
      issuerId: "metrobank",
      cardLast4: "7732",
      dueDateYmd: "2026-12-03",
      statementPeriodKey: "2026-11",
      paidAt: new Date("2026-11-12"),
    });
    const octoberReceipt = receipt({
      dueEntryId: "due-oct",
      parsedCardLast4: "7732",
      statementPeriodKey: "2026-10",
      dueDateYmd: "2026-11-03",
      createdAt: "2026-10-19T00:00:00.000Z",
    });

    const result = receiptsForStatement(
      novemberStatement,
      [octoberDue, novemberDue],
      [octoberReceipt],
    );

    expect(result).toEqual([]);
  });

  it("does not match an unlinked receipt by due-date month alone", () => {
    const novemberStatement = {
      issuerId: "rcbc",
      cardLast4: "9001",
      dueDateYmd: "2026-12-04",
      statementMonth: 11,
      statementYear: 2026,
    };
    const result = receiptsForStatement(novemberStatement, [], [
      receipt({
        dueEntryId: null,
        parsedCardLast4: "9001",
        bankDetected: "RCBC",
        statementPeriodKey: null,
        dueDateYmd: "2026-11-03",
      }),
    ]);
    expect(result).toEqual([]);
  });
});

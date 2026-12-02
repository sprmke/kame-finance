import { describe, expect, test } from "bun:test";

import { countMissingSoaCards } from "./missing-soa";

describe("countMissingSoaCards", () => {
  test("ignores placeholders that are still waiting for the statement date", () => {
    expect(
      countMissingSoaCards([
        { issuerId: "metrobank", cardLast4: "3746", soaMissing: false },
        { issuerId: "bpi", cardLast4: "0018", soaMissing: false },
        { issuerId: "maya", cardLast4: "0884" },
      ]),
    ).toBe(0);
  });

  test("counts each card once even with rows from multiple periods", () => {
    expect(
      countMissingSoaCards([
        { issuerId: "metrobank", cardLast4: "3746", soaMissing: true },
        { issuerId: "metrobank", cardLast4: "3746", soaMissing: true },
        { issuerId: "bpi", cardLast4: "0018", soaMissing: true },
      ]),
    ).toBe(2);
  });

  test("matches cards case-insensitively and ignores padded last-4 values", () => {
    expect(
      countMissingSoaCards([
        { issuerId: " BPI ", cardLast4: "0018", soaMissing: true },
        { issuerId: "bpi", cardLast4: " 0018 ", soaMissing: true },
      ]),
    ).toBe(1);
  });
});

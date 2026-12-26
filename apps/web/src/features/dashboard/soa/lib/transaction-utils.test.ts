import { describe, expect, test } from "bun:test";

import { classifyTransaction } from "./transaction-utils";

describe("classifyTransaction", () => {
  test("treats finance charges as a fee, including the plural form", () => {
    expect(classifyTransaction("FINANCE CHARGE", "4,193.66")).toBe("fee");
    expect(classifyTransaction("FINANCE CHARGES", "4,193.66")).toBe("fee");
  });

  test("uses the Interest & fees category when the description looks like a purchase", () => {
    expect(
      classifyTransaction("SHOPEE PH,", "100.00", "interest_fees"),
    ).toBe("fee");
    expect(classifyTransaction("SHOPEE PH,", "100.00")).toBe("purchase");
  });

  test("keeps credit and payment amounts even if categorized as interest", () => {
    expect(
      classifyTransaction("CASH PAYMENT", "100.00 (CR)", "interest_fees"),
    ).toBe("payment");
  });
});

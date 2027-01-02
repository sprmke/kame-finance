import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

describe("retired Gemini models", () => {
  it.each([
    "src/lib/ai/receipt-chain.ts",
    "src/server/services/receipt-validation.service.ts",
    "src/server/services/transaction-category-ai.service.ts",
  ])("%s does not call gemini-2.5-flash", (file) => {
    expect(readFileSync(join(process.cwd(), file), "utf8")).not.toContain("gemini-2.5-flash");
  });
});

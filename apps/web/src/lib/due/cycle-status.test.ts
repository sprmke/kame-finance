import { describe, expect, it } from "bun:test";

import {
  canSkipDueEntry,
  canUnskipDueEntry,
  isDueCycleClosed,
  isDueEntrySkipped,
} from "./cycle-status";

describe("canSkipDueEntry", () => {
  it("allows skip on an open expected row", () => {
    expect(
      canSkipDueEntry({
        source: "expected",
        paidAt: null,
        skippedAt: null,
      }),
    ).toBe(true);
  });

  it("does not skip an SOA-backed due", () => {
    expect(
      canSkipDueEntry({
        source: "soa",
        paidAt: null,
        skippedAt: null,
      }),
    ).toBe(false);
  });

  it("does not skip a paid or already skipped row", () => {
    expect(
      canSkipDueEntry({
        source: "expected",
        paidAt: new Date(),
        skippedAt: null,
      }),
    ).toBe(false);
    expect(
      canSkipDueEntry({
        source: "expected",
        paidAt: null,
        skippedAt: new Date(),
      }),
    ).toBe(false);
  });
});

describe("isDueCycleClosed", () => {
  it("treats paid and skipped rows as closed", () => {
    expect(isDueCycleClosed({ paidAt: new Date() })).toBe(true);
    expect(isDueCycleClosed({ skippedAt: new Date() })).toBe(true);
    expect(isDueEntrySkipped({ skippedAt: new Date() })).toBe(true);
    expect(canUnskipDueEntry({ skippedAt: new Date() })).toBe(true);
  });

  it("leaves open rows unsettled", () => {
    expect(isDueCycleClosed({ paidAt: null, skippedAt: null })).toBe(false);
    expect(canUnskipDueEntry({ skippedAt: null })).toBe(false);
  });
});

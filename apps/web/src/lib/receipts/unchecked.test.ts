import { describe, expect, test } from "bun:test";

import { skippedReceiptAi } from "./ai-skip";
import {
  isCleanSuccess,
  stepsThatRan,
  uncheckedReceipts,
  uncheckedWarning,
  type UncheckedReceipt,
} from "./unchecked";

const checked = {
  verdict: "valid",
  skipReason: undefined,
} as const;

describe("uncheckedReceipts", () => {
  test("lists only skipped receipts with a plain reason", () => {
    const list = uncheckedReceipts([
      { storagePath: "a", originalFileName: "a.png", ai: checked },
      {
        storagePath: "b",
        originalFileName: "b.png",
        ai: skippedReceiptAi("x", "out_of_time"),
      },
      { storagePath: "c", ai: skippedReceiptAi("x", "no_keys") },
      { storagePath: "d", ai: skippedReceiptAi("x", "unavailable") },
    ]);
    expect(list).toEqual([
      { fileName: "b.png", reason: "ran out of time" },
      { fileName: "c", reason: "no AI keys are set" },
      { fileName: "d", reason: "the AI was unavailable" },
    ]);
  });
});

describe("uncheckedWarning", () => {
  const one: UncheckedReceipt[] = [
    { fileName: "a", reason: "ran out of time" },
  ];

  test("is null when everything was checked", () => {
    expect(uncheckedWarning([], false)).toBeNull();
  });

  test("gives the count and the reason", () => {
    expect(uncheckedWarning(one, false)).toBe(
      "1 receipt was not checked: ran out of time. Try it again later.",
    );
    expect(
      uncheckedWarning(
        [...one, { fileName: "b", reason: "ran out of time" }],
        false,
      ),
    ).toBe(
      "2 receipts were not checked: ran out of time. Try them again later.",
    );
  });

  test("joins different reasons once each", () => {
    expect(
      uncheckedWarning(
        [
          { fileName: "a", reason: "ran out of time" },
          { fileName: "b", reason: "no AI keys are set" },
          { fileName: "c", reason: "ran out of time" },
        ],
        false,
      ),
    ).toBe(
      "3 receipts were not checked: ran out of time, no AI keys are set. Try them again later.",
    );
  });

  test("says when the payment was held back", () => {
    expect(uncheckedWarning(one, true)).toBe(
      "1 receipt was not checked: ran out of time. The payment was not recorded. Try it again later.",
    );
  });
});

describe("isCleanSuccess", () => {
  test("a warned job is not a clean success, so its dialog can be closed", () => {
    expect(isCleanSuccess({ settled: "success", warning: null })).toBe(true);
    expect(isCleanSuccess({ settled: "success" })).toBe(true);
    expect(
      isCleanSuccess({
        settled: "success",
        warning: "1 receipt was not checked",
      }),
    ).toBe(false);
    expect(isCleanSuccess({ settled: "error", warning: null })).toBe(false);
    expect(isCleanSuccess({ settled: null })).toBe(false);
  });
});

describe("stepsThatRan", () => {
  const steps = [
    "upload",
    "prepare",
    "validate",
    "save",
    "mark_paid",
    "reminders",
    "sync",
  ].map((id) => ({ id }));

  test("keeps every step when something was checked", () => {
    expect(stepsThatRan(steps, false)).toHaveLength(7);
    expect(stepsThatRan(steps, undefined)).toHaveLength(7);
  });

  test("drops the steps that need a check when nothing was checked", () => {
    expect(stepsThatRan(steps, true).map((step) => step.id)).toEqual([
      "upload",
      "prepare",
      "save",
    ]);
  });
});

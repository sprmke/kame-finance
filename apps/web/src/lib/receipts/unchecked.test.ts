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
    { fileName: "a.png", reason: "ran out of time" },
  ];

  test("is null when everything was checked", () => {
    expect(uncheckedWarning([], false)).toBeNull();
  });

  test("names the file and the reason", () => {
    expect(uncheckedWarning(one, false)).toBe(
      "1 receipt was not checked: a.png (ran out of time). Try it again later.",
    );
  });

  test("names every file with its own reason", () => {
    expect(
      uncheckedWarning(
        [
          { fileName: "a.png", reason: "ran out of time" },
          { fileName: "b.png", reason: "no AI keys are set" },
        ],
        false,
      ),
    ).toBe(
      "2 receipts were not checked: a.png (ran out of time), b.png (no AI keys are set). Try them again later.",
    );
  });

  test("shows the first five files and counts the rest", () => {
    const many = Array.from({ length: 8 }, (_, i) => ({
      fileName: `${i}.png`,
      reason: "ran out of time",
    }));
    expect(uncheckedWarning(many, false)).toBe(
      "8 receipts were not checked: 0.png (ran out of time), 1.png (ran out of time), 2.png (ran out of time), 3.png (ran out of time), 4.png (ran out of time) and 3 more. Try them again later.",
    );
  });

  test("says when the payment was held back", () => {
    expect(uncheckedWarning(one, true)).toBe(
      "1 receipt was not checked: a.png (ran out of time). The payment was not recorded. Try it again later.",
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
    "calendar",
    "sync",
  ].map((id) => ({ id }));
  const ids = (list: { id: string }[]) => list.map((step) => step.id);

  test("keeps every step when everything was checked", () => {
    expect(stepsThatRan(steps, {})).toHaveLength(8);
    expect(
      stepsThatRan(steps, { noneChecked: false, paymentHeld: false }),
    ).toHaveLength(8);
  });

  test("drops the steps that need a check when nothing was checked", () => {
    expect(ids(stepsThatRan(steps, { noneChecked: true }))).toEqual([
      "upload",
      "prepare",
      "save",
    ]);
  });

  test("drops the payment steps when the payment was held back", () => {
    expect(ids(stepsThatRan(steps, { paymentHeld: true }))).toEqual([
      "upload",
      "prepare",
      "validate",
      "save",
    ]);
  });
});

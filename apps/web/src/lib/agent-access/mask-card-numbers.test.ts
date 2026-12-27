import { expect, test } from "bun:test";

import { maskCardNumbers } from "./mask-card-numbers";

test("masks a full card number in every common layout", () => {
  for (const [text, masked] of [
    ["PAY 4111111111111234 OK", "PAY •••• 1234 OK"],
    ["4111 1111 1111 1234", "•••• 1234"],
    ["4111-1111-1111-1234", "•••• 1234"],
    ["3711 111111 11234", "•••• 1234"],
    ["3056 930902 1234", "•••• 1234"],
    ["4111\u00a01111\u00a01111\u00a01234", "•••• 1234"],
    ["4111.1111.1111.1234", "•••• 1234"],
    ["4111\t1111\t1111\t1234", "•••• 1234"],
    ["4111\n1111\n1111\n1234", "•••• 1234"],
    ["4111\u20131111\u20131111\u20131234", "•••• 1234"],
    ["4111 - 1111 - 1111 - 1234", "•••• 1234"],
    ["4111/1111/1111/1234", "•••• 1234"],
    ["3711.111111.11234", "•••• 1234"],
  ] as const) {
    expect(maskCardNumbers(text)).toBe(masked);
  }
});

test("leaves dates, amounts, phones and ids alone", () => {
  for (const text of [
    "2026-12-01 2026-12-02",
    "09171234567",
    "1,250,000.00",
    "BPI •••• 1234",
    "2026.12.01 - 2026.12.02",
    "PHP 1.250.000,00 / 1.250.500,00",
    "2024 2025 2026",
  ]) {
    expect(maskCardNumbers(text)).toBe(text);
  }
});

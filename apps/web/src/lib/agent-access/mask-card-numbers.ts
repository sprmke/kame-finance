/** 4-4-4-(1 to 7) digits, or the 4-6-5 Amex and 4-6-4 Diners layouts, with optional single separators. */
const CARD_NUMBER_RE =
  /(?<!\d)(?:\d{4}[ -]?\d{4}[ -]?\d{4}[ -]?\d{1,7}|\d{4}[ -]?\d{6}[ -]?\d{4,5})(?!\d)/g;

/** Free text from a bank or a person can hold a full card number. Keep the last 4. */
export function maskCardNumbers(text: string): string {
  return text.replace(
    CARD_NUMBER_RE,
    (match) => `•••• ${match.replace(/\D/g, "").slice(-4)}`,
  );
}

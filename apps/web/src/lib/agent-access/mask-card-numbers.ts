/** Up to 3 spaces, dots, dashes, slashes or invisible characters, as copied text and PDFs have them. */
const GAP = String.raw`[\s./_·\p{Pd}\p{Cf}]{0,3}`;

/** 4-4-4-(1 to 7) digits, the 4-6-5 Amex and 4-6-4 Diners layouts, or BPI's 6-1-2-7, with optional gaps. */
const CARD_NUMBER_RE = new RegExp(
  String.raw`(?<!\d)(?:\d{4}${GAP}\d{4}${GAP}\d{4}${GAP}\d{1,7}|\d{4}${GAP}\d{6}${GAP}\d{4,5}|\d{6}${GAP}\d${GAP}\d{2}${GAP}\d{7})(?!\d)`,
  "gu",
);

/** Free text from a bank or a person can hold a full card number. Keep the last 4. */
export function maskCardNumbers(text: string): string {
  return text.replace(
    CARD_NUMBER_RE,
    (match) => `•••• ${match.replace(/\D/g, "").slice(-4)}`,
  );
}

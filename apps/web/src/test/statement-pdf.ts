import PDFDocument from "pdfkit";

/** A made-up BPI statement, locked like the real ones when a password is given. */
export async function statementPdf(options: {
  /** Left out, the file names no card. */
  last4?: string;
  password?: string;
  statementDate?: string;
  dueDate?: string;
  total?: string;
  minimum?: string;
}): Promise<Buffer> {
  const {
    last4,
    password,
    statementDate = "APRIL 05, 2026",
    dueDate = "APRIL 25, 2026",
    total = "8,450.50",
    minimum = "422.53",
  } = options;
  const doc = new PDFDocument({ userPassword: password });
  const chunks: Buffer[] = [];
  doc.on("data", (chunk: Buffer) => chunks.push(chunk));
  const done = new Promise<void>((resolve) => doc.on("end", () => resolve()));
  for (const line of [
    "BPI Credit Card Electronic Statement of Account",
    "SYNTHETIC STATEMENT FOR TESTS",
    ...(last4 ? [`Card Number 4111 1111 1111 ${last4}`] : []),
    `Statement Date: ${statementDate}`,
    `Payment Due Date: ${dueDate}`,
    `TOTAL AMOUNT DUE PHP ${total}`,
    `MINIMUM AMOUNT DUE PHP ${minimum}`,
    "Transaction Date Post Date Description Amount",
    "March 10 March 11 TEST GROCERY 1,299.00",
    "March 12 March 13 TEST PHARMACY 350.50",
    "March 15 March 16 Payment - Thank You -5,000.00",
    "Installment Balance Summary",
  ]) {
    doc.text(line);
  }
  doc.end();
  await done;
  return Buffer.concat(chunks);
}

import { FlatCompat } from "@eslint/eslintrc";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

const compat = new FlatCompat({ baseDirectory: dirname(fileURLToPath(import.meta.url)) });

export default [
  { ignores: [".next/**", "node_modules/**", "next-env.d.ts"] },
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  {
    files: [
      "src/lib/reminders/notification-body.ts",
      "src/lib/soa/gmail-fetch.ts",
      "src/lib/soa/google-calendar.ts",
      "src/lib/soa/logger.ts",
      "src/lib/soa/month.ts",
      "src/lib/soa/ocr-env.ts",
      "src/lib/soa/parse-soa.ts",
      "src/lib/soa/parse-transactions.ts",
      "src/lib/soa/pdf-ocr.ts",
      "src/lib/soa/pdf.ts",
      "src/lib/soa/run.ts",
      "src/lib/soa/summary-pdf.ts",
      "src/lib/soa/text-quality.ts",
      "src/lib/soa/types.ts",
    ],
    rules: { "@typescript-eslint/ban-ts-comment": "warn" },
  },
  {
    files: ["**/*.cjs"],
    rules: { "@typescript-eslint/no-require-imports": "off" },
  },
];

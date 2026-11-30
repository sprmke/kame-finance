import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, test } from "bun:test";

const ROOT = join(import.meta.dir, "../../..");
const GLOBALS = readFileSync(join(ROOT, "src/app/globals.css"), "utf8");
const TAILWIND = readFileSync(join(ROOT, "tailwind.config.ts"), "utf8");
const FONTS = readFileSync(join(ROOT, "src/lib/fonts.ts"), "utf8");

function cssVarNames(block: string): string[] {
  return [...block.matchAll(/--([a-z0-9-]+)\s*:/g)].map((match) => match[1]!);
}

describe("Stripe design tokens", () => {
  test("configures Inter and Source Code Pro as the app fonts", () => {
    expect(FONTS).toContain('from "next/font/google"');
    expect(FONTS).toContain("Inter");
    expect(FONTS).toContain("Source_Code_Pro");
    expect(FONTS).toContain('variable: "--font-sans"');
    expect(FONTS).toContain('variable: "--font-mono"');
  });

  test("defines light and dark brand, chart, and tone tokens", () => {
    const required = [
      "brand-600",
      "chart-1",
      "chart-7",
      "border-strong",
      "focus-ring",
      "tone-brand-bg",
      "tone-success-bg",
      "tone-danger-bg",
      "tone-orange-bg",
      "navy-900",
    ];

    for (const name of required) {
      expect(GLOBALS).toContain(`--${name}`);
    }

    const lightCount = (GLOBALS.match(/:root\s*\{/g) ?? []).length;
    const darkCount = (GLOBALS.match(/\.dark\s*\{/g) ?? []).length;
    expect(lightCount).toBeGreaterThanOrEqual(1);
    expect(darkCount).toBeGreaterThanOrEqual(1);

    const lightBlock = GLOBALS.slice(GLOBALS.indexOf(":root"));
    const darkBlock = GLOBALS.slice(GLOBALS.indexOf(".dark"));
    expect(cssVarNames(lightBlock).length).toBeGreaterThan(40);
    expect(cssVarNames(darkBlock).length).toBeGreaterThan(20);
  });

  test("exposes Stripe radius, tone colors, and easing in Tailwind", () => {
    expect(TAILWIND).toContain('xs: "2px"');
    expect(TAILWIND).toContain('sm: "4px"');
    expect(TAILWIND).toContain('md: "6px"');
    expect(TAILWIND).toContain('stripe: "cubic-bezier(0.25, 1, 0.5, 1)"');
    expect(TAILWIND).toContain("tone:");
    expect(TAILWIND).toContain("<alpha-value>");
    expect(TAILWIND).toContain('"2xl": "1264px"');
  });
});


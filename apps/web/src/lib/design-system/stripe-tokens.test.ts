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

  test("dark surfaces use charcoal navy scale (not Stripe blue navy)", () => {
    expect(GLOBALS).toContain("charcoal (dark UI");
    expect(GLOBALS).toMatch(/--navy-990:\s*240\s+8%\s+7%/);
    expect(GLOBALS).toMatch(/--navy-975:\s*240\s+7%\s+9%/);
    expect(GLOBALS).not.toMatch(/--navy-990:\s*226\s+62%\s+14%/);
  });

  test("overlays and theme-color avoid Stripe navy blue", () => {
    const dialog = readFileSync(
      join(ROOT, "src/components/ui/dialog.tsx"),
      "utf8",
    );
    const alertDialog = readFileSync(
      join(ROOT, "src/components/ui/alert-dialog.tsx"),
      "utf8",
    );
    const sheet = readFileSync(
      join(ROOT, "src/components/ui/sheet.tsx"),
      "utf8",
    );
    const layout = readFileSync(join(ROOT, "src/app/layout.tsx"), "utf8");
    for (const source of [dialog, alertDialog, sheet]) {
      expect(source).toContain("dark:bg-black/70");
      expect(source).not.toContain("226_70%");
      expect(source).not.toContain("0d1738");
    }
    expect(layout).toContain("BRAND.dark");
    expect(layout).not.toContain("#0d1738");
    const brandAssets = readFileSync(
      join(ROOT, "src/lib/brand/brandAssets.ts"),
      "utf8",
    );
    expect(brandAssets).toContain('#101013');
    expect(brandAssets).not.toContain("#0d1738");
  });

  test("actionable toasts use a full-width CTA on narrow viewports", () => {
    const sonner = readFileSync(
      join(ROOT, "src/components/ui/sonner.tsx"),
      "utf8",
    );
    expect(sonner).toContain("kame-toast-action");
    expect(sonner).toContain("!w-full");
    expect(GLOBALS).toContain(
      "[data-sonner-toast]:has([data-button])",
    );
    expect(GLOBALS).toContain("flex-wrap: wrap !important");
  });

  test("dashboard chrome avoids duplicate page titles and sidebar account", () => {
    const topBar = readFileSync(
      join(ROOT, "src/features/dashboard/components/DashboardTopBar.tsx"),
      "utf8",
    );
    const sidebar = readFileSync(
      join(ROOT, "src/features/dashboard/components/DashboardSidebar.tsx"),
      "utf8",
    );
    expect(topBar).toContain("only keep nested trails");
    expect(topBar).toContain("if (crumbs.length < 2) return []");
    expect(sidebar).not.toContain("AccountMenu");
    expect(sidebar).not.toContain("user:");
  });

  test("auth and marketing chrome stay themeable without fixed navy panels", () => {
    const auth = readFileSync(
      join(ROOT, "src/components/layout/AuthPageShell.tsx"),
      "utf8",
    );
    const header = readFileSync(
      join(ROOT, "src/features/marketing/components/MarketingHeader.tsx"),
      "utf8",
    );
    const landing = readFileSync(join(ROOT, "src/app/page.tsx"), "utf8");
    const dialog = readFileSync(
      join(ROOT, "src/components/ui/dialog.tsx"),
      "utf8",
    );

    expect(auth).toContain("ThemeToggle");
    expect(auth).toContain("bg-muted");
    expect(auth).not.toContain("bg-navy-990");
    expect(auth).not.toContain("Back to home");
    expect(auth).not.toContain("Kame Finance</p>");

    expect(header).toContain("ThemeToggle");
    expect(header).toContain('variant="outline"');
    expect(header).not.toContain("rounded-full");

    expect(landing).toContain('id="security"');
    expect(landing).toContain("bg-muted");
    expect(landing).not.toContain("bg-navy-990");
    expect(landing).not.toContain("Built on Supabase");
    expect(landing).not.toContain("Google OAuth");
    expect(landing).toContain("Never miss a due date.");

    expect(dialog).toContain("bg-card");
    expect(dialog).not.toContain("bg-muted/70");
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


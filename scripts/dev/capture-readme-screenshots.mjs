#!/usr/bin/env bun
/**
 * Capture portfolio screenshots for README.md into docs/screenshots/.
 *
 * Prerequisites:
 *   - Local UI on BASE_URL (default http://127.0.0.1:3005)
 *   - Playwright + Chromium (uses PW_EXE or the usual Playwright cache path)
 *   - AUTH_STATE storage file for authenticated dashboard routes
 *
 * Usage:
 *   bun scripts/dev/capture-readme-screenshots.mjs
 */
import { createRequire } from "node:module";
import { mkdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { copyFileSync, existsSync } from "node:fs";

async function loadChromium() {
  const require = createRequire(import.meta.url);
  const candidates = [
    "playwright",
    "/tmp/stripe-ds/node_modules/playwright",
    join(process.env.HOME ?? "", ".local/share/playwright/node_modules/playwright"),
  ];
  for (const id of candidates) {
    try {
      const mod = id.startsWith("/") ? require(id) : await import(id);
      return mod.chromium;
    } catch {
      /* try next */
    }
  }
  console.error(
    "Playwright not found. Install it once (e.g. in /tmp/stripe-ds) or set NODE_PATH.",
  );
  process.exit(1);
}

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../..");
const OUT = join(ROOT, "docs/screenshots");
const BASE = process.env.BASE_URL?.trim() || "http://127.0.0.1:3005";
const AUTH =
  process.env.AUTH_STATE?.trim() || "/tmp/kame-shots/feedback/auth.json";
const PW =
  process.env.PW_EXE?.trim() ||
  `${process.env.HOME}/Library/Caches/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-mac-arm64/chrome-headless-shell`;

const PAGES = [
  { name: "landing-hero", path: "/", auth: false },
  { name: "sign-in", path: "/login", auth: false },
  { name: "overview", path: "/dashboard", auth: true },
  { name: "credit-cards", path: "/dashboard/credit-cards", auth: true },
  { name: "soa", path: "/dashboard/soa", auth: true },
  { name: "reminders", path: "/dashboard/reminders", auth: true },
  { name: "receipts", path: "/dashboard/receipts", auth: true },
  { name: "settings", path: "/dashboard/settings", auth: true },
  { name: "overview-dark", path: "/dashboard", auth: true, theme: "dark" },
];

await mkdir(OUT, { recursive: true });

const logoSrc = join(ROOT, "apps/web/public/brand/kameFinanceIcon-512.png");
if (existsSync(logoSrc)) {
  copyFileSync(logoSrc, join(OUT, "logo.png"));
}

if (!existsSync(PW)) {
  console.error(`Chromium not found at ${PW}. Set PW_EXE.`);
  process.exit(1);
}

const chromium = await loadChromium();
const browser = await chromium.launch({ executablePath: PW });

async function dismissNoise(page) {
  for (const label of [/not now/i]) {
    const btn = page.getByRole("button", { name: label });
    if (await btn.count()) {
      try {
        await btn.first().click({ timeout: 800 });
        await page.waitForTimeout(300);
      } catch {
        /* ignore */
      }
    }
  }
  await page.keyboard.press("Escape").catch(() => {});
}

for (const pageSpec of PAGES) {
  const theme = pageSpec.theme ?? "light";
  if (pageSpec.auth && !existsSync(AUTH)) {
    console.warn(`skip ${pageSpec.name}: missing AUTH_STATE at ${AUTH}`);
    continue;
  }
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    colorScheme: theme,
    ...(pageSpec.auth ? { storageState: AUTH } : {}),
  });
  await context.addInitScript((t) => {
    try {
      localStorage.setItem("theme", t);
    } catch {
      /* ignore */
    }
  }, theme);
  const page = await context.newPage();
  await page.goto(`${BASE}${pageSpec.path}`, {
    waitUntil: "networkidle",
    timeout: 90_000,
  });
  await page.evaluate((t) => {
    document.documentElement.classList.toggle("dark", t === "dark");
    localStorage.setItem("theme", t);
  }, theme);
  await page.waitForTimeout(1000);
  await dismissNoise(page);
  await page.waitForTimeout(400);
  await page.screenshot({
    path: join(OUT, `${pageSpec.name}.png`),
    fullPage: false,
  });
  console.log("wrote", `${pageSpec.name}.png`);
  await context.close();
}

await browser.close();
console.log(`Screenshots written to ${OUT}`);

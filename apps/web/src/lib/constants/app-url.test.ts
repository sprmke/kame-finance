import { afterEach, describe, expect, test } from "bun:test";

import { LOCAL_DEV_APP_URL } from "./dev-url";
import { resolvePublicAppUrl } from "./app-url";

const KEYS = [
  "VERCEL_ENV",
  "VERCEL_PROJECT_PRODUCTION_URL",
  "NEXT_PUBLIC_APP_URL",
  "VERCEL_URL",
] as const;

const original = Object.fromEntries(
  KEYS.map((key) => [key, process.env[key]]),
) as Record<(typeof KEYS)[number], string | undefined>;

afterEach(() => {
  for (const key of KEYS) {
    const value = original[key];
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
});

describe("resolvePublicAppUrl", () => {
  test("prefers Vercel production host over a stale NEXT_PUBLIC_APP_URL", () => {
    process.env.VERCEL_ENV = "production";
    process.env.VERCEL_PROJECT_PRODUCTION_URL = "kamefinance.vercel.app";
    process.env.NEXT_PUBLIC_APP_URL = "https://kame-ops-web.vercel.app";
    expect(resolvePublicAppUrl()).toBe("https://kamefinance.vercel.app");
  });

  test("uses NEXT_PUBLIC_APP_URL outside Vercel production", () => {
    delete process.env.VERCEL_ENV;
    delete process.env.VERCEL_PROJECT_PRODUCTION_URL;
    process.env.NEXT_PUBLIC_APP_URL = "https://example.com";
    expect(resolvePublicAppUrl()).toBe("https://example.com");
  });

  test("falls back to local dev URL", () => {
    for (const key of KEYS) delete process.env[key];
    expect(resolvePublicAppUrl()).toBe(LOCAL_DEV_APP_URL);
  });
});

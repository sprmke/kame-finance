import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, test } from "bun:test";

import { BRAND, BRAND_PATHS, brandTileSvg } from "./brandAssets";

const WEB_ROOT = join(import.meta.dir, "../../..");
const PUBLIC = join(WEB_ROOT, "public");

describe("brand assets (concept 05)", () => {
  test("exports approved identity colors and shell geometry", () => {
    expect(BRAND.name).toBe("Kame Finance");
    expect(BRAND.purple).toBe("#533afd");
    expect(BRAND.dark).toBe("#101013");
    expect(BRAND_PATHS).toHaveLength(3);
    expect(brandTileSvg()).toContain(BRAND.purple);
    expect(brandTileSvg()).toContain("brandAccent");
  });

  test("ships favicon, touch, install, and social exports", () => {
    const required = [
      "favicon.svg",
      "favicon.ico",
      "favicon-32.png",
      "apple-touch-icon.png",
      "icon-192.png",
      "icon-512.png",
      "manifest.webmanifest",
      "og-image.png",
      "brand/kameFinanceIcon.svg",
      "brand/kameFinanceMark.svg",
    ];
    for (const file of required) {
      expect(existsSync(join(PUBLIC, file))).toBe(true);
    }
  });

  test("BrandMark and root metadata consume the shared icon", () => {
    const mark = readFileSync(
      join(WEB_ROOT, "src/components/brand/BrandMark.tsx"),
      "utf8",
    );
    const layout = readFileSync(join(WEB_ROOT, "src/app/layout.tsx"), "utf8");
    expect(mark).toContain("/brand/kameFinanceIcon.svg");
    expect(layout).toContain("/favicon.svg");
    expect(layout).toContain("/manifest.webmanifest");
    expect(layout).toContain("/og-image.png");
    expect(layout).toContain("resolvePublicAppUrl");
    expect(layout).toContain("summary_large_image");
  });
});

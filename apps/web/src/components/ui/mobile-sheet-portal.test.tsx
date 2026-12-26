/**
 * @jsxImportSource react
 *
 * Select portals always mount their child. Closed Select Content moves into a
 * DocumentFragment, so a Portal *sibling* dimmer would stay on screen (Settings
 * mobile). Overlay must live inside Content.
 */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const UI = import.meta.dir;

function read(name: string) {
  return readFileSync(join(UI, name), "utf8");
}

describe("mobile floating sheet portal overlays", () => {
  test("select and dropdown keep the dimmer inside Content, not a Portal frame", () => {
    const select = read("select.tsx");
    const menu = read("dropdown-menu.tsx");
    const surface = read("mobile-sheet-surface.ts");

    expect(surface).toContain("pointer-events-none");
    expect(surface).not.toContain("mobileFloatingSheetFrameClassName");

    for (const source of [select, menu]) {
      expect(source).toContain("mobileFloatingSheetOverlayClassName");
      expect(source).not.toContain("mobileFloatingSheetFrameClassName");
      // Overlay must appear after Content opens, not as Portal's first child.
      expect(source).not.toMatch(
        /Portal>\s*\n\s*<div className=\{mobileFloatingSheet/,
      );
      expect(source).toMatch(
        /Content[\s\S]*?mobileFloatingSheetOverlayClassName/,
      );
    }
  });

  test("mobile sheets escape the Radix popper transform containing block", () => {
    const select = read("select.tsx");
    const menu = read("dropdown-menu.tsx");
    const css = readFileSync(join(UI, "../../app/globals.css"), "utf8");

    expect(select).toContain("data-mobile-floating-sheet");
    expect(menu).toContain("data-mobile-floating-sheet");
    expect(css).toContain("[data-radix-popper-content-wrapper]:has([data-mobile-floating-sheet])");
    expect(css).toMatch(
      /\[data-radix-popper-content-wrapper\]:has\(\[data-mobile-floating-sheet\]\)\s*\{[^}]*transform:\s*none\s*!important;[^}]*will-change:\s*auto\s*!important;/s,
    );
    expect(css).toMatch(/@media \(max-width: 767px\)/);
  });
});

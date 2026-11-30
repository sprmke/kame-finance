/**
 * @jsxImportSource react
 *
 * Regression: Radix Select/Menu portals use Presence + Portal asChild, which
 * call React.Children.only. A bare overlay sibling under Portal crashes
 * Settings (and any open Select/Dropdown) with:
 * "React.Children.only expected to receive a single React element child."
 */
import { describe, expect, test } from "bun:test";
import { createElement, type ReactNode } from "react";
import { Children } from "react";

import { mobileFloatingSheetFrameClassName } from "./mobile-sheet-surface";

function assertSinglePortalChild(node: ReactNode) {
  expect(() => Children.only(node)).not.toThrow();
}

describe("mobile floating sheet portal frame", () => {
  test("frame class is a single-element portal child contract", () => {
    expect(mobileFloatingSheetFrameClassName).toContain("md:contents");
    expect(mobileFloatingSheetFrameClassName).toContain("max-md:fixed");
  });

  test("wrapping overlay + content satisfies Children.only", () => {
    const framed = createElement(
      "div",
      { className: mobileFloatingSheetFrameClassName },
      createElement("div", { "aria-hidden": true }),
      createElement("div", { role: "listbox" }, "item"),
    );
    assertSinglePortalChild(framed);
  });

  test("overlay + content as portal siblings still fail Children.only", () => {
    const broken = [
      createElement("div", { key: "overlay", "aria-hidden": true }),
      createElement("div", { key: "content", role: "listbox" }, "item"),
    ];
    expect(() => Children.only(broken)).toThrow(/Children\.only/);
  });
});

import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, test } from "bun:test";

const UI = join(import.meta.dir);

function read(name: string): string {
  return readFileSync(join(UI, name), "utf8");
}

describe("Stripe UI primitives", () => {
  test("badge variants use tone tokens instead of hard-coded emerald/amber", () => {
    const badge = read("badge.tsx");
    expect(badge).toContain("bg-tone-brand-bg");
    expect(badge).toContain("bg-tone-success-bg");
    expect(badge).toContain("bg-tone-danger-bg");
    expect(badge).toContain("bg-tone-warning-bg");
    expect(badge).toContain("bg-tone-orange-bg");
    expect(badge).not.toContain("bg-emerald-");
    expect(badge).not.toContain("bg-amber-");
  });

  test("button focus ring and radii follow the Stripe geometry", () => {
    const button = read("button.tsx");
    expect(button).toContain("rounded-sm");
    expect(button).toContain("--focus-ring");
    expect(button).toContain("duration-240");
    expect(button).toContain("ease-stripe-button");
    expect(button).toContain("loading");

  });

  test("dialog footer uses an opaque band that reaches the card edge", () => {
    const dialog = read("dialog.tsx");
    expect(dialog).toContain("bg-card");
    expect(dialog).not.toContain("bg-muted/70");
    expect(dialog).toContain("!-mb-6");
    expect(dialog).toContain("border-t");
  });

  test("overlays become bottom sheets on mobile", () => {
    const surface = read("mobile-sheet-surface.ts");
    const dialog = read("dialog.tsx");
    const alert = read("alert-dialog.tsx");
    const menu = read("dropdown-menu.tsx");
    const select = read("select.tsx");
    const sheet = read("sheet.tsx");

    expect(surface).toContain("mobileDialogSheetClassName");
    expect(surface).toContain("mobileFloatingSheetClassName");
    expect(surface).toContain("pointer-events-none");
    expect(surface).toContain("slide-in-from-bottom");

    expect(dialog).toContain("mobileDialogSheetClassName");
    expect(dialog).toContain("mobileSheetHandleClassName");
    expect(alert).toContain("mobileAlertDialogSheetClassName");
    expect(menu).toContain("mobileFloatingSheetOverlayClassName");
    expect(select).toContain("mobileFloatingSheetClassName");
    expect(select).toContain("mobileFloatingSheetOverlayClassName");
    expect(sheet).toContain('side === "bottom"');
  });

  test("select/dropdown dimmers stay inside Content to avoid stuck overlays", () => {
    const menu = read("dropdown-menu.tsx");
    const select = read("select.tsx");

    // Select Portal always mounts; closed Content goes to a DocumentFragment.
    // A Portal-level dimmer sibling would remain visible on Settings mobile.
    for (const source of [menu, select]) {
      expect(source).not.toContain("mobileFloatingSheetFrameClassName");
      expect(source).toMatch(
        /Content[\s\S]*?mobileFloatingSheetOverlayClassName/,
      );
      expect(source).not.toMatch(
        /Portal>\s*\n\s*<div className=\{mobileFloatingSheet/,
      );
    }
  });
});

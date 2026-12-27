import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, test } from "bun:test";

import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectTrigger } from "@/components/ui/select";
import { Tabs, TabsList } from "@/components/ui/tabs";
import { CardColorPicker } from "@/features/dashboard/credit-cards/components/CardColorPicker";
import { segmentedToggleButtonClass } from "@/components/shared/segmented-toggle-styles";
import { touchHitArea } from "@/lib/utils/touch-target";

function classesOf(markup: string): string[] {
  const match = /class="([^"]*)"/.exec(markup);
  return match?.[1]?.split(/\s+/) ?? [];
}

describe("44px touch size below lg, 36px from lg up", () => {
  test("the default button is h-9 with max-lg:!h-11", () => {
    const classes = buttonVariants().split(/\s+/);
    expect(classes).toContain("h-9");
    expect(classes).toContain("max-lg:!h-11");
  });

  test("the default icon button is size-9 with max-lg:!size-11", () => {
    const classes = buttonVariants({ size: "icon" }).split(/\s+/);
    expect(classes).toContain("size-9");
    expect(classes).toContain("max-lg:!size-11");
  });

  test("a caller's own size replaces the desktop default and keeps the phone size", () => {
    const classes = classesOf(
      renderToStaticMarkup(
        createElement(Button, { size: "icon", className: "size-8" }),
      ),
    );
    expect(classes).toContain("size-8");
    expect(classes).not.toContain("size-9");
    expect(classes).toContain("max-lg:!size-11");
  });

  test("the default input is h-9 with max-lg:!h-11", () => {
    const classes = classesOf(renderToStaticMarkup(createElement(Input)));
    expect(classes).toContain("h-9");
    expect(classes).toContain("max-lg:!h-11");
  });

  test("a caller's own input height replaces the desktop default", () => {
    const classes = classesOf(
      renderToStaticMarkup(createElement(Input, { className: "h-8" })),
    );
    expect(classes).toContain("h-8");
    expect(classes).not.toContain("h-9");
    expect(classes).toContain("max-lg:!h-11");
  });

  test("the select trigger is h-9 with max-lg:!h-11, and a caller's height wins on desktop", () => {
    const plain = classesOf(
      renderToStaticMarkup(
        createElement(Select, null, createElement(SelectTrigger)),
      ),
    );
    expect(plain).toContain("h-9");
    expect(plain).toContain("max-lg:!h-11");

    const custom = classesOf(
      renderToStaticMarkup(
        createElement(
          Select,
          null,
          createElement(SelectTrigger, { className: "h-7" }),
        ),
      ),
    );
    expect(custom).toContain("h-7");
    expect(custom).not.toContain("h-9");
    expect(custom).toContain("max-lg:!h-11");
  });

  test("every button size is 44px below lg and keeps its desktop size", () => {
    const desktop = {
      default: "h-9",
      sm: "h-8",
      lg: "h-10",
      xl: "h-12",
      icon: "size-9",
      "icon-sm": "size-8",
      "icon-lg": "size-10",
    } as const;
    for (const [size, own] of Object.entries(desktop)) {
      const classes = buttonVariants({
        size: size as keyof typeof desktop,
      }).split(/\s+/);
      expect(classes).toContain(own);
      if (size === "xl") continue;
      expect(classes).toContain(
        size.startsWith("icon") ? "max-lg:!size-11" : "max-lg:!h-11",
      );
    }
  });

  test("every input size is 44px below lg and keeps its desktop size", () => {
    const desktop = { default: "h-9", sm: "h-8", lg: "h-10" } as const;
    for (const [inputSize, own] of Object.entries(desktop)) {
      const classes = classesOf(
        renderToStaticMarkup(
          createElement(Input, {
            inputSize: inputSize as keyof typeof desktop,
          }),
        ),
      );
      expect(classes).toContain(own);
      expect(classes).toContain("max-lg:!h-11");
    }
  });

  test("the phone size is important, so a caller's sm: or md: size cannot shrink it below lg", () => {
    const button = classesOf(
      renderToStaticMarkup(
        createElement(Button, { size: "icon", className: "size-8 sm:size-7" }),
      ),
    );
    expect(button).toContain("sm:size-7");
    expect(button).toContain("max-lg:!size-11");

    const input = classesOf(
      renderToStaticMarkup(
        createElement(Input, { className: "h-10 sm:h-7 md:h-6" }),
      ),
    );
    expect(input).toContain("sm:h-7");
    expect(input).toContain("md:h-6");
    expect(input).toContain("max-lg:!h-11");

    const select = classesOf(
      renderToStaticMarkup(
        createElement(
          Select,
          null,
          createElement(SelectTrigger, { className: "h-10 sm:h-7" }),
        ),
      ),
    );
    expect(select).toContain("sm:h-7");
    expect(select).toContain("max-lg:!h-11");
  });

  test("the segmented toggle, the account menu and the small hit areas reach 44px below lg", () => {
    for (const active of [true, false]) {
      const classes = segmentedToggleButtonClass(active).split(/\s+/);
      expect(classes).toContain("h-8");
      expect(classes).toContain("max-lg:min-h-11");
      expect(classes).toContain("max-lg:min-w-11");
    }

    const hit = touchHitArea.split(/\s+/);
    expect(hit).toContain("before:size-11");
    expect(hit).toContain("lg:before:hidden");

    const read = (path: string) =>
      readFileSync(join(import.meta.dir, "..", "..", path), "utf8");
    expect(read("components/ui/switch.tsx")).toContain("touchHitArea");
    expect(read("components/ui/radio-group.tsx")).not.toContain("touchHitArea");
    const runSoa = read("features/dashboard/soa/components/RunSoaDialog.tsx");
    expect(runSoa.match(/text-sm max-lg:min-h-11/g)?.length).toBe(2);
    expect(runSoa.match(/h-10 max-lg:h-11/g)?.length).toBe(2);
    expect(runSoa).not.toContain("touchHitArea");
    expect(
      read("features/dashboard/credit-cards/components/CreditCardsPage.tsx"),
    ).not.toContain("touchHitArea");
    expect(read("features/dashboard/components/AccountMenu.tsx")).toContain(
      "max-lg:min-h-11",
    );
    expect(read("components/ui/sheet.tsx")).toContain("size-11");
    expect(read("components/ui/dropdown-menu.tsx")).toContain("lg:min-h-0");
  });

  test("no control keeps a min-h-11 phone size and then drops it at sm: or md:", () => {
    const root = join(import.meta.dir, "..", "..");
    const offenders: string[] = [];
    const walk = (dir: string) => {
      for (const name of readdirSync(dir)) {
        const path = join(dir, name);
        if (statSync(path).isDirectory()) walk(path);
        else if (path.endsWith(".tsx") && !path.endsWith(".test.tsx")) {
          const text = readFileSync(path, "utf8");
          if (/min-h-11[^"`']*\b(sm|md):min-h-/.test(text))
            offenders.push(path);
        }
      }
    };
    walk(root);
    expect(offenders).toEqual([]);
  });

  test("the dialog close is a 44px box below lg and 28px from lg up", () => {
    const dialog = readFileSync(join(import.meta.dir, "dialog.tsx"), "utf8");
    const close = /<DialogPrimitive\.Close\s+className="([^"]*)"/.exec(dialog);
    const classes = (close?.[1] ?? "").split(/\s+/);
    expect(classes).toContain("size-11");
    expect(classes).toContain("lg:size-7");
    expect(classes).toContain("lg:after:-inset-2");
    expect(classes).not.toContain("after:-inset-2");
  });

  test("the tab row and the card color swatch are 44px below lg", () => {
    const tabs = classesOf(
      renderToStaticMarkup(
        createElement(Tabs, null, createElement(TabsList)),
      ).replace(/^<div[^>]*>/, ""),
    );
    expect(tabs).toContain("h-11");
    expect(tabs).toContain("lg:h-10");

    const picker = renderToStaticMarkup(
      createElement(CardColorPicker, {
        value: "#000000",
        onChange: () => {},
      }),
    );
    expect(picker).toContain("size-11");
    expect(picker).toContain("lg:size-9");
  });

  test("toast buttons and the categorize tip are 44px below lg", () => {
    const read = (path: string) =>
      readFileSync(join(import.meta.dir, "..", "..", path), "utf8");
    expect(
      read("components/ui/sonner.tsx").match(/max-lg:!h-11/g)?.length,
    ).toBe(2);
    expect(read("app/globals.css")).toMatch(
      /@media \(max-width: 1023px\) \{\s*\[data-sonner-toast\] \.kame-toast-close,\s*\[data-sonner-toast\] \[data-close-button\] \{[^}]*width: 2\.75rem !important;\s*height: 2\.75rem !important;/,
    );
    expect(
      read("features/dashboard/soa/components/SoaPeriodAnalyticsTabs.tsx"),
    ).toContain("px-3 py-2.5 text-left max-lg:min-h-11");
  });
});

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, test } from "bun:test";

import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectTrigger } from "@/components/ui/select";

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

  test("the dialog close is a 44px box below lg and 28px from lg up", () => {
    const dialog = readFileSync(join(import.meta.dir, "dialog.tsx"), "utf8");
    const close = /<DialogPrimitive\.Close\s+className="([^"]*)"/.exec(dialog);
    const classes = (close?.[1] ?? "").split(/\s+/);
    expect(classes).toContain("size-11");
    expect(classes).toContain("lg:size-7");
  });
});

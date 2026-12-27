import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, test } from "bun:test";

import { buttonVariants } from "@/components/ui/button";
import { inputVariants } from "@/components/ui/input";

function read(name: string): string {
  return readFileSync(join(import.meta.dir, name), "utf8");
}

describe("44px touch size on phones, 36px from lg up", () => {
  test("the default button is h-11 lg:h-9", () => {
    const classes = buttonVariants();
    expect(classes).toContain("h-11");
    expect(classes).toContain("lg:h-9");
  });

  test("the default icon button is size-11 lg:size-9", () => {
    const classes = buttonVariants({ size: "icon" });
    expect(classes).toContain("size-11");
    expect(classes).toContain("lg:size-9");
  });

  test("the default input is h-11 lg:h-9", () => {
    const classes = inputVariants();
    expect(classes).toContain("h-11");
    expect(classes).toContain("lg:h-9");
  });

  test("the select trigger is h-11 lg:h-9", () => {
    const select = read("select.tsx");
    expect(select).toContain("h-11");
    expect(select).toContain("lg:h-9");
  });

  test("the dialog close hit area is 44px on phones", () => {
    const dialog = read("dialog.tsx");
    expect(dialog).toContain("size-11");
    expect(dialog).toContain("lg:size-7");
  });
});

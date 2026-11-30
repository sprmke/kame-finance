import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, test } from "bun:test";

const SHARED = import.meta.dir;

describe("settings and choice UI modules", () => {
  test("SettingsCard exposes sectioned layout helpers", () => {
    const source = readFileSync(join(SHARED, "SettingsCard.tsx"), "utf8");
    expect(source).toContain("export function SettingsSection");
    expect(source).toContain("export function SettingsCard");
    expect(source).toContain("lg:grid-cols-[11rem_minmax(0,1fr)]");
    expect(source).toContain("bg-muted/50");
    expect(source).toContain("rounded-sm bg-accent");
  });

  test("ChoiceButton keeps emphasis and default option rows", () => {
    const source = readFileSync(join(SHARED, "ChoiceButton.tsx"), "utf8");
    expect(source).toContain("export function ChoiceButton");
    expect(source).toContain("emphasis");
    expect(source).toContain("bg-primary text-primary-foreground");
    expect(source).toContain("ChevronRight");
    expect(source).toContain("--focus-ring");
  });
});

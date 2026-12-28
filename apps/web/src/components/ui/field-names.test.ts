import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, test } from "bun:test";

import { AuthPageShell } from "@/components/layout/AuthPageShell";

// The dialog renders in a portal, so there is no server markup to read.
const runSoa = readFileSync(
  join(
    import.meta.dir,
    "../../features/dashboard/soa/components/RunSoaDialog.tsx",
  ),
  "utf8",
);

function elements(source: string, tag: string): string[] {
  return (
    source.match(new RegExp(`<${tag}\\b(?:=>|[^>])*?/?>`, "g")) ?? []
  );
}

function attribute(element: string, name: string): string | undefined {
  return new RegExp(`\\b${name}="([^"]+)"`).exec(element)?.[1];
}

describe("Run SOA dialog field names", () => {
  test("every input and month select has an id, and ids are unique", () => {
    const fields = [
      ...elements(runSoa, "Input"),
      ...elements(runSoa, "StatementMonthSelect"),
    ];
    const ids = fields.map((field) => attribute(field, "id"));

    expect(fields).toHaveLength(9);
    expect(ids).not.toContain(undefined);
    expect(new Set(ids).size).toBe(ids.length);
  });

  test("every input has a label pointing at it", () => {
    const labelled = elements(runSoa, "Label").map((label) =>
      attribute(label, "htmlFor"),
    );
    for (const input of elements(runSoa, "Input")) {
      expect(labelled).toContain(attribute(input, "id") ?? input);
    }
  });

  test("every switch is named by a label or an aria-label", () => {
    const labelled = elements(runSoa, "label").map((label) =>
      attribute(label, "htmlFor"),
    );
    const unnamed = elements(runSoa, "Switch").filter(
      (control) =>
        !attribute(control, "aria-label") &&
        !labelled.includes(attribute(control, "id") ?? control),
    );

    expect(unnamed).toEqual([]);
    for (const name of ["Telegram", "Slack", "Google Calendar"]) {
      expect(runSoa).toContain(`aria-label="${name}"`);
    }
  });
});

describe("sign-in header logo", () => {
  test("the link hidden on desktop is hidden itself, so it is not a tab stop", async () => {
    const markup = renderToStaticMarkup(
      createElement(AuthPageShell, { title: "Sign in", children: null }),
    );
    let hiddenHomeLinks = 0;
    await new HTMLRewriter()
      .on('header [class~="lg:invisible"] a[href="/"]', {
        element: () => {
          hiddenHomeLinks += 1;
        },
      })
      .transform(new Response(markup))
      .text();

    expect(hiddenHomeLinks).toBe(1);
  });
});

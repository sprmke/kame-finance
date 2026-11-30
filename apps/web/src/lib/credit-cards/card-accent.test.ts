import { describe, expect, test } from "bun:test";

import { DEFAULT_CARD_COLORS } from "@/lib/db/schema/credit-cards";

import {
  cardColorSwatchStyle,
  displayCardColor,
  issuerAccent,
  resolveCardAccent,
} from "./card-accent";

describe("card accent", () => {
  test("issuerAccent maps PH issuers onto Stripe chart tokens", () => {
    expect(issuerAccent("metrobank").dot).toContain("--chart-1");
    expect(issuerAccent("rcbc").dot).toContain("--chart-4");
    expect(issuerAccent("bpi").dot).toBe("bg-primary");
    expect(issuerAccent("unionbank").dot).toContain("--chart-2");
  });

  test("issuerAccent falls back to BPI styling for unknown banks", () => {
    expect(issuerAccent("unknown-bank")).toEqual(issuerAccent("bpi"));
  });

  test("displayCardColor prefers a valid custom hex", () => {
    expect(displayCardColor("bpi", "#112233")).toBe("#112233");
  });

  test("displayCardColor uses the issuer default when color is missing", () => {
    expect(displayCardColor("metrobank", null)).toBe(
      DEFAULT_CARD_COLORS.metrobank,
    );
    expect(displayCardColor("not-a-bank", undefined)).toBe(
      DEFAULT_CARD_COLORS.bpi,
    );
  });

  test("resolveCardAccent builds stripe and swatch styles from the brand color", () => {
    const accent = resolveCardAccent("bpi", "#533AFD");
    expect(accent.color).toBe("#533AFD");
    expect(accent.stripeStyle).toEqual({
      boxShadow: "inset 4px 0 0 0 #533AFD",
    });
    expect(accent.swatchStyle.backgroundColor).toBe("#533AFD");
    expect(String(accent.swatchStyle.boxShadow)).toContain("#533AFD");
  });

  test("cardColorSwatchStyle keeps a ring that works on light and dark canvases", () => {
    const style = cardColorSwatchStyle("#061B31");
    expect(style.backgroundColor).toBe("#061B31");
    expect(String(style.boxShadow)).toContain("inset 0 0 0 1px rgba(255,255,255,0.12)");
  });
});

/** Approved concept 05. Shared by the UI and deterministic asset exports. */
export const BRAND = {
  name: "Kame Finance",
  description:
    "Business automation platform for credit cards, reminders, and workflows.",
  purple: "#533afd",
  pink: "#f44bcc",
  orange: "#ff6118",
  dark: "#101013",
  white: "#ffffff",
} as const;

// Two rounded shell panels and one warm accent. Never redraw individual sizes.
export const BRAND_PATHS = [
  "M49 172C35 172 28 164 34 150L66 79C73 63 85 57 101 57H163C177 57 182 65 176 77L168 94C165 101 159 104 149 104C124 104 106 116 95 140L83 164Q79 172 69 172Z",
  "M89 202Q78 202 84 191L113 137C121 122 132 115 149 115H213Q223 115 217 124L166 191Q159 202 147 202Z",
  "M175 202Q169 202 173 196L191 172Q196 165 204 165H214Q224 165 222 175L217 191Q214 202 203 202Z",
] as const;

export function brandSymbol(fill: string = BRAND.white, accent = "url(#brandAccent)") {
  return `<path d="${BRAND_PATHS[0]}" fill="${fill}"/><path d="${BRAND_PATHS[1]}" fill="${fill}"/><path d="${BRAND_PATHS[2]}" fill="${accent}"/>`;
}

export const BRAND_ACCENT = `<linearGradient id="brandAccent" x1="174" y1="202" x2="219" y2="165" gradientUnits="userSpaceOnUse"><stop stop-color="${BRAND.orange}"/><stop offset="1" stop-color="${BRAND.pink}"/></linearGradient>`;

export function brandTileSvg(fullBleed = false, maskable = false) {
  const artwork = maskable
    ? `<g transform="translate(38.4 38.4) scale(.7)">${brandSymbol()}</g>`
    : brandSymbol();
  return `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256" role="img" aria-label="${BRAND.name}"><defs>${BRAND_ACCENT}</defs><rect width="256" height="256" rx="${fullBleed ? 0 : 50}" fill="${BRAND.purple}"/>${artwork}</svg>`;
}

/** Run from apps/web: bun run brand:assets. Uses the existing canvas dependency. */
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import {
  BRAND,
  BRAND_ACCENT,
  brandSymbol,
  brandTileSvg,
} from "../src/lib/brand/brandAssets";

const output = join(import.meta.dir, "../public");
const svg = (body: string, width = 256, height = width) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${BRAND.name}">${body}</svg>`;
const tile = brandTileSvg();
const inner = tile.replace(/<\/?svg[^>]*>/g, "");
const inset = (x: number, y: number, scale: number) =>
  `<g transform="translate(${x} ${y}) scale(${scale})">${inner}</g>`;
const mark = (fill?: string) =>
  svg(
    `<defs>${BRAND_ACCENT}</defs>${brandSymbol(fill, fill ?? "url(#brandAccent)")}`,
  );
const word = (dark: boolean, x: number, y: number, size: number) =>
  `<text x="${x}" y="${y}" font-family="Arial,Helvetica,sans-serif" font-size="${size}" font-weight="500" letter-spacing="-2" fill="${dark ? BRAND.white : BRAND.dark}">kame<tspan fill="${dark ? "#a1a1aa" : "#64748d"}" font-weight="400">finance</tspan></text>`;
const lockup = (dark = false) =>
  svg(
    `${dark ? `<rect width="1100" height="256" fill="${BRAND.dark}"/>` : ""}${inset(16, 16, 0.875)}${word(dark, 280, 163, 108)}`,
    1100,
    256,
  );
const social = (dark = false, width = 1200, height = 630) =>
  svg(
    `<rect width="${width}" height="${height}" fill="${dark ? BRAND.dark : BRAND.white}"/>${inset(80, height === width ? 220 : 140, 0.8)}${word(dark, 326, height === width ? 350 : 270, 92)}<text x="84" y="${height === width ? 540 : 428}" font-family="Arial,Helvetica,sans-serif" font-size="28" fill="${dark ? "#a1a1aa" : "#64748d"}">Credit cards, reminders, and workflows.</text>`,
    width,
    height,
  );
async function save(name: string, data: string | Buffer) {
  const path = join(output, name);
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, data);
}
async function raster(source: string, width: number, height = width) {
  const canvas = createCanvas(width, height);
  const picture = await loadImage(Buffer.from(source));
  canvas.getContext("2d").drawImage(picture, 0, 0, width, height);
  return canvas.toBuffer("image/png");
}
async function png(
  name: string,
  source: string,
  width: number,
  height = width,
) {
  await save(name, await raster(source, width, height));
}
for (const [name, source] of [
  ["brand/kameFinanceIcon.svg", tile],
  ["favicon.svg", tile],
  ["brand/kameFinanceMark.svg", mark()],
  ["brand/kameFinanceMarkWhite.svg", mark(BRAND.white)],
  ["brand/kameFinanceMarkDark.svg", mark(BRAND.dark)],
  ["brand/kameFinanceLockupLight.svg", lockup()],
  ["brand/kameFinanceLockupDark.svg", lockup(true)],
] as const)
  await save(name, source + "\n");
for (const size of [16, 32, 48]) await png(`favicon-${size}.png`, tile, size);
for (const size of [96, 192, 512]) await png(`icon-${size}.png`, tile, size);
for (const size of [192, 512])
  await png(`icon-maskable-${size}.png`, brandTileSvg(true, true), size);
for (const size of [120, 152, 167, 180])
  await png(`brand/appleTouchIcon-${size}.png`, brandTileSvg(true), size);
await png("apple-touch-icon.png", brandTileSvg(true), 180);
for (const size of [512, 1024, 2048])
  await png(`brand/kameFinanceIcon-${size}.png`, tile, size);
await png("brand/kameFinanceAppStore-1024.png", brandTileSvg(true), 1024);
for (const [name, fill] of [
  ["Color", undefined],
  ["White", BRAND.white],
  ["Dark", BRAND.dark],
] as const)
  await png(`brand/kameFinanceMark${name}-1024.png`, mark(fill), 1024);
await png("brand/kameFinanceLockupLight.png", lockup(), 2200, 512);
await png("brand/kameFinanceLockupDark.png", lockup(true), 2200, 512);
await png("og-image.png", social(), 1200, 630);
await png("brand/ogImageDark.png", social(true), 1200, 630);
await png("brand/twitterCard.png", social(false, 1200, 600), 1200, 600);
await png("brand/socialSquare.png", social(false, 1200, 1200), 1200);
// ICO directory with PNG frames; 256 is represented as 0 in the size bytes.
const sizes = [16, 32, 48, 256];
const frames = await Promise.all(sizes.map((size) => raster(tile, size)));
const header = Buffer.alloc(6 + frames.length * 16);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(frames.length, 4);
let offset = header.length;
frames.forEach((frame, i) => {
  const index = 6 + i * 16;
  header[index] = header[index + 1] = sizes[i] === 256 ? 0 : sizes[i]!;
  header.writeUInt16LE(1, index + 4);
  header.writeUInt16LE(32, index + 6);
  header.writeUInt32LE(frame.length, index + 8);
  header.writeUInt32LE(offset, index + 12);
  offset += frame.length;
});
await save("favicon.ico", Buffer.concat([header, ...frames]));
const preview = svg(
  `<rect width="1440" height="900" fill="${BRAND.dark}"/>${inset(64, 70, 1.3)}${word(true, 460, 260, 110)}<text x="64" y="500" fill="white" font-family="Arial,sans-serif" font-size="24">16 / 32 / 48 / 96 px</text>${[16, 32, 48, 96].map((size, i) => inset(64 + i * 150, 550, size / 256)).join("")}<g transform="translate(820 480) scale(.42)">${social().replace(/<\/?svg[^>]*>/g, "")}</g>`,
  1440,
  900,
);
await save("brand/brandPreview.svg", preview);
await png("brand/brandPreview.png", preview, 1440, 900);
console.log("Generated Kame Finance assets from approved concept 05.");
await save(
  "manifest.webmanifest",
  JSON.stringify(
    {
      id: "/",
      name: BRAND.name,
      short_name: "Kame Finance",
      description: BRAND.description,
      start_url: "/",
      scope: "/",
      display: "standalone",
      background_color: BRAND.white,
      theme_color: BRAND.purple,
      icons: [
        ...[192, 512].map((size) => ({
          src: `/icon-${size}.png`,
          sizes: `${size}x${size}`,
          type: "image/png",
          purpose: "any",
        })),
        ...[192, 512].map((size) => ({
          src: `/icon-maskable-${size}.png`,
          sizes: `${size}x${size}`,
          type: "image/png",
          purpose: "maskable",
        })),
      ],
    },
    null,
    2,
  ) + "\n",
);
await save("safari-pinned-tab.svg", mark(BRAND.dark));
await png("notification-badge.png", mark(BRAND.white), 72);
for (const size of [144, 150, 310])
  await png(`mstile-${size}x${size}.png`, brandTileSvg(true, true), size);
await save(
  "browserconfig.xml",
  `<?xml version="1.0" encoding="utf-8"?><browserconfig><msapplication><tile><square150x150logo src="/mstile-150x150.png"/><square310x310logo src="/mstile-310x310.png"/><TileColor>${BRAND.purple}</TileColor></tile></msapplication></browserconfig>\n`,
);

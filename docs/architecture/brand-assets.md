# Kame Finance brand assets

Approved direction: concept 05, two white rounded shell panels and a small orange-to-pink accent on the existing purple tile. Colors come from `DESIGN.md`: purple `#533afd`, orange `#ff6118`, magenta `#f44bcc`, dark canvas `#101013`.

## Source and regeneration

`apps/web/src/lib/brand/brandAssets.ts` owns the geometry and identity colors. Run `bun run brand:assets` from the repository root. The generator uses the existing `@napi-rs/canvas` dependency and writes only under `apps/web/public/`. Never independently redraw small sizes. Changes to the master require regeneration in the same commit.

`BrandMark` displays `/brand/kameFinanceIcon.svg`; `BrandLogo` retains the existing wordmark and size API. This updates the marketing header/footer, auth shell, desktop sidebar and mobile navigation together. `BrandRibbon` remains atmospheric artwork, not a second logo.

## Export inventory

| Use               | Assets under `apps/web/public/`                                                                                  |
| ----------------- | ---------------------------------------------------------------------------------------------------------------- |
| Primary           | `brand/kameFinanceIcon.svg`, 512/1024/2048 PNG                                                                   |
| Transparent marks | `brand/kameFinanceMark.svg`, white/dark SVG, color/white/dark 1024 PNG                                           |
| Wordmarks         | `brand/kameFinanceLockupLight.svg`, `brand/kameFinanceLockupDark.svg`, 2200×512 PNG                              |
| Browser           | `favicon.svg`, `favicon.ico` (16/32/48/256), 16/32/48 PNG, monochrome `safari-pinned-tab.svg`                    |
| Apple             | Opaque full-bleed `apple-touch-icon.png` (180), 120/152/167/180 in `brand/`, 1024 app-store master               |
| Install           | `icon-96.png`, `icon-192.png`, `icon-512.png`, full-bleed `icon-maskable-192.png` and `icon-maskable-512.png`    |
| Share             | `og-image.png` (1200×630), `brand/ogImageDark.png`, `brand/twitterCard.png` (1200×600), `brand/socialSquare.png` |
| Other             | Windows tiles and `browserconfig.xml`, white `notification-badge.png`, `brand/brandPreview.svg` and PNG          |

Maskable artwork is reduced into the central safe circle. Native platform icons are full bleed so platform masks do not produce double rounded corners. Store artwork is an export, not an app submission. The notification glyph is single-color white on transparency.

Root layout metadata declares browser/touch icons, Safari mask, Open Graph and Twitter images, application name, Apple settings and the manifest. Relative social URLs resolve using the existing `NEXT_PUBLIC_APP_URL` metadata base; set that to the real public origin in each environment. No fake domain or account handle is inserted. The static manifest declares any/maskable icons, app name, standalone display and purple theme. This adds install metadata, not offline behavior or push delivery.

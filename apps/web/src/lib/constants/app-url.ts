import { LOCAL_DEV_APP_URL } from "@/lib/constants/dev-url";

function withHttpsHost(hostOrUrl: string): string {
  const trimmed = hostOrUrl.trim().replace(/\/$/, "");
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

/**
 * Public site origin for absolute URLs (Open Graph, auth callbacks, etc.).
 *
 * On Vercel production, prefer `VERCEL_PROJECT_PRODUCTION_URL` so social
 * previews keep working even if `NEXT_PUBLIC_APP_URL` still points at a
 * retired deployment alias (e.g. kame-ops-web → 404 OG images).
 */
export function resolvePublicAppUrl(): string {
  const vercelEnv = process.env.VERCEL_ENV?.trim();
  const vercelProductionHost = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercelEnv === "production" && vercelProductionHost) {
    return withHttpsHost(vercelProductionHost);
  }

  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured) return withHttpsHost(configured);

  if (vercelProductionHost) return withHttpsHost(vercelProductionHost);

  const vercelUrl = process.env.VERCEL_URL?.trim();
  if (vercelUrl) return withHttpsHost(vercelUrl);

  return LOCAL_DEV_APP_URL;
}

import type { CSSProperties, ReactNode } from "react";

import { cn } from "@/lib/utils/cn";

import { resolveCardAccent } from "./card-accent";

function isLightColor(hex: string): boolean {
  const value = hex.replace("#", "");
  if (value.length !== 6) return false;
  const r = parseInt(value.slice(0, 2), 16);
  const g = parseInt(value.slice(2, 4), 16);
  const b = parseInt(value.slice(4, 6), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.68;
}

function faceStyle(color: string): CSSProperties {
  return {
    backgroundColor: color,
    backgroundImage:
      "linear-gradient(135deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0) 45%, rgba(0,0,0,0.28) 100%)",
  };
}

type CardChipProps = {
  issuerId: string;
  color?: string | null;
  className?: string;
};

/** Miniature card face used in tables and lists. */
export function CardChip({ issuerId, color, className }: CardChipProps) {
  const accent = resolveCardAccent(issuerId, color);
  return (
    <span
      className={cn(
        "relative inline-block h-6 w-9 shrink-0 overflow-hidden rounded-[3px] shadow-xs ring-1 ring-inset ring-black/10 dark:ring-white/10",
        className,
      )}
      style={faceStyle(accent.color)}
      aria-hidden
    >
      <span className="absolute left-1 top-1.5 h-1 w-1.5 rounded-[1px] bg-white/70" />
      <span className="absolute -right-2 top-0 h-full w-4 -skew-x-[24deg] bg-white/15" />
    </span>
  );
}

type CardFaceProps = {
  issuerId: string;
  color?: string | null;
  title: string;
  subtitle?: string;
  last4: string;
  corner?: ReactNode;
  className?: string;
};

/** Full card face with brand color, title and masked number. */
export function CardFace({
  issuerId,
  color,
  title,
  subtitle,
  last4,
  corner,
  className,
}: CardFaceProps) {
  const accent = resolveCardAccent(issuerId, color);
  const light = isLightColor(accent.color);

  return (
    <div
      className={cn(
        "relative flex aspect-[1.9] flex-col justify-between overflow-hidden rounded-lg p-4 shadow-sm ring-1 ring-inset ring-black/10 dark:ring-white/10",
        light ? "text-neutral-990" : "text-white",
        className,
      )}
      style={faceStyle(accent.color)}
    >
      <span
        className="pointer-events-none absolute -right-10 -top-6 h-[160%] w-24 -skew-x-[24deg] bg-white/10"
        aria-hidden
      />
      <span
        className="pointer-events-none absolute right-12 -top-6 h-[160%] w-6 -skew-x-[24deg] bg-white/10"
        aria-hidden
      />
      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-[15px] font-medium leading-tight">
            {title}
          </p>
          {subtitle ? (
            <p className="mt-0.5 truncate text-xs opacity-75">{subtitle}</p>
          ) : null}
        </div>
        {corner}
      </div>
      <div className="relative flex items-end justify-between">
        <span
          className="h-5 w-7 rounded-[3px] bg-gradient-to-br from-white/80 to-white/40"
          aria-hidden
        />
        <span className="num text-sm tracking-[0.12em]">•••• {last4}</span>
      </div>
    </div>
  );
}

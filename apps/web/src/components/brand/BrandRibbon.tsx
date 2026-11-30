import { cn } from "@/lib/utils/cn";

type BrandRibbonFade = "edge" | "bloom" | "none";

const FADE_CLASS: Record<BrandRibbonFade, string> = {
  edge: "[mask-image:linear-gradient(to_right,transparent_0%,black_28%,black_100%)]",
  bloom:
    "[mask-image:radial-gradient(ellipse_85%_75%_at_35%_25%,black_15%,transparent_72%)]",
  none: "",
};

/** Stripe-style gradient ribbon: crisp diagonal bands over a soft colour wash. */
export function BrandRibbon({
  className,
  fade = "edge",
}: {
  className?: string;
  fade?: BrandRibbonFade;
}) {
  return (
    <div
      className={cn(
        "pointer-events-none absolute overflow-hidden",
        FADE_CLASS[fade],
        className,
      )}
      aria-hidden
    >
      <svg
        viewBox="0 0 1200 800"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full animate-ribbon"
      >
        <defs>
          <linearGradient id="ribbon-a" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#9a9afe" stopOpacity="0" />
            <stop offset="0.25" stopColor="#ffcf5e" />
            <stop offset="0.55" stopColor="#ff6118" />
            <stop offset="0.8" stopColor="#f44bcc" />
            <stop offset="1" stopColor="#f44bcc" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="ribbon-b" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#ff6118" stopOpacity="0" />
            <stop offset="0.3" stopColor="#ff6118" />
            <stop offset="0.6" stopColor="#f44bcc" />
            <stop offset="0.85" stopColor="#7f7dfc" />
            <stop offset="1" stopColor="#533afd" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="ribbon-c" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#f44bcc" stopOpacity="0" />
            <stop offset="0.3" stopColor="#d563fb" />
            <stop offset="0.6" stopColor="#7f7dfc" />
            <stop offset="0.9" stopColor="#533afd" />
            <stop offset="1" stopColor="#533afd" stopOpacity="0" />
          </linearGradient>
          <filter id="ribbon-soft" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="22" />
          </filter>
          <linearGradient id="ribbon-fade" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0.04" stopColor="#000" />
            <stop offset="0.28" stopColor="#fff" />
            <stop offset="0.82" stopColor="#fff" />
            <stop offset="1" stopColor="#000" />
          </linearGradient>
          <mask id="ribbon-mask" maskContentUnits="userSpaceOnUse">
            <rect x="-100" y="230" width="1500" height="110" fill="url(#ribbon-fade)" />
            <rect x="0" y="350" width="1500" height="110" fill="url(#ribbon-fade)" />
            <rect x="100" y="470" width="1500" height="110" fill="url(#ribbon-fade)" />
          </mask>
          <pattern
            id="ribbon-lines"
            width="9"
            height="9"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(-52)"
          >
            <rect width="1.2" height="9" fill="#ffffff" fillOpacity="0.32" />
          </pattern>
        </defs>
        <g transform="rotate(-24 600 400)">
          <g filter="url(#ribbon-soft)" opacity="0.55">
            <rect x="-100" y="210" width="1500" height="150" fill="url(#ribbon-a)" />
            <rect x="0" y="330" width="1500" height="150" fill="url(#ribbon-b)" />
            <rect x="100" y="450" width="1500" height="150" fill="url(#ribbon-c)" />
          </g>
          <rect x="-100" y="230" width="1500" height="110" fill="url(#ribbon-a)" />
          <rect x="0" y="350" width="1500" height="110" fill="url(#ribbon-b)" />
          <rect x="100" y="470" width="1500" height="110" fill="url(#ribbon-c)" />
          <rect
            x="-100"
            y="230"
            width="1700"
            height="350"
            fill="url(#ribbon-lines)"
            mask="url(#ribbon-mask)"
          />
        </g>
      </svg>
    </div>
  );
}

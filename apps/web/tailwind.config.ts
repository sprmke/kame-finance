import type { Config } from "tailwindcss";
import tailwindcssAnimate from "tailwindcss-animate";

const scale = (name: string, steps: readonly (number | string)[]) =>
  Object.fromEntries(
    steps.map((step) => [String(step), `hsl(var(--${name}-${step}) / <alpha-value>)`]),
  );

const tone = (name: string) => ({
  bg: `hsl(var(--tone-${name}-bg) / <alpha-value>)`,
  fg: `hsl(var(--tone-${name}-fg) / <alpha-value>)`,
});

const config: Config = {
  darkMode: ["class"],
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/features/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/lib/**/*.{js,ts,jsx,tsx}",
    "../../packages/ui/src/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    container: {
      center: true,
      padding: { DEFAULT: "1.25rem", sm: "1.5rem", lg: "2rem" },
      screens: { "2xl": "1264px" },
    },
    extend: {
      colors: {
        border: {
          DEFAULT: "hsl(var(--border))",
          strong: "hsl(var(--border-strong))",
        },
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary) / <alpha-value>)",
          hover: "hsl(var(--primary-hover))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive) / <alpha-value>)",
          foreground: "hsl(var(--destructive-foreground))",
        },
        success: {
          DEFAULT: "hsl(var(--success) / <alpha-value>)",
          foreground: "hsl(var(--success-foreground))",
        },
        warning: {
          DEFAULT: "hsl(var(--warning) / <alpha-value>)",
          foreground: "hsl(var(--warning-foreground))",
        },
        info: {
          DEFAULT: "hsl(var(--info) / <alpha-value>)",
          foreground: "hsl(var(--info-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted) / <alpha-value>)",
          foreground: "hsl(var(--muted-foreground))",
        },
        soft: "hsl(var(--soft))",
        quiet: "hsl(var(--quiet))",
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card) / <alpha-value>)",
          foreground: "hsl(var(--card-foreground))",
        },
        sidebar: {
          DEFAULT: "hsl(var(--sidebar-background))",
          foreground: "hsl(var(--sidebar-foreground))",
          primary: "hsl(var(--sidebar-primary))",
          "primary-foreground": "hsl(var(--sidebar-primary-foreground))",
          accent: "hsl(var(--sidebar-accent))",
          "accent-foreground": "hsl(var(--sidebar-accent-foreground))",
          border: "hsl(var(--sidebar-border))",
          ring: "hsl(var(--sidebar-ring))",
          muted: "hsl(var(--sidebar-muted))",
        },
        chart: {
          "1": "hsl(var(--chart-1))",
          "2": "hsl(var(--chart-2))",
          "3": "hsl(var(--chart-3))",
          "4": "hsl(var(--chart-4))",
          "5": "hsl(var(--chart-5))",
          "6": "hsl(var(--chart-6))",
          "7": "hsl(var(--chart-7))",
          "8": "hsl(var(--chart-8))",
        },
        tone: {
          neutral: tone("neutral"),
          brand: tone("brand"),
          success: tone("success"),
          warning: tone("warning"),
          danger: tone("danger"),
          orange: tone("orange"),
          magenta: tone("magenta"),
          info: tone("info"),
        },
        brand: scale("brand", [25, 50, 75, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950]),
        neutral: scale(
          "neutral",
          [0, 25, 50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950, 990],
        ),
        navy: scale(
          "navy",
          [25, 50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950, 975, 990],
        ),
        orange: scale("orange", [50, 100, 350, 500, 600]),
        ruby: scale("ruby", [50, 100, 400, 500, 600]),
        magenta: scale("magenta", [50, 100, 350, 500, 600]),
        lemon: scale("lemon", [25, 100, 200, 300, 500]),
      },
      borderRadius: {
        xs: "2px",
        sm: "4px",
        DEFAULT: "6px",
        md: "6px",
        lg: "8px",
        xl: "12px",
        "2xl": "16px",
        "3xl": "24px",
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "-apple-system", "Segoe UI", "sans-serif"],
        display: ["var(--font-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      fontSize: {
        "2xs": ["0.6875rem", { lineHeight: "0.875rem" }],
        xs: ["0.75rem", { lineHeight: "1rem" }],
        sm: ["0.875rem", { lineHeight: "1.25rem" }],
        base: ["1rem", { lineHeight: "1.5rem" }],
        lg: ["1.125rem", { lineHeight: "1.6rem" }],
        xl: ["1.25rem", { lineHeight: "1.75rem" }],
        "2xl": ["1.5rem", { lineHeight: "2rem", letterSpacing: "-0.01em" }],
        "3xl": ["1.875rem", { lineHeight: "2.25rem", letterSpacing: "-0.015em" }],
        "4xl": ["2.25rem", { lineHeight: "2.5rem", letterSpacing: "-0.02em" }],
        "5xl": ["3rem", { lineHeight: "1.1", letterSpacing: "-0.02em" }],
        "display-xxl": [
          "3.5rem",
          { lineHeight: "1.03", letterSpacing: "-0.025em", fontWeight: "300" },
        ],
        "display-xl": [
          "3rem",
          { lineHeight: "1.15", letterSpacing: "-0.02em", fontWeight: "300" },
        ],
        "heading-lg": [
          "2rem",
          { lineHeight: "1.1", letterSpacing: "-0.02em", fontWeight: "300" },
        ],
        "heading-md": [
          "1.625rem",
          { lineHeight: "1.12", letterSpacing: "-0.01em", fontWeight: "300" },
        ],
        "heading-sm": [
          "1.375rem",
          { lineHeight: "1.15", letterSpacing: "-0.01em", fontWeight: "300" },
        ],
        title: ["1rem", { lineHeight: "1.25", letterSpacing: "-0.01em", fontWeight: "500" }],
        "body-lg": ["1.125rem", { lineHeight: "1.4", fontWeight: "300" }],
        label: ["0.8125rem", { lineHeight: "1.3", fontWeight: "500" }],
        caption: ["0.75rem", { lineHeight: "1.35" }],
        eyebrow: [
          "0.6875rem",
          { lineHeight: "1.2", letterSpacing: "0.06em", fontWeight: "500" },
        ],
      },
      spacing: {
        "4.5": "1.125rem",
        "5.5": "1.375rem",
        "13": "3.25rem",
        "15": "3.75rem",
        "18": "4.5rem",
        "88": "22rem",
        "112": "28rem",
        "128": "32rem",
      },
      maxWidth: {
        page: "1264px",
        frame: "1232px",
      },
      boxShadow: {
        xs: "var(--shadow-xs)",
        sm: "var(--shadow-sm)",
        DEFAULT: "var(--shadow-sm)",
        md: "var(--shadow-md)",
        lg: "var(--shadow-lg)",
        xl: "var(--shadow-xl)",
        float: "var(--shadow-float)",
        "soft-xs": "var(--shadow-xs)",
        "soft-sm": "var(--shadow-xs)",
        soft: "var(--shadow-sm)",
        "soft-md": "var(--shadow-md)",
        "soft-lg": "var(--shadow-lg)",
        "soft-xl": "var(--shadow-xl)",
        card: "var(--shadow-xs)",
        "card-hover": "var(--shadow-sm)",
        elevated: "var(--shadow-xl)",
        glow: "none",
        "glow-md": "none",
        inner: "inset 0 1px 2px 0 rgb(6 27 49 / 0.06)",
      },
      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
        "fade-in": { from: { opacity: "0" }, to: { opacity: "1" } },
        "fade-out": { from: { opacity: "1" }, to: { opacity: "0" } },
        "fade-up": {
          from: { opacity: "0", transform: "translateY(8px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "fade-down": {
          from: { opacity: "0", transform: "translateY(-8px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "slide-in": {
          from: { opacity: "0", transform: "translateX(-6px)" },
          to: { opacity: "1", transform: "translateX(0)" },
        },
        "scale-in": {
          from: { opacity: "0", transform: "scale(0.97)" },
          to: { opacity: "1", transform: "scale(1)" },
        },
        "scale-out": {
          from: { opacity: "1", transform: "scale(1)" },
          to: { opacity: "0", transform: "scale(0.97)" },
        },
        "pop-in": {
          "0%": { opacity: "0", transform: "scale(0.72)" },
          "70%": { opacity: "1", transform: "scale(1.06)" },
          "100%": { opacity: "1", transform: "scale(1)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
        "pulse-subtle": {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0.55" },
        },
        progress: {
          "0%": { transform: "translateX(-100%)" },
          "100%": { transform: "translateX(250%)" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.36s cubic-bezier(0.65, 0.05, 0.36, 1)",
        "accordion-up": "accordion-up 0.36s cubic-bezier(0.65, 0.05, 0.36, 1)",
        "fade-in": "fade-in 0.3s cubic-bezier(0.25, 1, 0.5, 1) both",
        "fade-out": "fade-out 0.2s ease-out both",
        "fade-up": "fade-up 0.5s cubic-bezier(0.25, 1, 0.5, 1) both",
        "fade-down": "fade-down 0.5s cubic-bezier(0.25, 1, 0.5, 1) both",
        "slide-in": "slide-in 0.3s cubic-bezier(0.25, 1, 0.5, 1) both",
        "scale-in": "scale-in 0.24s cubic-bezier(0.25, 1, 0.5, 1) both",
        "scale-out": "scale-out 0.2s ease-out both",
        "pop-in": "pop-in 0.45s cubic-bezier(0.22, 1.2, 0.36, 1) both",
        shimmer: "shimmer 2s linear infinite",
        "pulse-subtle": "pulse-subtle 1.6s cubic-bezier(0.45, 0.05, 0.55, 0.95) infinite",
        progress: "progress 1.4s cubic-bezier(0.65, 0.05, 0.36, 1) infinite",
      },
      transitionDuration: {
        "240": "240ms",
        "250": "250ms",
        "350": "350ms",
        "400": "400ms",
      },
      transitionTimingFunction: {
        stripe: "cubic-bezier(0.25, 1, 0.5, 1)",
        "stripe-button": "cubic-bezier(0.45, 0.05, 0.55, 0.95)",
        "out-quart": "cubic-bezier(0.165, 0.84, 0.44, 1)",
        "ease-smooth": "cubic-bezier(0.25, 1, 0.5, 1)",
        "ease-spring": "cubic-bezier(0.25, 1, 0.5, 1)",
      },
      backgroundImage: {
        "gradient-radial": "radial-gradient(var(--tw-gradient-stops))",
        "gradient-conic": "conic-gradient(from 180deg at 50% 50%, var(--tw-gradient-stops))",
        ribbon: "var(--ribbon)",
        "accent-edge": "var(--accent-edge)",
        "gradient-primary": "linear-gradient(hsl(var(--primary)), hsl(var(--primary)))",
        "gradient-card": "linear-gradient(hsl(var(--card)), hsl(var(--card)))",
      },
    },
  },
  plugins: [tailwindcssAnimate],
};

export default config;

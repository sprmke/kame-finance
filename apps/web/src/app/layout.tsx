import type { Metadata, Viewport } from "next";

import { Providers } from "@/components/providers";
import { LOCAL_DEV_APP_URL } from "@/lib/constants/dev-url";
import { fontMono, fontSans } from "@/lib/fonts";
import { BRAND } from "@/lib/brand/brandAssets";

import "@/env";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Kame Finance", template: "%s | Kame Finance" },
  description: BRAND.description,
  applicationName: BRAND.name,
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/favicon-16.png", sizes: "16x16", type: "image/png" },
      { url: "/favicon.ico", sizes: "16x16 32x32 48x48 256x256" },
    ],
    shortcut: "/favicon.ico",
    apple: [
      { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
    other: [
      { rel: "mask-icon", url: "/safari-pinned-tab.svg", color: BRAND.purple },
    ],
  },
  appleWebApp: { capable: true, title: BRAND.name, statusBarStyle: "default" },
  openGraph: {
    title: BRAND.name,
    description: BRAND.description,
    siteName: BRAND.name,
    type: "website",
    images: [
      { url: "/og-image.png", width: 1200, height: 630, alt: BRAND.name },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: BRAND.name,
    description: BRAND.description,
    images: [{ url: "/brand/twitterCard.png", alt: BRAND.name }],
  },
  other: {
    "msapplication-config": "/browserconfig.xml",
    "msapplication-TileColor": BRAND.purple,
  },
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL?.trim() || LOCAL_DEV_APP_URL,
  ),
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: BRAND.dark },
  ],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${fontSans.variable} ${fontMono.variable}`}
    >
      <body className="font-sans antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}

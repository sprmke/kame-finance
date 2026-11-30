import type { Metadata, Viewport } from "next";

import { Providers } from "@/components/providers";
import { LOCAL_DEV_APP_URL } from "@/lib/constants/dev-url";
import { fontMono, fontSans } from "@/lib/fonts";

import "@/env";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Kame Finance", template: "%s | Kame Finance" },
  description:
    "Business automation platform for credit cards, reminders, and workflows.",
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL?.trim() || LOCAL_DEV_APP_URL,
  ),
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0d1738" },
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

import type { CSSProperties } from "react";
import type { Metadata } from "next";

import { appConfig } from "@slotcity/config";
import { Providers } from "./providers";

import "./globals.css";

const siteUrl = "https://web-iota-neon-58.vercel.app";
const siteTitle = "Free SlotCity — онлайн-казино та слоти в Україні";
const siteDescription =
  "SlotCity — більше емоцій у кожній грі: обирайте слоти, відкривайте live-розваги та знаходьте улюблені формати. Відповідальна гра. 21+.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  applicationName: appConfig.siteName,
  title: {
    default: siteTitle,
    template: "%s | Free SlotCity"
  },
  description: siteDescription,
  alternates: { canonical: "/" },
  openGraph: {
    url: siteUrl,
    type: "website",
    locale: "uk_UA",
    siteName: appConfig.siteName,
    title: siteTitle,
    description: siteDescription
  },
  icons: { icon: "/slotcity/brand/logo-mini.svg", shortcut: "/slotcity/brand/logo-mini.svg" },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large"
    }
  }
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="uk">
      <body
        style={
          {
            "--font-body": '"Trebuchet MS", "Segoe UI", sans-serif',
            "--font-display": '"Arial Black", "Trebuchet MS", sans-serif'
          } as CSSProperties
        }
      >
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}

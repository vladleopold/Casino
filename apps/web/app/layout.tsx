import type { CSSProperties } from "react";
import type { Metadata } from "next";

import { appConfig } from "@slotcity/config";
import { Providers } from "./providers";

import "./globals.css";

const siteUrl = "https://slotcite.vercel.app";
const siteTitle = "SlotCity — онлайн-слоти та ігрові розваги 21+";
const siteDescription =
  "SlotCity — каталог онлайн-слотів, live-ігор та ігрових розваг. Переглядайте ігри, знайомтеся з правилами й умовами. Відповідальна гра. 21+.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  applicationName: appConfig.siteName,
  title: {
    default: siteTitle,
    template: "%s | SlotCity"
  },
  description: siteDescription,
  keywords: [
    "слоти",
    "слоти онлайн",
    "онлайн слоти",
    "слоты",
    "слоты онлайн",
    "ігрові автомати",
    "live casino",
    "slots",
    "SlotCity"
  ],
  alternates: {
    canonical: "/"
  },
  openGraph: {
    type: "website",
    locale: "uk_UA",
    siteName: appConfig.siteName,
    title: siteTitle,
    description: siteDescription,
    url: "/"
  },
  twitter: {
    card: "summary_large_image",
    title: siteTitle,
    description: siteDescription
  },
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

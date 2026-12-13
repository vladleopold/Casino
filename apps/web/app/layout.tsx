import type { CSSProperties } from "react";
import type { Metadata } from "next";

import { Providers } from "./providers";

import "./globals.css";

const siteUrl = "https://web-iota-neon-58.vercel.app";
const siteTitle = "Демонстраційний прототип ігрової платформи";
const siteDescription =
  "Демонстраційна версія майбутньої ігрової платформи. Операторська ліцензія PlayCity для цього проєкту не отримана; реальні гроші не приймаються.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  applicationName: "Демо-проєкт казино",
  title: {
    default: siteTitle,
    template: "%s | Демо-проєкт"
  },
  description: siteDescription,
  openGraph: {
    type: "website",
    locale: "uk_UA",
    siteName: "Демо-проєкт казино",
    title: siteTitle,
    description: siteDescription
  },
  robots: {
    index: false,
    follow: false,
    googleBot: {
      index: false,
      follow: false,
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

import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin();

const nextConfig: NextConfig = {
  reactStrictMode: true,
  images: {
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 60 * 60 * 24 * 30
  },
  typedRoutes: true,
  transpilePackages: [
    "@slotcity/analytics-schema",
    "@slotcity/cms-sdk",
    "@slotcity/config",
    "@slotcity/flags-sdk",
    "@slotcity/theme",
    "@slotcity/tracking",
    "@slotcity/ui"
  ]
};

export default withNextIntl(nextConfig);

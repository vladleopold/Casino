import type { MetadataRoute } from "next";
import { getStorefrontGameSlugs } from "@slotcity/cms-sdk";

const siteUrl = "https://web-iota-neon-58.vercel.app";

const publicRoutes = [
  { path: "/", priority: 1 },
  { path: "/catalog", priority: 0.9 },
  { path: "/live", priority: 0.7 },
  { path: "/promotions", priority: 0.7 },
  { path: "/promotions/welcome-pack", priority: 0.6 },
  { path: "/promotions/city-vip", priority: 0.6 },
  { path: "/promotions/lucky-season", priority: 0.6 },
  { path: "/tournaments", priority: 0.6 },
  { path: "/vip", priority: 0.5 },
  { path: "/registration", priority: 0.5 }
] as const;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes = publicRoutes.map(({ path, priority }) => ({
    url: new URL(path, siteUrl).toString(),
    changeFrequency: "weekly" as const,
    priority
  }));
  const gameRoutes = (await getStorefrontGameSlugs()).map((slug) => ({
    url: new URL(`/game/${slug}`, siteUrl).toString(),
    changeFrequency: "weekly" as const,
    priority: 0.65
  }));

  return [...staticRoutes, ...gameRoutes];
}

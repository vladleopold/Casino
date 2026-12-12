import type { MetadataRoute } from "next";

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

export default function sitemap(): MetadataRoute.Sitemap {
  return publicRoutes.map(({ path, priority }) => ({
    url: new URL(path, siteUrl).toString(),
    changeFrequency: "weekly",
    priority
  }));
}

import type { MetadataRoute } from "next";

const siteUrl = "https://web-iota-neon-58.vercel.app";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/api/",
        "/operator/",
        "/login",
        "/my-city",
        "/game/*/demo"
      ]
    },
    sitemap: `${siteUrl}/sitemap.xml`
  };
}

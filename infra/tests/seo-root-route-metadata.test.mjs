import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const routes = [
  {
    path: "apps/web/app/live/page.tsx",
    title: "Live-казино онлайн",
    description: "live-ігри"
  },
  {
    path: "apps/web/app/promotions/page.tsx",
    title: "Акції SlotCity",
    description: "акцій"
  },
  {
    path: "apps/web/app/vip/page.tsx",
    title: "VIP-розділ SlotCity",
    description: "VIP"
  }
];

for (const route of routes) {
  test(`${route.path} exports unique, canonical SEO metadata`, () => {
    const source = readFileSync(route.path, "utf8");
    const metadata = source.match(/export const metadata: Metadata = \\{([\\s\\S]*?)\\n\\};/);

    assert.ok(metadata, "route must export metadata");
    assert.match(metadata[1], new RegExp(`title: "[^"]*${route.title}[^"]*"`));
    assert.match(metadata[1], /description:\\s*"[^"]{50,160}"/);
    assert.match(metadata[1], new RegExp(`description:\\s*"[^"]*${route.description}[^"]*"`, "i"));
    assert.match(metadata[1], /canonical:\\s*"\\/[^"]*"/);
    assert.match(metadata[1], /openGraph:\\s*\\{/);
  });
}

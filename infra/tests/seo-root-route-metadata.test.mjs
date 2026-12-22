import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const routes = [
  {
    path: "apps/web/app/live/page.tsx",
    title: "Live-казино онлайн",
    description: "live-ігри",
    canonical: "/live"
  },
  {
    path: "apps/web/app/promotions/page.tsx",
    title: "Акції SlotCity",
    description: "акцій",
    canonical: "/promotions"
  },
  {
    path: "apps/web/app/vip/page.tsx",
    title: "VIP-розділ SlotCity",
    description: "VIP",
    canonical: "/vip"
  }
];

for (const route of routes) {
  test(`${route.path} exports unique, canonical SEO metadata`, () => {
    const source = readFileSync(route.path, "utf8");
    const start = source.indexOf("export const metadata: Metadata = {");
    const end = source.indexOf("\n};", start);

    assert.notEqual(start, -1, "route must export metadata");
    assert.notEqual(end, -1, "metadata object must be closed");
    const metadata = source.slice(start, end + 3);

    assert.ok(metadata.includes(`title: "${route.title}"`));
    const description = metadata.match(/description: "([^"]+)"/)?.[1];
    assert.ok(description, "description must be a string");
    assert.ok(description.length >= 50 && description.length <= 160, "description must be 50–160 characters");
    assert.ok(description.includes(route.description));
    assert.ok(metadata.includes(`canonical: "${route.canonical}"`));
    assert.ok(metadata.includes("openGraph: {"));
    assert.ok(metadata.includes(`url: "${route.canonical}"`));
  });
}

test("homepage publishes SlotCity WebSite structured data", () => {
  const source = readFileSync("apps/web/app/page.tsx", "utf8");
  assert.match(source, /"@type": "WebSite"/);
  assert.match(source, /name: "SlotCity"/);
  assert.match(source, /alternateName: \["Slot City", "Слот Сіті"\]/);
  assert.match(source, /url: "https:\/\/web-iota-neon-58\.vercel\.app\/" /);
  assert.match(source, /type="application\/ld\+json"/);
  assert.match(source, /JSON\.stringify\(websiteStructuredData\)/);
});

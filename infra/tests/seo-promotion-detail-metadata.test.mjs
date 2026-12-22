import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const source = readFileSync("apps/web/app/promotions/[slug]/page.tsx", "utf8");

test("promotion detail pages define unique canonical SEO metadata", () => {
  for (const slug of ["welcome-pack", "city-vip", "lucky-season"]) {
    assert.ok(source.includes(`"${slug}": {`), `missing SEO entry for ${slug}`);
    assert.ok(source.includes("const canonical = `/promotions/${slug}`;"), "canonical URL must be derived from the validated slug");
  }

  assert.match(source, /export async function generateMetadata/);
  assert.match(source, /title: seo\.title/);
  assert.match(source, /description: seo\.description/);
  assert.match(source, /openGraph:/);
});

test("promotion detail metadata avoids hard-coded unverified offer amounts", () => {
  const metadataBlock = source.slice(source.indexOf("const promoSeo"), source.indexOf("export default async function"));
  assert.doesNotMatch(metadataBlock, /500 000|700 ФС|гарант|безкоштовн/i);
});

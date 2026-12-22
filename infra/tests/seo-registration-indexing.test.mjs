import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

test("registration route is excluded from search indexing", () => {
  const source = readFileSync("apps/web/app/registration/page.tsx", "utf8");
  assert.match(source, /export const metadata: Metadata = \{/);
  assert.match(source, /robots: \{[\s\S]*index: false[\s\S]*follow: true/);
});

test("registration route is not included in the public sitemap", () => {
  const sitemap = readFileSync("apps/web/app/sitemap.ts", "utf8");
  assert.doesNotMatch(sitemap, /path: "\/registration"/);
});

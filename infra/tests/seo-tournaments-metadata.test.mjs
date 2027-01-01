import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

test("tournaments landing page has unique canonical SEO metadata", () => {
  const source = readFileSync("apps/web/app/tournaments/page.tsx", "utf8");
  const start = source.indexOf("export const metadata: Metadata = {");
  const end = source.indexOf("\n};", start);

  assert.notEqual(start, -1, "route must export metadata");
  assert.notEqual(end, -1, "metadata object must close");
  const metadata = source.slice(start, end + 3);
  assert.match(metadata, /title: "Турніри SlotCity"/);
  const description = metadata.match(/description: "([^"]+)"/)?.[1];
  assert.ok(description && description.length >= 50 && description.length <= 160);
  assert.match(metadata, /canonical: "\/tournaments"/);
  assert.match(metadata, /openGraph:/);
  assert.match(metadata, /url: "\/tournaments"/);
});

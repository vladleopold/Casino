import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const source = await readFile(
  new URL("../../apps/web/app/components/hero-slider.tsx", import.meta.url),
  "utf8"
);

test("only the initial hero slide receives high-priority image loading", () => {
  assert.match(source, /priority=\{currentIndex === 0\}/);
  assert.match(source, /loading=\{currentIndex === 0 \? "eager" : "lazy"\}/);
});

test("the secondary art-card image is not promoted to high priority", () => {
  const artCard = source.split("className=\"slotcity-hero-slider-art-card\"")[1];
  assert.ok(artCard, "hero art card should remain present");
  assert.doesNotMatch(artCard, /priority(?:=|\s)/);
});

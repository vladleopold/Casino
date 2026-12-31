import test from "node:test";
import assert from "node:assert/strict";
import { withGameFallback } from "./game-shelves.mjs";

test("restores built-in games when Directus returns an empty shelf", () => {
  const fallback = [{ id: "demo-slot" }];
  assert.deepEqual(withGameFallback([], fallback), fallback);
});

test("restores built-in games when a shelf is missing", () => {
  const fallback = [{ id: "demo-slot" }];
  assert.deepEqual(withGameFallback(undefined, fallback), fallback);
});

test("preserves a populated Directus shelf", () => {
  const cmsGames = [{ id: "cms-slot" }];
  const fallback = [{ id: "demo-slot" }];
  assert.equal(withGameFallback(cmsGames, fallback), cmsGames);
});

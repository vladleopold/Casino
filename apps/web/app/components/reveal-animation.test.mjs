import test from "node:test";
import assert from "node:assert/strict";

import { shouldAnimateReveal } from "./reveal-animation.js";

test("above-the-fold content is visible immediately without reveal animation", () => {
  assert.equal(
    shouldAnimateReveal({ aboveTheFold: true, prefersReducedMotion: false }),
    false
  );
});

test("below-the-fold content keeps its reveal animation", () => {
  assert.equal(
    shouldAnimateReveal({ aboveTheFold: false, prefersReducedMotion: false }),
    true
  );
});

test("reduced-motion preference disables reveal animation", () => {
  assert.equal(
    shouldAnimateReveal({ aboveTheFold: false, prefersReducedMotion: true }),
    false
  );
});

test("reveal animation remains enabled by default", () => {
  assert.equal(shouldAnimateReveal(), true);
});

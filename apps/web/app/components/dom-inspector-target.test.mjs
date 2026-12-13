import test from "node:test";
import assert from "node:assert/strict";

import {
  isInspectorInteractiveTarget,
  shouldRenderDomInspector
} from "./dom-inspector-target.js";

test("catalog links and buttons are never swallowed by the DOM inspector", () => {
  const target = {
    closest(selector) {
      assert.match(selector, /a/);
      assert.match(selector, /button/);
      return { tagName: "A" };
    }
  };

  assert.equal(isInspectorInteractiveTarget(target), true);
});

test("non-interactive page regions remain inspectable", () => {
  const target = { closest: () => null };
  assert.equal(isInspectorInteractiveTarget(target), false);
});

test("the visual DOM inspector is not mounted in production", () => {
  assert.equal(shouldRenderDomInspector("production"), false);
  assert.equal(shouldRenderDomInspector("development"), true);
});

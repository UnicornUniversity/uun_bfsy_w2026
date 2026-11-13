import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

test("the create modal talks to the provider and not to api.js", () => {
  const source = readFileSync(new URL("../src/session/list/create-modal.jsx", import.meta.url), "utf8");
  assert.equal(source.includes("api.js"), false);
  assert.equal(source.includes("handlerMap.create"), true);
  assert.equal(source.includes("handlerMap.planWeek"), true);
  assert.equal(source.includes("handlerMap.loadTrainers"), true);
});

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

test("the navbar is fixed and publishes its height", () => {
  const source = readFileSync(new URL("../src/ui/navbar.jsx", import.meta.url), "utf8");
  assert.equal(source.includes('fixed="top"'), true);
  assert.equal(source.includes('expand="lg"'), true);
  assert.equal(source.includes("Navbar.Toggle"), true);
  assert.equal(source.includes("Navbar.Collapse"), true);
  assert.equal(source.includes("ResizeObserver"), true);
  assert.equal(source.includes("--uxb-navbar-height"), true);
  assert.equal(source.includes("signOut"), true);
});

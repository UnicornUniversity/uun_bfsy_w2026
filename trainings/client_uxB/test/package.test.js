import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));

test("uxb client pins bootstrap and react 19 and skips sass", () => {
  assert.equal(pkg.name, "gym-training-client-uxb");
  assert.equal(pkg.dependencies.react, "^19.1.0");
  assert.equal(pkg.dependencies["react-dom"], "^19.1.0");
  assert.equal(pkg.dependencies.bootstrap, "^5.3.8");
  assert.equal(pkg.dependencies["react-bootstrap"], "^2.10.10");
  assert.equal(pkg.scripts.test, "node --test test/*.test.js");
  const names = Object.keys(pkg.dependencies).concat(Object.keys(pkg.devDependencies || {}));
  assert.equal(names.some((name) => name === "sass" || name.startsWith("sass-")), false);
});

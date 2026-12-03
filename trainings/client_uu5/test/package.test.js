import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));

test("uu5 client pins the approved libraries and skips Plus4U", () => {
  assert.equal(pkg.dependencies.react, "18.3.1");
  assert.equal(pkg.dependencies["react-dom"], "18.3.1");
  assert.equal(pkg.dependencies.uu5g05, "1.52.3");
  assert.equal(pkg.dependencies["uu5g05-elements"], "1.52.3");
  assert.equal(pkg.dependencies["uu5g05-forms"], "1.52.3");
  assert.equal(pkg.dependencies.uu5tilesg02, "2.29.0");
  assert.equal(pkg.dependencies["uu5tilesg02-elements"], "2.29.0");
  assert.equal(pkg.dependencies["uu5tilesg02-controls"], "2.29.0");
  const names = Object.keys(pkg.dependencies).concat(Object.keys(pkg.devDependencies || {}));
  assert.equal(names.some((name) => name.startsWith("uu_plus4u5g02")), false);
});

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { STORAGE_KEY, themeIdOrDefault } from "../src/theme/themes.js";

test("unknown theme falls back to lime", () => {
  assert.equal(themeIdOrDefault(null), "lime");
  assert.equal(themeIdOrDefault("nope"), "lime");
  assert.equal(themeIdOrDefault("clay"), "clay");
  assert.equal(themeIdOrDefault("navy"), "navy");
  assert.equal(STORAGE_KEY, "gym-training-uxb-theme");
});

test("theme css defines the three palettes and the button bridge", () => {
  const css = readFileSync(new URL("../src/theme/themes.css", import.meta.url), "utf8");
  for (const id of ["lime", "clay", "navy"]) {
    assert.equal(css.includes('[data-theme="' + id + '"]'), true);
  }
  assert.equal(css.includes("--uxb-primary: #d6f25c"), true);
  assert.equal(css.includes("--uxb-primary: #c46a12"), true);
  assert.equal(css.includes("--uxb-primary: #1d4e89"), true);
  assert.equal(css.includes("--uxb-on-primary: #1c2b08"), true);
  assert.equal(css.includes("--bs-border-radius: var(--uxb-radius)"), true);
  assert.equal(css.includes(".btn-primary"), true);
  assert.equal(css.includes("--bs-btn-bg: var(--uxb-primary)"), true);
  assert.equal(css.includes("--bs-card-bg: var(--uxb-surface)"), true);
  assert.equal(css.includes("stroke='%231c2b08'"), true);
});

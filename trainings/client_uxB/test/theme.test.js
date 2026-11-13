import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  STORAGE_KEY,
  readStoredTheme,
  themeIdOrDefault,
  writeStoredTheme,
} from "../src/theme/themes.js";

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
  const cardStart = css.indexOf("[data-theme] .card");
  assert.notEqual(cardStart, -1);
  const cardBlock = css.slice(cardStart, css.indexOf("}", cardStart));
  assert.equal(cardBlock.includes("--bs-card-bg"), true);
  assert.equal(css.includes("--uxb-link-rgb: 30, 92, 50"), true);
  assert.equal(css.includes("--uxb-link-rgb: 196, 106, 18"), true);
  assert.equal(css.includes("--uxb-link-rgb: 29, 78, 137"), true);
  assert.equal(css.includes("--bs-link-color-rgb: var(--uxb-link-rgb)"), true);
  assert.equal(css.includes("--bs-link-hover-color-rgb: var(--uxb-link-rgb)"), true);
});

test("throwing storage returns lime and does not throw", () => {
  const storage = {
    getItem() {
      throw new Error("blocked");
    },
    setItem() {
      throw new Error("blocked");
    },
  };
  assert.equal(readStoredTheme(storage), "lime");
  assert.equal(writeStoredTheme(storage, "navy"), "navy");
});

test("writeStoredTheme refuses nope and stores lime", () => {
  const store = Object.create(null);
  const storage = {
    getItem(key) {
      return Object.hasOwn(store, key) ? store[key] : null;
    },
    setItem(key, value) {
      store[key] = value;
    },
  };
  assert.equal(writeStoredTheme(storage, "nope"), "lime");
  assert.equal(store[STORAGE_KEY], "lime");
});

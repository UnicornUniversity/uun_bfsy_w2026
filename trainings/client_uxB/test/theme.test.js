import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  PALETTES,
  RADII,
  STORAGE_KEY,
  paletteById,
  radiusOrDefault,
  readStoredTheme,
  themeIdOrDefault,
  writeStoredTheme,
} from "../src/theme/themes.js";

test("unknown theme falls back to lime", () => {
  assert.equal(themeIdOrDefault(null), "lime");
  assert.equal(themeIdOrDefault("nope"), "lime");
  assert.equal(themeIdOrDefault("clay"), "clay");
  assert.equal(themeIdOrDefault("navy"), "navy");
  assert.equal(paletteById("forest").id, "forest");
  assert.equal(PALETTES.length >= 16, true);
  assert.equal(STORAGE_KEY, "gym-training-uxb-theme");
  assert.equal(radiusOrDefault("nope"), "round");
  assert.equal(radiusOrDefault("none"), "none");
  assert.equal(Object.keys(RADII).length, 4);
});

test("theme css bridges buttons, cards, and checkmarks", () => {
  const css = readFileSync(new URL("../src/theme/themes.css", import.meta.url), "utf8");
  assert.equal(css.includes("--bs-border-radius: var(--uxb-radius)"), true);
  assert.equal(css.includes(".btn-primary"), true);
  assert.equal(css.includes("--bs-btn-bg: var(--uxb-primary)"), true);
  assert.equal(css.includes("--bs-btn-border-color: var(--uxb-border)"), true);
  assert.equal(css.includes(".btn-light"), true);
  assert.equal(css.includes("--bs-card-bg: var(--uxb-surface)"), true);
  assert.equal(css.includes("stroke='%231c2b08'"), true);
  assert.equal(css.includes(".uxb-days::-webkit-scrollbar"), true);
  const cardStart = css.indexOf("[data-theme] .card");
  assert.notEqual(cardStart, -1);
  const cardBlock = css.slice(cardStart, css.indexOf("}", cardStart));
  assert.equal(cardBlock.includes("--bs-card-bg"), true);
  assert.equal(css.includes("--bs-link-color-rgb: var(--uxb-link-rgb)"), true);
  assert.equal(css.includes("--bs-link-hover-color-rgb: var(--uxb-link-rgb)"), true);
  assert.equal(paletteById("lime").primary, "#d6f25c");
  assert.equal(paletteById("clay").primary, "#c46a12");
  assert.equal(paletteById("navy").primary, "#1d4e89");
  assert.equal(paletteById("lime").link, "#1e5c32");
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

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

test("the app can be installed and the button stays out of the installed window", () => {
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const manifest = JSON.parse(readFileSync(new URL("../public/manifest.webmanifest", import.meta.url), "utf8"));
  const worker = readFileSync(new URL("../public/sw.js", import.meta.url), "utf8");
  const button = readFileSync(new URL("../src/ui/install-button.jsx", import.meta.url), "utf8");
  const main = readFileSync(new URL("../src/main.jsx", import.meta.url), "utf8");

  assert.equal(html.includes('rel="manifest"'), true);
  assert.equal(html.includes("/favicon.svg"), true);
  assert.equal(manifest.display, "standalone");
  assert.equal(manifest.icons.some((icon) => icon.sizes === "192x192"), true);
  assert.equal(manifest.icons.some((icon) => icon.sizes === "512x512"), true);
  assert.equal(worker.includes('addEventListener("fetch"'), true);
  assert.equal(main.includes('serviceWorker.register("/sw.js")'), true);
  assert.equal(button.includes("display-mode: browser"), true);
  assert.equal(button.includes("beforeinstallprompt"), true);
  assert.equal(button.includes("if (installed) return null"), true);
});

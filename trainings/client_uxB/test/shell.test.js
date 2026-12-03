import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

test("login is a card and the shell guards members", () => {
  const login = readFileSync(new URL("../src/auth/login.jsx", import.meta.url), "utf8");
  const app = readFileSync(new URL("../src/app.jsx", import.meta.url), "utf8");
  assert.equal(login.includes("<Card"), true);
  assert.equal(login.includes("ThemeSwitch"), false);
  assert.equal(login.includes("LanguageSwitch"), true);
  assert.equal(login.includes("Navbar"), false);
  assert.equal(app.includes("<Login"), true);
  assert.equal(app.includes('path === "/members"'), true);
  assert.equal(app.includes("ToastProvider"), true);
  assert.equal(app.includes("ThemeProvider"), true);
  assert.equal(app.includes("SettingsProvider"), true);
});

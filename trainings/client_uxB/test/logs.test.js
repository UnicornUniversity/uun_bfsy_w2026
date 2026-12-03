import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { formatDuration } from "../src/log/format-duration.js";
import { createReporter } from "../src/log/report.js";

test("formatDuration uses milliseconds under one second and one decimal after", () => {
  assert.equal(formatDuration(999, "en"), "999 ms");
  assert.equal(formatDuration(0, "en"), "0 ms");
  assert.equal(formatDuration(1000, "en"), "1.0 s");
  assert.equal(formatDuration(1000, "cs"), "1,0 s");
  assert.equal(formatDuration(1500, "en"), "1.5 s");
});

test("createReporter skips a missing token and swallows a failed post", async () => {
  let calls = 0;
  const reporter = createReporter(async () => {
    calls += 1;
  });
  assert.equal(await reporter.report({ kind: "error", name: "ui" }), false);
  assert.equal(calls, 0);

  reporter.setToken("t");
  assert.equal(await reporter.report({ kind: "measure", name: "session.create", durationMs: 10 }), true);
  assert.equal(calls, 1);

  const failing = createReporter(async () => {
    throw new Error("down");
  });
  failing.setToken("t");
  assert.equal(await failing.report({ kind: "error", name: "window" }), false);
});

test("the signed-in token is bound and window errors are reported once", () => {
  const api = readFileSync(new URL("../src/api.js", import.meta.url), "utf8");
  const report = readFileSync(new URL("../src/log/report.js", import.meta.url), "utf8");
  const provider = readFileSync(new URL("../src/auth/provider.jsx", import.meta.url), "utf8");
  const main = readFileSync(new URL("../src/main.jsx", import.meta.url), "utf8");
  assert.equal(api.includes("export function postLog(token, body)"), true);
  assert.equal(api.includes('request("/api/logs", { method: "POST", token, body })'), true);
  assert.equal(api.includes("export function listLogs(token)"), true);
  assert.equal(api.includes('request("/api/logs", { token })'), true);
  assert.equal(report.includes("export const logReporter = createReporter(postLog)"), true);
  assert.equal(provider.includes("logReporter.setToken(session ? session.token : null)"), true);
  assert.equal(main.includes('addEventListener("error"'), true);
  assert.equal(main.includes('addEventListener("unhandledrejection"'), true);
  assert.ok(main.indexOf('addEventListener("error"') < main.indexOf("createRoot("));
});

test("creating a training reports the measure before it closes", () => {
  const source = readFileSync(new URL("../src/session/list/create-modal.jsx", import.meta.url), "utf8");
  assert.equal(source.includes("function finish(count)"), true);
  assert.equal(source.includes("async function finish"), false);
  assert.equal(source.includes("void logReporter.report"), true);
  assert.equal(source.includes('name: "session.create"'), true);
  assert.equal(source.split("finish(count)").length - 1, 2);
  assert.equal(source.split("finish(keptItems.length)").length - 1, 2);
  assert.equal(source.includes("onCreated(keptItems.length)"), false);
  assert.equal(source.includes("onClick={onHide}"), true);
  assert.equal(source.includes("useRef(Date.now())"), true);
});

test("logs screen is admin only and the crash stays inside the boundary", () => {
  const app = readFileSync(new URL("../src/app.jsx", import.meta.url), "utf8");
  const toolbar = readFileSync(new URL("../src/session/list/toolbar.jsx", import.meta.url), "utf8");
  const crash = readFileSync(new URL("../src/log/crash-panel.jsx", import.meta.url), "utf8");
  const i18n = readFileSync(new URL("../src/i18n.jsx", import.meta.url), "utf8");
  assert.equal(app.includes('path === "/logs"'), true);
  assert.equal(app.includes('session.user.role === "admin"'), true);
  assert.equal(toolbar.includes('t("logs.open")'), true);
  assert.equal(toolbar.includes("onClick={onOpenLogs}"), true);
  const openAt = toolbar.indexOf('t("logs.open")');
  assert.ok(toolbar.lastIndexOf('role === "admin"', openAt) !== -1);
  const view = readFileSync(new URL("../src/session/list/view.jsx", import.meta.url), "utf8");
  const list = readFileSync(new URL("../src/session/list.jsx", import.meta.url), "utf8");
  assert.equal(view.includes("onOpenLogs={onOpenLogs}"), true);
  assert.equal(list.includes("onOpenLogs={onOpenLogs}"), true);
  assert.equal(app.includes('onOpenLogs={() => go("/logs")}'), true);
  assert.equal(crash.includes("The log panel crashed on purpose."), true);
  assert.equal(crash.includes("componentDidCatch"), true);
  for (const key of [
    "logs.open",
    "logs.back",
    "logs.loading",
    "logs.crash",
    "logs.crashed",
    "logs.notWritten",
    "logs.again",
    "logs.summary",
    "logs.count",
    "logs.last",
    "logs.median",
    "logs.emptyMeasure",
    "logs.errors",
    "logs.measures",
    "logs.emptyErrors",
    "logs.emptyMeasures",
    "logs.stack",
  ]) {
    assert.equal(i18n.split('"' + key + '"').length - 1, 2, key);
  }
});

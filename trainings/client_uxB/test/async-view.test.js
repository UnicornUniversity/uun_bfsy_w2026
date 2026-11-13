import assert from "node:assert/strict";
import test from "node:test";
import { replaceRow } from "../src/session/replace-row.js";
import { asyncView, beginReload, failReload, finishReload } from "../src/ui/async-view.js";

const rows = [{ id: "s1" }];

test("asyncView keeps a loaded list on screen while a reload is in flight", () => {
  assert.equal(asyncView("pending", null), "pending");
  assert.equal(asyncView("error", null), "error");
  assert.equal(asyncView("pending", rows), "stale-pending");
  assert.equal(asyncView("pending", []), "stale-pending");
  assert.equal(asyncView("error", rows), "stale-error");
  assert.equal(asyncView("ready", rows), "ready");
  assert.equal(asyncView("ready", []), "ready");
});

test("reload does not wipe data and a failure keeps it", () => {
  const ready = { state: "ready", data: rows, error: null };
  const pending = beginReload(ready);
  assert.deepEqual(pending, { state: "pending", data: rows, error: null });
  assert.deepEqual(finishReload(rows), { state: "ready", data: rows, error: null });
  const error = { status: 500, code: "failed", message: "no" };
  assert.deepEqual(failReload(pending, error), { state: "error", data: rows, error });
  assert.deepEqual(failReload({ state: "pending", data: null, error: null }, error), {
    state: "error",
    data: null,
    error,
  });
});

test("replaceRow swaps one session and leaves the list state alone", () => {
  const current = [{ id: "a", name: "old" }, { id: "b", name: "stay" }];
  const next = replaceRow(current, { id: "a", name: "new" });
  assert.equal(next[0].name, "new");
  assert.equal(next[1].name, "stay");
  assert.equal(current[0].name, "old");
});

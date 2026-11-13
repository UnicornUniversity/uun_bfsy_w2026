import assert from "node:assert/strict";
import test from "node:test";
import { toastDelay } from "../src/ui/toast-delay.js";

test("success toasts leave sooner than errors", () => {
  assert.equal(toastDelay("success"), 4000);
  assert.equal(toastDelay("danger"), 6000);
});

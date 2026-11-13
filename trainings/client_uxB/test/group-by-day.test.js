import assert from "node:assert/strict";
import test from "node:test";
import { groupByDay } from "../src/session/group-by-day.js";

test("groupByDay keeps already sorted rows in day buckets", () => {
  const groups = groupByDay([
    { id: "a", start: "2026-11-16T18:00:00" },
    { id: "b", start: "2026-11-16T19:00:00" },
    { id: "c", start: "2026-11-17T09:00:00" },
  ]);
  assert.equal(groups.length, 2);
  assert.equal(groups[0].key, "2026-11-16");
  assert.equal(groups[0].rows.length, 2);
  assert.equal(groups[1].key, "2026-11-17");
});

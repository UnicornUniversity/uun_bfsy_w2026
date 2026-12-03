import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { canChangeOwnAttendance, managesAttendance, seesAttendance } from "../src/format.js";
import { canRevokePass } from "../src/member/can-revoke-pass.js";
import { planFromTemplate, planFromThisWeek, readWeekTemplate } from "../src/week.js";

const i18n = readFileSync(new URL("../src/i18n.jsx", import.meta.url), "utf8");

test("both locales name reload and the three themes", () => {
  for (const key of ["board.reload", "theme.label", "theme.lime", "theme.clay", "theme.navy", "members.loading"]) {
    const hits = i18n.split('"' + key + '"').length - 1;
    assert.equal(hits >= 2, true, key);
  }
  assert.equal(i18n.includes("Obnovit"), true);
  assert.equal(i18n.includes("Reload"), true);
  assert.equal(i18n.includes("Limetka"), true);
  assert.equal(i18n.includes("Lime"), true);
});

test("trainer cannot confirm their own class and admin can after the start", () => {
  const session = { id: "s", trainerId: "t", start: "2000-01-01T10:00" };
  assert.equal(canChangeOwnAttendance({ id: "t", role: "trainer" }, session), false);
  assert.equal(canChangeOwnAttendance({ id: "a", role: "admin" }, session), true);
  assert.equal(managesAttendance({ id: "t", role: "trainer" }, session), true);
  assert.equal(seesAttendance({ id: "m", role: "member" }, session), true);
});

test("planFromThisWeek moves this week by seven local days", () => {
  const plan = planFromThisWeek(
    [{ trainerId: "t", start: "2026-11-09T18:00", name: "Kruháč", room: "A", durationMin: 60, capacity: 12 }],
    "t",
    new Date(2026, 10, 12),
  );
  assert.equal(plan.items.length, 1);
  assert.equal(plan.items[0].start, "2026-11-16T18:00");
  assert.equal(plan.already, 0);
});

test("readWeekTemplate keeps a name, place and duration with the days", () => {
  const template = readWeekTemplate({ name: "Kruháč", room: "Sál", durationMin: 75, slots: [{ weekday: 2, start: "07:00" }] });
  assert.equal(template.name, "Kruháč");
  assert.equal(template.room, "Sál");
  assert.equal(template.durationMin, 75);
  assert.equal(template.slots.length, 1);
});

test("planFromTemplate lands each start on next week's weekday", () => {
  const plan = planFromTemplate(
    [
      { weekday: 5, start: "18:00" },
      { weekday: 1, start: "18:00" },
      { weekday: 2, start: "07:00" },
      { weekday: 3, start: "18:00" },
    ],
    new Date(2026, 10, 13),
  );
  assert.deepEqual(
    plan.map((item) => item.start),
    ["2026-11-16T18:00", "2026-11-17T07:00", "2026-11-18T18:00", "2026-11-20T18:00"],
  );
});

test("revoke is offered only when ten entries remain", () => {
  assert.equal(canRevokePass({ remaining: 10 }), true);
  assert.equal(canRevokePass({ remaining: 9 }), false);
  assert.equal(canRevokePass(null), false);
});

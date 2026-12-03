import assert from "node:assert/strict";
import test from "node:test";
import { createBody } from "../src/session/create-body.js";
import { deleteCopy } from "../src/session/delete-copy.js";
import { guestChoices } from "../src/session/guests.js";
import { sessionOf } from "../src/session/row.js";
import { passLabel } from "../src/member/pass-label.js";
import { canRevokePass } from "../src/utils/member.js";
import { canChangeOwnAttendance, isSeries, planFromThisWeek, visibleSessions } from "../src/utils/session.js";

const now = new Date(2026, 10, 9, 8, 0, 0);

test("planFromThisWeek shifts this week by seven calendar days and skips a taken minute", () => {
  const plan = planFromThisWeek(
    [
      { trainerId: "u-adam", name: "Kruháč", room: "Sál", durationMin: 60, capacity: 16, start: "2026-11-10T18:00:00.000Z" },
      { trainerId: "u-adam", name: "Kruháč", room: "Sál", durationMin: 60, capacity: 16, start: "2026-11-17T18:00:00.000Z" },
      { trainerId: "u-petra", name: "Yoga", room: "B", durationMin: 75, capacity: 14, start: "2026-11-11T16:15:00.000Z" },
    ],
    "u-adam",
    now,
  );
  assert.equal(plan.already, 1);
  assert.deepEqual(plan.items, []);
});

test("planFromThisWeek copies a free slot one week ahead", () => {
  const plan = planFromThisWeek(
    [{ trainerId: "u-adam", name: "Vzor", room: "A", durationMin: 45, capacity: 10, start: "2026-11-10T18:00:00.000Z" }],
    "u-adam",
    now,
  );
  assert.equal(plan.already, 0);
  assert.equal(plan.items.length, 1);
  assert.equal(plan.items[0].start, "2026-11-17T19:00");
  assert.equal(plan.items[0].trainerId, "u-adam");
});

test("the trainer of a class cannot take a seat, an admin can after the start", () => {
  const session = { trainerId: "u-adam", start: "2026-11-09T06:00:00.000Z" };
  assert.equal(canChangeOwnAttendance({ id: "u-adam", role: "trainer" }, session, now.getTime()), false);
  assert.equal(canChangeOwnAttendance({ id: "u-admin", role: "admin" }, session, now.getTime()), true);
  assert.equal(canChangeOwnAttendance({ id: "u-jana", role: "member" }, session, now.getTime()), false);
});

test("mine keeps only rows the user confirmed", () => {
  const rows = [{ id: "a", confirmedByMe: true }, { id: "b", confirmedByMe: false }];
  assert.deepEqual(visibleSessions(rows, "mine").map((row) => row.id), ["a"]);
  assert.equal(visibleSessions(rows, "all").length, 2);
});

test("a series is any recurrence other than none", () => {
  assert.equal(isSeries({ recurrence: "weekly" }), true);
  assert.equal(isSeries({ recurrence: "none" }), false);
});

test("revoke is available from ten remaining entries", () => {
  assert.equal(canRevokePass({ remaining: 9 }), false);
  assert.equal(canRevokePass({ remaining: 10 }), true);
});

test("sessionOf reads a plain row and a tiles wrapper", () => {
  const row = { id: "s1", name: "Kruháč" };
  assert.equal(sessionOf(row).id, "s1");
  assert.equal(sessionOf({ data: row }).id, "s1");
});

test("guest choices stop at four and at the free seats", () => {
  assert.deepEqual(guestChoices(2), [0, 1, 2]);
  assert.deepEqual(guestChoices(9), [0, 1, 2, 3, 4]);
});

test("delete copy names the other dates only for a series", () => {
  const one = deleteCopy({ name: "Kruháč", recurrence: "none", start: "2026-11-16T17:00:00.000Z" });
  const series = deleteCopy({ name: "Kruháč", recurrence: "weekly", start: "2026-11-16T17:00:00.000Z" });
  assert.equal(one.series, false);
  assert.equal(series.series, true);
  assert.equal(series.name, "Kruháč");
});

test("create body omits activity and sends skipped series starts", () => {
  const body = createBody({
    name: " Kruháč ",
    trainerId: "u-adam",
    room: " Sál ",
    durationMin: 60,
    capacity: 16,
    recurrence: "weekly",
    start: "2026-11-16T18:00",
    weekdays: [1, 3, 5],
    until: "2026-11-22",
    starts: ["2026-11-16T18:00", "2026-11-20T18:00"],
  });
  assert.equal(body.name, "Kruháč");
  assert.equal(body.activity, undefined);
  assert.deepEqual(body.weekdays, [1, 3, 5]);
  assert.deepEqual(body.starts, ["2026-11-16T18:00", "2026-11-20T18:00"]);
});

test("a member without a pass has a dash label", () => {
  assert.deepEqual(passLabel({ issued: 0, remaining: 0 }), { count: null, key: "none" });
  assert.deepEqual(passLabel({ issued: 10, remaining: 9 }), { count: 9, key: "remaining" });
});

const assert = require("node:assert/strict");
const { after, before, beforeEach, describe, test } = require("node:test");
const { MongoMemoryServer } = require("mongodb-memory-server");
const { resetDatabase } = require("../seed");
const { start } = require("../server");

describe("gym training api", { concurrency: 1, timeout: 180000 }, () => {
  let memory;
  let ctx;

  before(async () => {
    memory = await MongoMemoryServer.create();
    ctx = await start({ port: 0, mongoUri: memory.getUri(), dbName: "gym-training-test" });
  });

  beforeEach(async () => {
    await resetDatabase(ctx.db);
  });

  after(async () => {
    if (ctx) {
      await new Promise((resolve, reject) => ctx.server.close((error) => (error ? reject(error) : resolve())));
      await ctx.client.close();
    }
    if (memory) await memory.stop();
  });

  function localStamp(daysAhead, hour = 18) {
    const date = new Date();
    date.setDate(date.getDate() + daysAhead);
    date.setHours(hour, 0, 0, 0);
    const pad = (value) => String(value).padStart(2, "0");
    return date.getFullYear() + "-" + pad(date.getMonth() + 1) + "-" + pad(date.getDate()) + "T" + pad(hour) + ":00";
  }

  function dateOnly(daysAhead) {
    return localStamp(daysAhead).slice(0, 10);
  }

  async function login(username, password = username) {
    const response = await fetch(ctx.url + "/api/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ username, password }),
    });
    const body = await response.json();
    return { response, body, headers: { authorization: "Bearer " + body.token, "content-type": "application/json" } };
  }

  test("rejects an unknown user and a wrong password the same way", async () => {
    const unknown = await login("nobody", "nobody");
    const wrong = await login("jana", "nope");
    assert.equal(unknown.response.status, 401);
    assert.equal(wrong.response.status, 401);
    assert.equal(unknown.body.error, "unauthenticated");
    assert.equal(wrong.body.message, unknown.body.message);
  });

  test("member can read the schedule and cannot create a training", async () => {
    const jana = await login("jana");
    assert.equal(jana.response.status, 200);
    assert.equal(jana.body.user.role, "member");
    assert.equal(jana.body.user.name, "Jana Nováková");

    const me = await fetch(ctx.url + "/api/auth/me", { headers: jana.headers });
    assert.equal(me.status, 200);

    const list = await fetch(ctx.url + "/api/sessions", { headers: jana.headers });
    const schedule = await list.json();
    assert.equal(list.status, 200);
    const now = Date.now();
    assert.ok(schedule.itemList.length > 0);
    for (const item of schedule.itemList) {
      const start = new Date(item.start).getTime();
      assert.ok(start >= now);
    }

    const history = await fetch(ctx.url + "/api/sessions?past=true", { headers: jana.headers });
    const historyBody = await history.json();
    assert.ok(historyBody.itemList.some((item) => new Date(item.start).getTime() < now));
    const yoga = historyBody.itemList.find((item) => item.name === "Yoga flow" && item.confirmedByMe);
    assert.equal(yoga.confirmedByMe, true);
    assert.equal(yoga.status, "confirmed");
    const hiit = historyBody.itemList.find((item) => item.name === "HIIT express");
    assert.equal(hiit.status, "full");

    const denied = await fetch(ctx.url + "/api/sessions", {
      method: "POST",
      headers: jana.headers,
      body: JSON.stringify({
        name: "Secret class",
        activity: "Yoga",
        trainer: "Jana Nováková",
        room: "Studio B",
        durationMin: 60,
        capacity: 8,
        recurrence: "none",
        start: "2026-11-02T18:00",
      }),
    });
    assert.equal(denied.status, 403);
    assert.equal((await denied.json()).error, "forbidden");
  });

  test("anonymous calls are rejected and logout invalidates the token", async () => {
    const anon = await fetch(ctx.url + "/api/sessions");
    assert.equal(anon.status, 401);

    const admin = await login("admin");
    const out = await fetch(ctx.url + "/api/auth/logout", { method: "POST", headers: admin.headers });
    assert.equal(out.status, 204);
    const again = await fetch(ctx.url + "/api/auth/me", { headers: admin.headers });
    assert.equal(again.status, 401);
  });

  test("admin creates a weekly series and two members share the spots", async () => {
    const admin = await login("admin");
    const created = await fetch(ctx.url + "/api/sessions", {
      method: "POST",
      headers: admin.headers,
      body: JSON.stringify({
        name: "Evening mobility",
        activity: "Mobility",
        trainer: "Petra Dvořáková",
        room: "Studio B",
        durationMin: 50,
        capacity: 1,
        recurrence: "weekly",
        weekdays: [new Date(localStamp(1)).getDay()],
        start: localStamp(1),
        until: dateOnly(21),
      }),
    });
    const body = await created.json();
    assert.equal(created.status, 201);
    assert.ok(body.itemList.length >= 2);
    assert.match(body.itemList[0].patternLabel, /^Every /);
    assert.equal(body.itemList[0].status, "open");

    const jana = await login("jana");
    const petr = await login("petr");
    const id = body.itemList[0].id;

    const joined = await fetch(ctx.url + "/api/sessions/" + id + "/confirm", { method: "POST", headers: jana.headers });
    const joinedBody = await joined.json();
    assert.equal(joined.status, 200);
    assert.equal(joinedBody.confirmedByMe, true);
    assert.equal(joinedBody.taken, 1);
    assert.equal(joinedBody.status, "confirmed");

    const duplicate = await fetch(ctx.url + "/api/sessions/" + id + "/confirm", { method: "POST", headers: jana.headers });
    assert.equal(duplicate.status, 409);

    const full = await fetch(ctx.url + "/api/sessions/" + id + "/confirm", { method: "POST", headers: petr.headers });
    assert.equal(full.status, 409);
    assert.equal((await full.json()).error, "full");

    const petrView = await fetch(ctx.url + "/api/sessions/" + id, { headers: petr.headers });
    const petrBody = await petrView.json();
    assert.equal(petrBody.confirmedByMe, false);
    assert.equal(petrBody.status, "full");
    assert.equal(petrBody.taken, 1);

    const left = await fetch(ctx.url + "/api/sessions/" + id + "/leave", { method: "POST", headers: jana.headers });
    assert.equal((await left.json()).status, "open");

    const petrJoins = await fetch(ctx.url + "/api/sessions/" + id + "/confirm", { method: "POST", headers: petr.headers });
    assert.equal(petrJoins.status, 200);

    const mine = await fetch(ctx.url + "/api/sessions?mine=true", { headers: petr.headers });
    const mineBody = await mine.json();
    assert.equal(mineBody.itemList.length, 1);
    assert.equal(mineBody.itemList[0].id, id);
  });

  test("a full seeded training cannot be joined, and only admin can reset", async () => {
    const jana = await login("jana");
    const hiit = await fetch(ctx.url + "/api/sessions/s-hiit-0", { headers: jana.headers });
    const hiitBody = await hiit.json();
    const blocked = await fetch(ctx.url + "/api/sessions/" + hiitBody.id + "/confirm", { method: "POST", headers: jana.headers });
    assert.equal(blocked.status, 409);
    assert.equal((await blocked.json()).error, "past");

    const resetDenied = await fetch(ctx.url + "/api/admin/reset", { method: "POST", headers: jana.headers });
    assert.equal(resetDenied.status, 403);

    const admin = await login("admin");
    await fetch(ctx.url + "/api/sessions", {
      method: "POST",
      headers: admin.headers,
      body: JSON.stringify({
        name: "Temporary",
        activity: "Yoga",
        trainer: "Petra Dvořáková",
        room: "Studio B",
        durationMin: 60,
        capacity: 4,
        recurrence: "none",
        date: "2. 11. 2026",
        time: "18:00",
      }),
    });
    const reset = await fetch(ctx.url + "/api/admin/reset", { method: "POST", headers: admin.headers });
    assert.equal(reset.status, 204);
    const after = await fetch(ctx.url + "/api/sessions?past=true", { headers: admin.headers });
    const names = (await after.json()).itemList.map((item) => item.name);
    assert.equal(names.includes("Temporary"), false);
    const meAfterReset = await fetch(ctx.url + "/api/auth/me", { headers: admin.headers });
    assert.equal(meAfterReset.status, 200);
  });

  test("a trainer sees named participations for their own classes", async () => {
    const petra = await login("petra");
    const yoga = await fetch(ctx.url + "/api/participations?sessionId=s-yoga-0", { headers: petra.headers });
    const yogaBody = await yoga.json();
    assert.equal(yoga.status, 200);
    assert.deepEqual(
      yogaBody.itemList.map((item) => item.user.name),
      ["Jana Nováková"],
    );

    const petr = await login("petr");
    const visible = await fetch(ctx.url + "/api/participations?sessionId=s-yoga-0", { headers: petr.headers });
    const visibleBody = await visible.json();
    assert.equal(visible.status, 200);
    assert.deepEqual(
      visibleBody.itemList.map((item) => item.user.name),
      ["Jana Nováková"],
    );
    assert.equal(Object.hasOwn(visibleBody.itemList[0], "passRemaining"), false);

    const jana = await login("jana");
    const own = await fetch(ctx.url + "/api/participations?sessionId=s-yoga-0", { headers: jana.headers });
    const ownBody = await own.json();
    assert.equal(ownBody.itemList.length, 1);
    assert.equal(ownBody.itemList[0].user.name, "Jana Nováková");

    const marek = await login("marek");
    const otherClass = await fetch(ctx.url + "/api/participations?sessionId=s-yoga-0", { headers: marek.headers });
    assert.deepEqual((await otherClass.json()).itemList, []);

    const admin = await login("admin");
    const all = await fetch(ctx.url + "/api/participations?sessionId=s-yoga-0", { headers: admin.headers });
    assert.equal((await all.json()).itemList[0].user.name, "Jana Nováková");

    const pastRemove = await fetch(ctx.url + "/api/participations/" + yogaBody.itemList[0].id, {
      method: "DELETE",
      headers: petra.headers,
    });
    assert.equal(pastRemove.status, 409);
    assert.equal((await pastRemove.json()).error, "past");

    const created = await fetch(ctx.url + "/api/sessions", {
      method: "POST",
      headers: admin.headers,
      body: JSON.stringify({
        name: "Future mobility",
        activity: "Mobility",
        trainer: "Petra Dvořáková",
        room: "Studio B",
        durationMin: 50,
        capacity: 12,
        recurrence: "none",
        start: localStamp(2, 10),
      }),
    });
    const futureId = (await created.json()).itemList[0].id;

    const joined = await fetch(ctx.url + "/api/participations", {
      method: "POST",
      headers: petr.headers,
      body: JSON.stringify({ sessionId: futureId }),
    });
    const joinedBody = await joined.json();
    assert.equal(joined.status, 201);
    assert.equal(joinedBody.user.name, "Petr Svoboda");

    const roster = await fetch(ctx.url + "/api/participations?sessionId=" + futureId, { headers: petra.headers });
    assert.equal((await roster.json()).itemList[0].id, joinedBody.id);

    const removed = await fetch(ctx.url + "/api/participations/" + joinedBody.id, { method: "DELETE", headers: petra.headers });
    assert.equal(removed.status, 204);
    const after = await fetch(ctx.url + "/api/participations?sessionId=" + futureId, { headers: petra.headers });
    assert.deepEqual((await after.json()).itemList, []);
  });

  test("guests take seats and other participants can see the roster", async () => {
    const admin = await login("admin");
    const created = await fetch(ctx.url + "/api/sessions", {
      method: "POST",
      headers: admin.headers,
      body: JSON.stringify({
        name: "Guest yoga",
        activity: "Yoga",
        trainer: "Petra Dvořáková",
        room: "Studio B",
        durationMin: 60,
        capacity: 20,
        recurrence: "none",
        start: localStamp(2),
      }),
    });
    const id = (await created.json()).itemList[0].id;
    const jana = await login("jana");
    const janaJoins = await fetch(ctx.url + "/api/sessions/" + id + "/confirm", { method: "POST", headers: jana.headers });
    assert.equal(janaJoins.status, 200);

    const petr = await login("petr");
    const before = await fetch(ctx.url + "/api/sessions/" + id, { headers: petr.headers });
    const takenBefore = (await before.json()).taken;

    const rejected = await fetch(ctx.url + "/api/sessions/" + id + "/confirm", {
      method: "POST",
      headers: petr.headers,
      body: JSON.stringify({ guestCount: 5 }),
    });
    assert.equal(rejected.status, 400);

    const joined = await fetch(ctx.url + "/api/sessions/" + id + "/confirm", {
      method: "POST",
      headers: petr.headers,
      body: JSON.stringify({ guestCount: 2 }),
    });
    const joinedBody = await joined.json();
    assert.equal(joined.status, 200);
    assert.equal(joinedBody.taken, takenBefore + 3);
    assert.equal(joinedBody.myGuestCount, 2);
    assert.equal(joinedBody.confirmedByMe, true);

    const raised = await fetch(ctx.url + "/api/sessions/" + id + "/guests", {
      method: "POST",
      headers: petr.headers,
      body: JSON.stringify({ guestCount: 4 }),
    });
    const raisedBody = await raised.json();
    assert.equal(raised.status, 200);
    assert.equal(raisedBody.myGuestCount, 4);
    assert.equal(raisedBody.taken, takenBefore + 5);

    const lowered = await fetch(ctx.url + "/api/sessions/" + id + "/guests", {
      method: "POST",
      headers: petr.headers,
      body: JSON.stringify({ guestCount: 2 }),
    });
    assert.equal((await lowered.json()).taken, takenBefore + 3);

    const shared = await fetch(ctx.url + "/api/participations?sessionId=" + id, { headers: jana.headers });
    const sharedBody = await shared.json();
    assert.deepEqual(
      sharedBody.itemList.map((item) => item.user.name).sort(),
      ["Jana Nováková", "Petr Svoboda"],
    );
    assert.equal(sharedBody.itemList.find((item) => item.user.name === "Petr Svoboda").guestCount, 2);

    const petrRoster = await fetch(ctx.url + "/api/participations?sessionId=" + id, { headers: petr.headers });
    assert.equal((await petrRoster.json()).itemList.length, 2);

    const marek = await login("marek");
    const hidden = await fetch(ctx.url + "/api/participations?sessionId=" + id, { headers: marek.headers });
    assert.deepEqual((await hidden.json()).itemList, []);

    const janaRow = sharedBody.itemList.find((item) => item.user.name === "Jana Nováková");
    const denied = await fetch(ctx.url + "/api/participations/" + janaRow.id, {
      method: "DELETE",
      headers: petr.headers,
    });
    assert.equal(denied.status, 403);

    const none = await fetch(ctx.url + "/api/sessions/" + id + "/guests", {
      method: "POST",
      headers: petr.headers,
      body: JSON.stringify({ guestCount: 0 }),
    });
    assert.equal((await none.json()).taken, takenBefore + 1);

    const one = await fetch(ctx.url + "/api/sessions/" + id + "/guests", {
      method: "POST",
      headers: petr.headers,
      body: JSON.stringify({ guestCount: 1 }),
    });
    assert.equal((await one.json()).taken, takenBefore + 2);

    const left = await fetch(ctx.url + "/api/sessions/" + id + "/leave", { method: "POST", headers: petr.headers });
    const leftBody = await left.json();
    assert.equal(left.status, 200);
    assert.equal(leftBody.taken, takenBefore);
    assert.equal(leftBody.myGuestCount, 0);

    const after = await fetch(ctx.url + "/api/participations?sessionId=" + id, { headers: petr.headers });
    assert.deepEqual(
      (await after.json()).itemList.map((item) => item.user.name),
      ["Jana Nováková"],
    );

    const tight = await fetch(ctx.url + "/api/sessions", {
      method: "POST",
      headers: admin.headers,
      body: JSON.stringify({
        name: "Tiny",
        activity: "Mobility",
        trainer: "Petra Dvořáková",
        room: "Studio B",
        durationMin: 30,
        capacity: 2,
        recurrence: "none",
        start: localStamp(3),
      }),
    });
    const tinyId = (await tight.json()).itemList[0].id;
    const crowded = await fetch(ctx.url + "/api/sessions/" + tinyId + "/confirm", {
      method: "POST",
      headers: petr.headers,
      body: JSON.stringify({ guestCount: 3 }),
    });
    assert.equal(crowded.status, 409);
    assert.equal((await crowded.json()).message, "There is not enough room for you and your guests.");
  });

  test("a repeat can cover half a year and skip one date", async () => {
    const admin = await login("admin");
    const half = await fetch(ctx.url + "/api/sessions", {
      method: "POST",
      headers: admin.headers,
      body: JSON.stringify({
        name: "Half-year yoga",
        activity: "Yoga",
        trainer: "Petra Dvořáková",
        room: "Studio B",
        durationMin: 60,
        capacity: 10,
        recurrence: "weekly",
        weekdays: [3],
        start: "2026-11-04T18:00",
        until: "2027-05-04",
      }),
    });
    const halfBody = await half.json();
    assert.equal(half.status, 201);
    assert.ok(halfBody.itemList.length > 20);
    assert.ok(halfBody.itemList.every((item) => new Date(item.start).getDay() === 3));

    const skipped = await fetch(ctx.url + "/api/sessions", {
      method: "POST",
      headers: admin.headers,
      body: JSON.stringify({
        name: "Holiday gap",
        activity: "Yoga",
        trainer: "Petra Dvořáková",
        room: "Studio B",
        durationMin: 60,
        capacity: 10,
        recurrence: "weekly",
        weekdays: [3],
        start: "2026-11-04T18:00",
        until: "2026-12-02",
        starts: ["2026-11-04T18:00", "2026-11-18T18:00", "2026-12-02T18:00"],
      }),
    });
    const skippedBody = await skipped.json();
    assert.equal(skipped.status, 201);
    const days = skippedBody.itemList.map((item) => {
      const date = new Date(item.start);
      return date.getFullYear() + "-" + (date.getMonth() + 1) + "-" + date.getDate();
    });
    assert.deepEqual(days, ["2026-11-4", "2026-11-18", "2026-12-2"]);

    const foreign = await fetch(ctx.url + "/api/sessions", {
      method: "POST",
      headers: admin.headers,
      body: JSON.stringify({
        name: "Wrong date",
        activity: "Yoga",
        trainer: "Petra Dvořáková",
        room: "Studio B",
        durationMin: 60,
        capacity: 10,
        recurrence: "weekly",
        weekdays: [3],
        start: "2026-11-04T18:00",
        until: "2026-11-18",
        starts: ["2026-11-05T18:00"],
      }),
    });
    assert.equal(foreign.status, 400);
    assert.equal((await foreign.json()).message, "One of the dates is not part of this repeat.");

    const longer = await fetch(ctx.url + "/api/sessions", {
      method: "POST",
      headers: admin.headers,
      body: JSON.stringify({
        name: "Longer yoga",
        activity: "Yoga",
        trainer: "Petra Dvořáková",
        room: "Studio B",
        durationMin: 60,
        capacity: 10,
        recurrence: "weekly",
        weekdays: [3],
        start: "2026-11-04T18:00",
        until: "2028-05-03",
      }),
    });
    const longerBody = await longer.json();
    assert.equal(longer.status, 201);
    assert.ok(longerBody.itemList.length > halfBody.itemList.length);
  });

  test("past attendance is closed for a member and open for an admin", async () => {
    const jana = await login("jana");
    const leave = await fetch(ctx.url + "/api/sessions/s-yoga-0/leave", { method: "POST", headers: jana.headers });
    assert.equal(leave.status, 409);
    assert.equal((await leave.json()).error, "past");

    const admin = await login("admin");
    const joined = await fetch(ctx.url + "/api/sessions/s-mobility-0/confirm", { method: "POST", headers: admin.headers });
    const joinedBody = await joined.json();
    assert.equal(joined.status, 200);
    assert.equal(joinedBody.confirmedByMe, true);

    const later = await fetch(ctx.url + "/api/sessions", {
      method: "POST",
      headers: admin.headers,
      body: JSON.stringify({
        name: "Far class",
        activity: "Yoga",
        trainer: "Petra Dvořáková",
        room: "Studio B",
        durationMin: 60,
        capacity: 8,
        recurrence: "none",
        start: localStamp(10),
      }),
    });
    const farId = (await later.json()).itemList[0].id;
    const upcoming = await fetch(ctx.url + "/api/sessions", { headers: jana.headers });
    const upcomingIds = (await upcoming.json()).itemList.map((item) => item.id);
    assert.equal(upcomingIds.includes(farId), true);
    assert.equal(upcomingIds.includes("s-yoga-0"), false);
    const board = await fetch(ctx.url + "/api/sessions?past=true", { headers: jana.headers });
    const ids = (await board.json()).itemList.map((item) => item.id);
    assert.equal(ids.includes(farId), true);
    assert.equal(ids.includes("s-yoga-0"), true);
  });

  test("a pass covers one visit and guests stay outside it", async () => {
    const admin = await login("admin");
    const petr = await login("petr");
    const jana = await login("jana");

    const own = await fetch(ctx.url + "/api/passes", { headers: petr.headers });
    const empty = await own.json();
    assert.equal(own.status, 200);
    assert.equal(empty.remaining, 0);
    assert.equal(empty.issued, 0);

    const usersDenied = await fetch(ctx.url + "/api/users", { headers: petr.headers });
    assert.equal(usersDenied.status, 403);
    const users = await fetch(ctx.url + "/api/users", { headers: admin.headers });
    const userNames = (await users.json()).itemList.map((person) => person.name);
    assert.equal(users.status, 200);
    assert.equal(userNames.includes("Jana Nováková"), true);

    const denied = await fetch(ctx.url + "/api/passes", {
      method: "POST",
      headers: petr.headers,
      body: JSON.stringify({ userId: petr.body.user.id }),
    });
    assert.equal(denied.status, 403);

    const peek = await fetch(ctx.url + "/api/passes/" + encodeURIComponent(jana.body.user.id), { headers: petr.headers });
    assert.equal(peek.status, 403);
    assert.equal((await peek.json()).error, "forbidden");

    const missing = await fetch(ctx.url + "/api/passes", {
      method: "POST",
      headers: admin.headers,
      body: JSON.stringify({ userId: "nobody" }),
    });
    assert.equal(missing.status, 404);

    async function makeClass(name, days) {
      const response = await fetch(ctx.url + "/api/sessions", {
        method: "POST",
        headers: admin.headers,
        body: JSON.stringify({
          name,
          activity: "Yoga",
          trainer: "Petra Dvořáková",
          room: "Studio B",
          durationMin: 60,
          capacity: 12,
          recurrence: "none",
          start: localStamp(days),
        }),
      });
      const body = await response.json();
      assert.equal(response.status, 201);
      return body.itemList[0].id;
    }

    const doorId = await makeClass("Door class", 12);
    const door = await fetch(ctx.url + "/api/sessions/" + doorId + "/confirm", {
      method: "POST",
      headers: petr.headers,
      body: JSON.stringify({ guestCount: 2 }),
    });
    const doorBody = await door.json();
    assert.equal(door.status, 200);
    assert.equal(doorBody.myPayment, "door");
    assert.equal(doorBody.myGuestCount, 2);

    const added = await fetch(ctx.url + "/api/passes", {
      method: "POST",
      headers: admin.headers,
      body: JSON.stringify({ userId: petr.body.user.id }),
    });
    const addedBody = await added.json();
    assert.equal(added.status, 200);
    assert.equal(addedBody.remaining, 10);
    assert.equal(addedBody.issued, 10);

    const passId = await makeClass("Pass class", 13);
    const paid = await fetch(ctx.url + "/api/sessions/" + passId + "/confirm", {
      method: "POST",
      headers: petr.headers,
      body: JSON.stringify({ guestCount: 2 }),
    });
    const paidBody = await paid.json();
    assert.equal(paid.status, 200);
    assert.equal(paidBody.myPayment, "pass");
    assert.equal(paidBody.myGuestCount, 2);
    const afterVisit = await (await fetch(ctx.url + "/api/passes", { headers: petr.headers })).json();
    assert.equal(afterVisit.remaining, 9);

    const left = await fetch(ctx.url + "/api/sessions/" + passId + "/leave", { method: "POST", headers: petr.headers });
    assert.equal(left.status, 200);
    const refunded = await (await fetch(ctx.url + "/api/passes", { headers: petr.headers })).json();
    assert.equal(refunded.remaining, 10);

    const doorLeft = await fetch(ctx.url + "/api/sessions/" + doorId + "/leave", { method: "POST", headers: petr.headers });
    assert.equal(doorLeft.status, 200);
    const still = await (await fetch(ctx.url + "/api/passes", { headers: petr.headers })).json();
    assert.equal(still.remaining, 10);

    const againId = await makeClass("Pass class again", 14);
    const again = await fetch(ctx.url + "/api/sessions/" + againId + "/confirm", { method: "POST", headers: petr.headers });
    assert.equal((await again.json()).myPayment, "pass");

    const roster = await fetch(ctx.url + "/api/participations?sessionId=" + encodeURIComponent(againId), { headers: admin.headers });
    const rosterBody = await roster.json();
    const petrRow = rosterBody.itemList.find((item) => item.user && item.user.id === petr.body.user.id);
    assert.equal(petrRow.passRemaining, 9);
    const memberRoster = await fetch(ctx.url + "/api/participations?sessionId=" + encodeURIComponent(againId), {
      headers: petr.headers,
    });
    const memberRow = (await memberRoster.json()).itemList[0];
    assert.equal(Object.hasOwn(memberRow, "passRemaining"), false);

    const removed = await fetch(ctx.url + "/api/participations/" + encodeURIComponent(petrRow.id), {
      method: "DELETE",
      headers: admin.headers,
    });
    assert.equal(removed.status, 204);
    const afterRemove = await (await fetch(ctx.url + "/api/passes", { headers: petr.headers })).json();
    assert.equal(afterRemove.remaining, 10);

    for (let day = 0; day < 10; day += 1) {
      const id = await makeClass("Spend " + day, 20 + day);
      const joined = await fetch(ctx.url + "/api/sessions/" + id + "/confirm", { method: "POST", headers: petr.headers });
      assert.equal((await joined.json()).myPayment, "pass");
    }
    const spent = await (await fetch(ctx.url + "/api/passes", { headers: petr.headers })).json();
    assert.equal(spent.remaining, 0);

    const overflowId = await makeClass("Overflow", 40);
    const overflow = await fetch(ctx.url + "/api/sessions/" + overflowId + "/confirm", { method: "POST", headers: petr.headers });
    assert.equal((await overflow.json()).myPayment, "door");
    const unchanged = await (await fetch(ctx.url + "/api/passes", { headers: petr.headers })).json();
    assert.equal(unchanged.remaining, 0);

    const topped = await fetch(ctx.url + "/api/passes", {
      method: "POST",
      headers: admin.headers,
      body: JSON.stringify({ userId: petr.body.user.id }),
    });
    assert.equal((await topped.json()).remaining, 10);
  });

  test("only a member can hold a pass, and an unused pack can be cancelled", async () => {
    const admin = await login("admin");
    const petr = await login("petr");
    const petra = await login("petra");
    const jana = await login("jana");

    const asMember = await fetch(ctx.url + "/api/passes", {
      method: "POST",
      headers: jana.headers,
      body: JSON.stringify({ userId: petr.body.user.id }),
    });
    assert.equal(asMember.status, 403);

    const asTrainer = await fetch(ctx.url + "/api/passes", {
      method: "POST",
      headers: petra.headers,
      body: JSON.stringify({ userId: jana.body.user.id }),
    });
    assert.equal(asTrainer.status, 200);
    assert.equal((await asTrainer.json()).remaining, 10);
    const undone = await fetch(ctx.url + "/api/passes/" + encodeURIComponent(jana.body.user.id), {
      method: "DELETE",
      headers: petra.headers,
    });
    assert.equal(undone.status, 200);
    assert.equal((await undone.json()).remaining, 0);

    const forTrainer = await fetch(ctx.url + "/api/passes", {
      method: "POST",
      headers: admin.headers,
      body: JSON.stringify({ userId: petra.body.user.id }),
    });
    assert.equal(forTrainer.status, 409);
    assert.equal((await forTrainer.json()).error, "notMember");

    const membersDenied = await fetch(ctx.url + "/api/members", { headers: jana.headers });
    assert.equal(membersDenied.status, 403);

    const added = await fetch(ctx.url + "/api/passes", {
      method: "POST",
      headers: admin.headers,
      body: JSON.stringify({ userId: petr.body.user.id }),
    });
    assert.equal((await added.json()).remaining, 10);

    const members = await fetch(ctx.url + "/api/members", { headers: petra.headers });
    const memberList = await members.json();
    assert.equal(members.status, 200);
    const petrRow = memberList.itemList.find((item) => item.id === petr.body.user.id);
    assert.equal(petrRow.remaining, 10);
    assert.equal(memberList.itemList.some((item) => item.role !== "member"), false);

    const hidden = await fetch(ctx.url + "/api/passes/" + encodeURIComponent(petr.body.user.id) + "/events", {
      headers: jana.headers,
    });
    assert.equal(hidden.status, 403);

    const opened = await fetch(ctx.url + "/api/passes/" + encodeURIComponent(petr.body.user.id) + "/events", {
      headers: petra.headers,
    });
    const openedBody = await opened.json();
    assert.equal(opened.status, 200);
    assert.equal(openedBody.itemList.length, 1);
    assert.equal(openedBody.itemList[0].type, "issue");
    assert.equal(openedBody.itemList[0].delta, 10);

    const created = await fetch(ctx.url + "/api/sessions", {
      method: "POST",
      headers: admin.headers,
      body: JSON.stringify({
        name: "Ledger class",
        activity: "Yoga",
        trainer: "Petra Dvořáková",
        room: "Studio B",
        durationMin: 60,
        capacity: 12,
        recurrence: "none",
        start: localStamp(15),
      }),
    });
    const sessionId = (await created.json()).itemList[0].id;
    const joined = await fetch(ctx.url + "/api/sessions/" + sessionId + "/confirm", {
      method: "POST",
      headers: petr.headers,
      body: JSON.stringify({ guestCount: 2 }),
    });
    assert.equal((await joined.json()).myPayment, "pass");

    const blocked = await fetch(ctx.url + "/api/passes/" + encodeURIComponent(petr.body.user.id), {
      method: "DELETE",
      headers: admin.headers,
    });
    assert.equal(blocked.status, 409);
    assert.equal((await blocked.json()).error, "passUsed");

    const used = await fetch(ctx.url + "/api/passes/" + encodeURIComponent(petr.body.user.id) + "/events", {
      headers: petr.headers,
    });
    const usedTypes = (await used.json()).itemList.map((item) => item.type);
    assert.deepEqual(usedTypes, ["use", "issue"]);
    const useEvent = (await (await fetch(ctx.url + "/api/passes/" + encodeURIComponent(petr.body.user.id) + "/events", {
      headers: petr.headers,
    })).json()).itemList[0];
    assert.equal(useEvent.sessionName, "Ledger class");
    assert.equal(useEvent.delta, -1);
    assert.equal(useEvent.remainingAfter, 9);

    const roster = await fetch(ctx.url + "/api/participations?sessionId=" + encodeURIComponent(sessionId), {
      headers: petra.headers,
    });
    const rosterRow = (await roster.json()).itemList.find((item) => item.user && item.user.id === petr.body.user.id);
    assert.equal(rosterRow.passRemaining, 9);

    const left = await fetch(ctx.url + "/api/sessions/" + sessionId + "/leave", { method: "POST", headers: petr.headers });
    assert.equal(left.status, 200);
    const cancelled = await fetch(ctx.url + "/api/passes/" + encodeURIComponent(petr.body.user.id), {
      method: "DELETE",
      headers: admin.headers,
    });
    const cancelledBody = await cancelled.json();
    assert.equal(cancelled.status, 200);
    assert.equal(cancelledBody.remaining, 0);
    assert.equal(cancelledBody.issued, 0);

    const again = await fetch(ctx.url + "/api/passes/" + encodeURIComponent(petr.body.user.id), {
      method: "DELETE",
      headers: admin.headers,
    });
    assert.equal(again.status, 409);
    assert.equal((await again.json()).error, "noPass");

    const history = await (await fetch(ctx.url + "/api/passes/" + encodeURIComponent(petr.body.user.id) + "/events", {
      headers: admin.headers,
    })).json();
    assert.deepEqual(
      history.itemList.map((item) => item.type),
      ["revoke", "refund", "use", "issue"],
    );
  });

  test("a pass bought on the training day covers that day's door visit", async () => {
    const admin = await login("admin");
    const petr = await login("petr");

    async function makeClass(name, start) {
      const created = await fetch(ctx.url + "/api/sessions", {
        method: "POST",
        headers: admin.headers,
        body: JSON.stringify({
          name,
          activity: "Yoga",
          trainer: "Petra Dvořáková",
          room: "Studio B",
          durationMin: 60,
          capacity: 12,
          recurrence: "none",
          start,
        }),
      });
      assert.equal(created.status, 201);
      return (await created.json()).itemList[0].id;
    }

    const todayId = await makeClass("Same day", localStamp(0, 20));
    const laterId = await makeClass("Next day", localStamp(1, 20));
    const todayJoin = await fetch(ctx.url + "/api/sessions/" + todayId + "/confirm", {
      method: "POST",
      headers: petr.headers,
    });
    assert.equal((await todayJoin.json()).myPayment, "door");
    const laterJoin = await fetch(ctx.url + "/api/sessions/" + laterId + "/confirm", {
      method: "POST",
      headers: petr.headers,
    });
    assert.equal((await laterJoin.json()).myPayment, "door");

    const added = await fetch(ctx.url + "/api/passes", {
      method: "POST",
      headers: admin.headers,
      body: JSON.stringify({ userId: petr.body.user.id }),
    });
    const addedBody = await added.json();
    assert.equal(added.status, 200);
    assert.equal(addedBody.remaining, 9);

    const todayRoster = await fetch(ctx.url + "/api/participations?sessionId=" + encodeURIComponent(todayId), {
      headers: admin.headers,
    });
    const todayRow = (await todayRoster.json()).itemList.find((item) => item.user && item.user.id === petr.body.user.id);
    assert.equal(todayRow.payment, "pass");

    const laterRoster = await fetch(ctx.url + "/api/participations?sessionId=" + encodeURIComponent(laterId), {
      headers: admin.headers,
    });
    const laterRow = (await laterRoster.json()).itemList.find((item) => item.user && item.user.id === petr.body.user.id);
    assert.equal(laterRow.payment, "door");

    const events = await fetch(ctx.url + "/api/passes/" + encodeURIComponent(petr.body.user.id) + "/events", {
      headers: admin.headers,
    });
    const types = (await events.json()).itemList.map((item) => item.type);
    assert.deepEqual(types, ["use", "issue"]);
  });

  test("admin deletes one training and a pass entry from it is returned", async () => {
    const admin = await login("admin");
    const petr = await login("petr");
    const trainer = await login("petra");

    const created = await fetch(ctx.url + "/api/sessions", {
      method: "POST",
      headers: admin.headers,
      body: JSON.stringify({
        name: "To delete",
        activity: "Yoga",
        trainer: "Petra Dvořáková",
        room: "Studio B",
        durationMin: 45,
        capacity: 10,
        recurrence: "weekly",
        weekdays: [new Date(localStamp(2)).getDay()],
        start: localStamp(2),
        until: dateOnly(16),
      }),
    });
    assert.equal(created.status, 201);
    const createdBody = await created.json();
    assert.ok(createdBody.itemList.length >= 2);
    const target = createdBody.itemList[0];
    const kept = createdBody.itemList[1];

    await fetch(ctx.url + "/api/passes", {
      method: "POST",
      headers: admin.headers,
      body: JSON.stringify({ userId: petr.body.user.id }),
    });
    const joined = await fetch(ctx.url + "/api/sessions/" + target.id + "/confirm", {
      method: "POST",
      headers: petr.headers,
    });
    assert.equal((await joined.json()).myPayment, "pass");

    const denied = await fetch(ctx.url + "/api/sessions/" + target.id, { method: "DELETE", headers: trainer.headers });
    assert.equal(denied.status, 403);
    const memberDenied = await fetch(ctx.url + "/api/sessions/" + target.id, { method: "DELETE", headers: petr.headers });
    assert.equal(memberDenied.status, 403);

    const removed = await fetch(ctx.url + "/api/sessions/" + target.id, { method: "DELETE", headers: admin.headers });
    assert.equal(removed.status, 204);
    const missing = await fetch(ctx.url + "/api/sessions/" + target.id, { headers: admin.headers });
    assert.equal(missing.status, 404);
    const stillThere = await fetch(ctx.url + "/api/sessions/" + kept.id, { headers: admin.headers });
    assert.equal(stillThere.status, 200);

    const pass = await fetch(ctx.url + "/api/passes/" + encodeURIComponent(petr.body.user.id), { headers: admin.headers });
    assert.equal((await pass.json()).remaining, 10);
    const events = await fetch(ctx.url + "/api/passes/" + encodeURIComponent(petr.body.user.id) + "/events", {
      headers: admin.headers,
    });
    assert.deepEqual(
      (await events.json()).itemList.map((item) => item.type),
      ["refund", "use", "issue"],
    );

    const again = await fetch(ctx.url + "/api/sessions/" + target.id, { method: "DELETE", headers: admin.headers });
    assert.equal(again.status, 404);
  });

  test("the trainer of a class cannot take a place in it", async () => {
    const admin = await login("admin");
    const petra = await login("petra");
    const marek = await login("marek");
    const created = await fetch(ctx.url + "/api/sessions", {
      method: "POST",
      headers: admin.headers,
      body: JSON.stringify({
        name: "Petra only",
        activity: "Yoga",
        trainer: "Petra Dvořáková",
        room: "Studio B",
        durationMin: 45,
        capacity: 8,
        recurrence: "none",
        start: localStamp(4, 11),
      }),
    });
    assert.equal(created.status, 201);
    const id = (await created.json()).itemList[0].id;

    const denied = await fetch(ctx.url + "/api/sessions/" + id + "/confirm", { method: "POST", headers: petra.headers });
    assert.equal(denied.status, 409);
    assert.equal((await denied.json()).error, "trainer");

    const viaList = await fetch(ctx.url + "/api/participations", {
      method: "POST",
      headers: petra.headers,
      body: JSON.stringify({ sessionId: id }),
    });
    assert.equal(viaList.status, 409);
    assert.equal((await viaList.json()).error, "trainer");

    const guests = await fetch(ctx.url + "/api/sessions/" + id + "/guests", {
      method: "POST",
      headers: petra.headers,
      body: JSON.stringify({ guestCount: 1 }),
    });
    assert.equal(guests.status, 409);
    assert.equal((await guests.json()).error, "trainer");

    const other = await fetch(ctx.url + "/api/sessions/" + id + "/confirm", { method: "POST", headers: marek.headers });
    assert.equal(other.status, 200);
    const roster = await fetch(ctx.url + "/api/participations?sessionId=" + encodeURIComponent(id), {
      headers: admin.headers,
    });
    assert.deepEqual(
      (await roster.json()).itemList.map((item) => item.user.name),
      ["Marek Novák"],
    );
  });

  test("a trainer confirms or cancels any member on their class", async () => {
    const petra = await login("petra");
    const jana = await login("jana");
    const marek = await login("marek");
    const issued = await fetch(ctx.url + "/api/passes", {
      method: "POST",
      headers: petra.headers,
      body: JSON.stringify({ userId: jana.body.user.id }),
    });
    assert.equal(issued.status, 200);
    const created = await fetch(ctx.url + "/api/sessions", {
      method: "POST",
      headers: (await login("admin")).headers,
      body: JSON.stringify({
        name: "Roster check",
        activity: "Strength",
        trainer: "Petra Dvořáková",
        room: "Studio A",
        durationMin: 45,
        capacity: 12,
        recurrence: "none",
        start: localStamp(2, 17),
      }),
    });
    const session = (await created.json()).itemList[0];
    assert.equal(created.status, 201);

    const before = await fetch(ctx.url + "/api/passes/" + encodeURIComponent(jana.body.user.id), {
      headers: petra.headers,
    });
    const beforePass = await before.json();

    const roster = await fetch(ctx.url + "/api/sessions/" + session.id + "/roster", { headers: petra.headers });
    const rosterBody = await roster.json();
    assert.equal(roster.status, 200);
    assert.equal(rosterBody.includesAllMembers, true);
    assert.equal(rosterBody.canManage, true);
    assert.deepEqual(
      rosterBody.itemList.map((item) => item.name + ":" + item.going),
      ["Jana Nováková:false", "Petr Svoboda:false"],
    );

    const confirmed = await fetch(ctx.url + "/api/sessions/" + session.id + "/attendance", {
      method: "POST",
      headers: petra.headers,
      body: JSON.stringify({ userId: jana.body.user.id, going: true }),
    });
    const confirmedBody = await confirmed.json();
    assert.equal(confirmed.status, 200);
    assert.equal(confirmedBody.taken, 1);
    assert.deepEqual(
      confirmedBody.itemList.map((item) => item.name + ":" + item.going),
      ["Jana Nováková:true", "Petr Svoboda:false"],
    );

    const charged = await fetch(ctx.url + "/api/passes/" + encodeURIComponent(jana.body.user.id), {
      headers: petra.headers,
    });
    assert.equal((await charged.json()).remaining, beforePass.remaining - 1);

    const visible = await fetch(ctx.url + "/api/sessions/" + session.id + "/roster", { headers: jana.headers });
    const visibleBody = await visible.json();
    assert.equal(visible.status, 200);
    assert.equal(visibleBody.includesAllMembers, false);
    assert.deepEqual(
      visibleBody.itemList.map((item) => item.name),
      ["Jana Nováková"],
    );

    const left = await fetch(ctx.url + "/api/sessions/" + session.id + "/attendance", {
      method: "POST",
      headers: petra.headers,
      body: JSON.stringify({ userId: jana.body.user.id, going: false }),
    });
    const leftBody = await left.json();
    assert.equal(left.status, 200);
    assert.equal(leftBody.taken, 0);
    assert.equal(leftBody.itemList.find((item) => item.userId === jana.body.user.id).going, false);

    const refunded = await fetch(ctx.url + "/api/passes/" + encodeURIComponent(jana.body.user.id), {
      headers: petra.headers,
    });
    assert.equal((await refunded.json()).remaining, beforePass.remaining);

    const hidden = await fetch(ctx.url + "/api/sessions/" + session.id + "/roster", { headers: jana.headers });
    const hiddenBody = await hidden.json();
    assert.equal(hidden.status, 200);
    assert.equal(hiddenBody.includesAllMembers, false);
    assert.equal(hiddenBody.canManage, false);
    assert.deepEqual(hiddenBody.itemList, []);

    const denied = await fetch(ctx.url + "/api/sessions/" + session.id + "/attendance", {
      method: "POST",
      headers: marek.headers,
      body: JSON.stringify({ userId: jana.body.user.id, going: true }),
    });
    assert.equal(denied.status, 403);
  });

  test("authenticated users can list trainers", async () => {
    const jana = await login("jana");
    const response = await fetch(ctx.url + "/api/trainers", { headers: jana.headers });
    const body = await response.json();
    assert.equal(response.status, 200);
    assert.deepEqual(
      body.itemList.map((trainer) => trainer.name),
      ["Adam Král", "Lena Svobodová", "Marek Novák", "Petra Dvořáková"],
    );
  });

  test("logs: a member error is readable by an admin", async () => {
    const jana = await login("jana");
    const posted = await fetch(ctx.url + "/api/logs", {
      method: "POST",
      headers: jana.headers,
      body: JSON.stringify({
        kind: "error",
        name: "  ui  ",
        message: "boom",
        stack: "stack",
        durationMs: 5,
        token: "nope",
      }),
    });
    assert.equal(posted.status, 204);
    assert.equal(await posted.text(), "");

    const admin = await login("admin");
    const list = await fetch(ctx.url + "/api/logs", { headers: admin.headers });
    const body = await list.json();
    assert.equal(list.status, 200);
    assert.equal(body.itemList.length, 1);
    const item = body.itemList[0];
    assert.equal(item.kind, "error");
    assert.equal(item.name, "ui");
    assert.equal(item.username, "jana");
    assert.equal(item.userId, "u-jana");
    assert.equal(item.message, "boom");
    assert.equal(item.stack, "stack");
    assert.equal(item.durationMs, null);
    assert.equal(typeof item.at, "string");
    assert.equal(typeof item.id, "string");
    assert.equal(Object.hasOwn(item, "token"), false);
    const stored = await ctx.db.collection("logs").findOne({ _id: item.id });
    assert.equal(stored.token, undefined);
    assert.equal(stored.username, "jana");
    assert.deepEqual(body.summary, {
      name: "session.create",
      count: 0,
      lastDurationMs: null,
      medianDurationMs: null,
    });
  });

  test("logs: a trainer cannot read and an anonymous post is rejected", async () => {
    const marek = await login("marek");
    const hidden = await fetch(ctx.url + "/api/logs", { headers: marek.headers });
    assert.equal(hidden.status, 403);
    assert.equal((await hidden.json()).error, "forbidden");

    const jana = await login("jana");
    const member = await fetch(ctx.url + "/api/logs", { headers: jana.headers });
    assert.equal(member.status, 403);
    assert.equal((await member.json()).error, "forbidden");

    const anon = await fetch(ctx.url + "/api/logs", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ kind: "error", name: "ui" }),
    });
    assert.equal(anon.status, 401);
    assert.equal((await anon.json()).error, "unauthenticated");
  });

  test("logs: an empty queue and the at index", async () => {
    const admin = await login("admin");
    const list = await fetch(ctx.url + "/api/logs", { headers: admin.headers });
    const body = await list.json();
    assert.equal(body.itemList.length, 0);
    assert.equal(body.summary.count, 0);
    assert.equal(body.summary.lastDurationMs, null);
    assert.equal(body.summary.medianDurationMs, null);
    const indexes = await ctx.db.collection("logs").indexes();
    assert.ok(indexes.some((index) => index.key && index.key.at === -1));
  });

  test("logs: demo reset empties the queue", async () => {
    const admin = await login("admin");
    const posted = await fetch(ctx.url + "/api/logs", {
      method: "POST",
      headers: admin.headers,
      body: JSON.stringify({ kind: "error", name: "ui", message: "gone" }),
    });
    assert.equal(posted.status, 204);
    const reset = await fetch(ctx.url + "/api/admin/reset", { method: "POST", headers: admin.headers });
    assert.equal(reset.status, 204);
    const list = await fetch(ctx.url + "/api/logs", { headers: admin.headers });
    assert.equal((await list.json()).itemList.length, 0);
  });

  async function postMeasure(headers, name, durationMs, extra = {}) {
    return fetch(ctx.url + "/api/logs", {
      method: "POST",
      headers,
      body: JSON.stringify({ kind: "measure", name, durationMs, ...extra }),
    });
  }

  test("logs: session.create summary is count, last, and median", async () => {
    const admin = await login("admin");
    assert.equal((await postMeasure(admin.headers, "session.create", 10)).status, 204);
    assert.equal((await postMeasure(admin.headers, "session.create", 30)).status, 204);
    assert.equal((await postMeasure(admin.headers, "session.create", 20)).status, 204);
    const odd = await (await fetch(ctx.url + "/api/logs", { headers: admin.headers })).json();
    assert.equal(odd.summary.count, 3);
    assert.equal(odd.summary.lastDurationMs, 20);
    assert.equal(odd.summary.medianDurationMs, 20);

    await ctx.db.collection("logs").deleteMany({});
    await postMeasure(admin.headers, "session.create", 10);
    await postMeasure(admin.headers, "session.create", 40);
    const even = await (await fetch(ctx.url + "/api/logs", { headers: admin.headers })).json();
    assert.equal(even.summary.count, 2);
    assert.equal(even.summary.medianDurationMs, 25);
    assert.equal(even.summary.lastDurationMs, 40);
  });

  test("logs: a trimmed name counts and a foreign measure does not", async () => {
    const admin = await login("admin");
    await postMeasure(admin.headers, "  session.create  ", 15, { message: "secret" });
    await postMeasure(admin.headers, "other", 7);
    const body = await (await fetch(ctx.url + "/api/logs", { headers: admin.headers })).json();
    assert.equal(body.summary.count, 1);
    assert.equal(body.summary.lastDurationMs, 15);
    assert.equal(body.summary.medianDurationMs, 15);
    assert.ok(body.itemList.some((item) => item.name === "other" && item.durationMs === 7));
    const kept = body.itemList.find((item) => item.name === "session.create");
    assert.equal(kept.message, null);
    assert.equal(kept.stack, null);
  });

  test("logs: a bad body stores nothing", async () => {
    const admin = await login("admin");
    const cases = [
      { kind: "nope", name: "ui" },
      { kind: "measure", name: "session.create" },
      { kind: "measure", name: "session.create", durationMs: -1 },
      { kind: "measure", name: "session.create", durationMs: "10" },
      { kind: "error", name: "ui", message: 1 },
      { kind: "error", name: 12 },
      { kind: "error", name: "   " },
    ];
    for (const body of cases) {
      const response = await fetch(ctx.url + "/api/logs", {
        method: "POST",
        headers: admin.headers,
        body: JSON.stringify(body),
      });
      assert.equal(response.status, 400, JSON.stringify(body));
      assert.equal((await response.json()).error, "invalidDtoIn");
    }
    const list = await (await fetch(ctx.url + "/api/logs", { headers: admin.headers })).json();
    assert.equal(list.itemList.length, 0);
  });

  test("logs: long text is cut and a day-long measure is clamped", async () => {
    const admin = await login("admin");
    const message = "m".repeat(501);
    const stack = "s".repeat(4001);
    const posted = await fetch(ctx.url + "/api/logs", {
      method: "POST",
      headers: admin.headers,
      body: JSON.stringify({ kind: "error", name: "window", message, stack }),
    });
    assert.equal(posted.status, 204);
    const clamped = await fetch(ctx.url + "/api/logs", {
      method: "POST",
      headers: admin.headers,
      body: JSON.stringify({ kind: "measure", name: "session.create", durationMs: 86400001, message: "nope" }),
    });
    assert.equal(clamped.status, 204);
    const body = await (await fetch(ctx.url + "/api/logs", { headers: admin.headers })).json();
    const error = body.itemList.find((item) => item.kind === "error");
    const measure = body.itemList.find((item) => item.kind === "measure");
    assert.equal(error.message.length, 500);
    assert.equal(error.stack.length, 4000);
    assert.equal(error.message, "m".repeat(500));
    assert.equal(measure.durationMs, 86400000);
    assert.equal(measure.message, null);
  });

  test("logs: the 201st write drops the oldest", async () => {
    const admin = await login("admin");
    for (let i = 0; i < 201; i += 1) {
      const response = await fetch(ctx.url + "/api/logs", {
        method: "POST",
        headers: admin.headers,
        body: JSON.stringify({ kind: "error", name: "ui", message: "m" + i }),
      });
      assert.equal(response.status, 204);
    }
    const body = await (await fetch(ctx.url + "/api/logs", { headers: admin.headers })).json();
    assert.equal(body.itemList.length, 200);
    assert.equal(body.itemList.some((item) => item.message === "m0"), false);
    assert.equal(body.itemList[0].message, "m200");
    assert.equal(body.itemList[199].message, "m1");
  });
});

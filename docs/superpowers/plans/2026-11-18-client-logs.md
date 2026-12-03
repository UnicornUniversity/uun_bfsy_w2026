# Client logs Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ukládat pády rozhraní a délku vytvoření termínu do jedné serverové fronty a ukázat je administrátorovi na `/logs`.

**Architecture:** `POST /api/logs` přijme od přihlášeného uživatele `error` nebo `measure`, `GET /api/logs` vrací nejvýš 200 záznamů a souhrn `session.create` jen administrátorovi. Klient má jeden `logReporter`, který selhání odeslání spolkne. Měření začíná při připojení `CreateModal` a odchází ve `finish`. Servisní obrazovka má boundary jen kolem vlastního panelu.

**Tech Stack:** Node `>=20`, Express `^5.1.0`, MongoDB driver `^6.16.0`, `node:test`, `mongodb-memory-server`. Klient je JSX, `type: module`, React `^19.1.0`, React Bootstrap `^2.10.10`, testy `node --test` bez prohlížeče.

**Spec:** `docs/superpowers/specs/2026-11-18-client-logs-design.md`

## Global Constraints

- Jedna kolekce `logs`, `POST /api/logs` (204) a `GET /api/logs`. `kind` je `error` nebo `measure`.
- Zapisuje každý přihlášený. Čte jen administrátor (`403` / `error: "forbidden"`, bez tokenu `401` / `error: "unauthenticated"`, špatné tělo `400` / `error: "invalidDtoIn"`).
- `userId` je `String(req.user._id)`, `username` je `req.user.username`. Tělo je nesmí přepsat. Heslo a token se neukládají.
- Server drží nejvýš 200 dokumentů, pořadí `at` sestupně, při shodě `_id` sestupně. `resetDatabase` frontu smaže. `prepareDatabase` založí index na `at`.
- `message` se ořízne na 500, `stack` na 4000, bez výpustky. `durationMs` nad 86 400 000 se uloží jako 86 400 000.
- Medián sudého počtu je `Math.round` průměru dvou prostředních. Prázdný souhrn má `count: 0` a obě délky `null`.
- Toast, validace a selhání API se nelogují. Odeslání logu, které selže, neukáže toast a nezaloží další log.
- Zapomenuté heslo se nedělá. `client_ux`, `client_bootstrap` a `client_uu5` se nemění. Nová závislost se nepřidává. `npm install`, `npm ci` a `npm update` se nespouští.
- Commit krok spusť jen když `git rev-parse --is-inside-work-tree` vypíše `true`. Jinak krok přeskoč.

## Soubory

```
trainings/server/dao/log-dao.js
trainings/server/abl/log/append-abl.js
trainings/server/abl/log/list-abl.js
trainings/server/abl/log/summary.js
trainings/server/controllers/log-controller.js
trainings/server/app.js                          mount /api/logs
trainings/server/seed.js                         deleteAll + index
trainings/server/test/api.test.js                testy logs:
trainings/client_uxB/src/api.js                  postLog, listLogs
trainings/client_uxB/src/log/report.js
trainings/client_uxB/src/log/format-duration.js
trainings/client_uxB/src/log/crash-panel.jsx
trainings/client_uxB/src/log/use-log-list.js
trainings/client_uxB/src/log/view.jsx
trainings/client_uxB/src/log/list.jsx
trainings/client_uxB/src/main.jsx                window listenery
trainings/client_uxB/src/auth/provider.jsx       setToken
trainings/client_uxB/src/app.jsx                 cesta /logs
trainings/client_uxB/src/session/list.jsx
trainings/client_uxB/src/session/list/view.jsx
trainings/client_uxB/src/session/list/toolbar.jsx
trainings/client_uxB/src/session/list/create-modal.jsx
trainings/client_uxB/src/i18n.jsx
trainings/client_uxB/test/logs.test.js
```

`summary.js` je čistá funkce mediánu. `report.js` nezná React. `crash-panel.jsx` je jediná boundary. `use-log-list.js` drží stav načtení, `list.jsx` jen složí provider a `View`.

---

### Task 1: Zápis a čtení logu

**Files:**
- Create: `trainings/server/dao/log-dao.js`
- Create: `trainings/server/abl/log/append-abl.js`
- Create: `trainings/server/abl/log/list-abl.js`
- Create: `trainings/server/controllers/log-controller.js`
- Modify: `trainings/server/app.js`
- Modify: `trainings/server/seed.js`
- Test: `trainings/server/test/api.test.js`

**Interfaces:**
- Consumes: `assertAdmin` z `trainings/server/abl/access.js`, `authenticate`, `resetDatabase(db)`, `prepareDatabase(db)`.
- Produces: `logDao.insert(db, entry)`, `logDao.list(db)`, `logDao.deleteAll(db)`. `appendAbl(db, user, body)` vrací `Promise`, při chybě hází `AppError`. `listAbl(db, user)` vrací `{ itemList, summary }`. V tomhle úkolu je `summary` vždy `{ name: "session.create", count: 0, lastDurationMs: null, medianDurationMs: null }`. Cesty `POST /api/logs` a `GET /api/logs`.

- [ ] **Step 1: Write the failing test**

Na konec `describe` v `trainings/server/test/api.test.js` přidej:

```js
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
```

- [ ] **Step 2: Run test to verify it fails**

Run z `trainings/server`: `node --test --test-name-pattern "logs:" test/api.test.js`

Expected: FAIL, `POST /api/logs` není nalezené (404) nebo modul chybí.

- [ ] **Step 3: Write minimal implementation**

`trainings/server/dao/log-dao.js`:

```js
function collection(db) {
  return db.collection("logs");
}

let sequence = 0;

function newId() {
  sequence += 1;
  return "lg-" + String(Date.now()).padStart(16, "0") + "-" + String(sequence).padStart(8, "0");
}

async function insert(db, entry) {
  const doc = { _id: newId(), ...entry };
  await collection(db).insertOne(doc);
  return doc;
}

function list(db) {
  return collection(db).find({}).sort({ at: -1, _id: -1 }).toArray();
}

function deleteAll(db) {
  return collection(db).deleteMany({});
}

module.exports = { insert, list, deleteAll };
```

`trainings/server/abl/log/append-abl.js` v tomhle úkolu ještě neořezává a neodmítá špatnou délku. To dělá úkol 3. Teď uloží platný druh a jméno:

```js
const { AppError } = require("../../errors");
const logDao = require("../../dao/log-dao");

async function appendAbl(db, user, body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new AppError(400, "invalidDtoIn", "Body must be a JSON object.");
  }
  if (body.kind !== "error" && body.kind !== "measure") {
    throw new AppError(400, "invalidDtoIn", "Log kind must be error or measure.");
  }
  if (typeof body.name !== "string") {
    throw new AppError(400, "invalidDtoIn", "Log name must be 1 to 80 characters.");
  }
  const name = body.name.trim();
  if (name.length < 1 || name.length > 80) {
    throw new AppError(400, "invalidDtoIn", "Log name must be 1 to 80 characters.");
  }
  const errorText = body.kind === "error";
  await logDao.insert(db, {
    at: new Date().toISOString(),
    kind: body.kind,
    name,
    userId: String(user._id),
    username: user.username,
    message: errorText && typeof body.message === "string" ? body.message : null,
    stack: errorText && typeof body.stack === "string" ? body.stack : null,
    durationMs: !errorText && Number.isInteger(body.durationMs) ? body.durationMs : null,
  });
}

module.exports = appendAbl;
```

`trainings/server/abl/log/list-abl.js`:

```js
const { assertAdmin } = require("../access");
const logDao = require("../../dao/log-dao");

function toItem(doc) {
  return {
    id: doc._id,
    at: doc.at,
    kind: doc.kind,
    name: doc.name,
    userId: doc.userId,
    username: doc.username,
    message: doc.message,
    stack: doc.stack,
    durationMs: doc.durationMs,
  };
}

async function listAbl(db, user) {
  assertAdmin(user);
  const docs = await logDao.list(db);
  return {
    itemList: docs.map(toItem),
    summary: {
      name: "session.create",
      count: 0,
      lastDurationMs: null,
      medianDurationMs: null,
    },
  };
}

module.exports = listAbl;
```

`trainings/server/controllers/log-controller.js`:

```js
const express = require("express");
const authenticate = require("../middleware/authenticate");
const appendAbl = require("../abl/log/append-abl");
const listAbl = require("../abl/log/list-abl");

const router = express.Router();

router.use(authenticate);

router.post("/", async (req, res) => {
  await appendAbl(req.app.locals.db, req.user, req.body || {});
  res.status(204).end();
});

router.get("/", async (req, res) => {
  res.json(await listAbl(req.app.locals.db, req.user));
});

module.exports = router;
```

V `trainings/server/app.js` přidej require vedle `settingsController` a `app.use` vedle `/api/settings`:

```js
const logController = require("./controllers/log-controller");
```

```js
app.use("/api/logs", logController);
```

V `trainings/server/seed.js` nahoru přidej `const logDao = require("./dao/log-dao");`. První příkaz v `resetDatabase` je `await logDao.deleteAll(db);`. Do `prepareDatabase` před počítání uživatelů přidej `await db.collection("logs").createIndex({ at: -1 });`.

- [ ] **Step 4: Run test to verify it passes**

Run z `trainings/server`: `node --test --test-name-pattern "logs:" test/api.test.js`

Expected: PASS, 4 testy.

- [ ] **Step 5: Commit**

```bash
git rev-parse --is-inside-work-tree
git add trainings/server/dao/log-dao.js trainings/server/abl/log/append-abl.js trainings/server/abl/log/list-abl.js trainings/server/controllers/log-controller.js trainings/server/app.js trainings/server/seed.js trainings/server/test/api.test.js
git commit -m "$(cat <<'EOF'
feat: store a client log and let an admin read it

EOF
)"
```

---

### Task 2: Souhrn session.create

**Files:**
- Create: `trainings/server/abl/log/summary.js`
- Modify: `trainings/server/abl/log/list-abl.js`
- Test: `trainings/server/test/api.test.js`

**Interfaces:**
- Consumes: `logDao.list(db)` a `toItem` z úkolu 1. Dokument má `kind`, `name`, `at`, `_id`, `durationMs`.
- Produces: `summarize(docs)` vrací `{ name: "session.create", count, lastDurationMs, medianDurationMs }`. `listAbl` ho použije na dokumenty z `logDao.list`.

- [ ] **Step 1: Write the failing test**

Na konec stejného `describe` přidej:

```js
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
```

- [ ] **Step 2: Run test to verify it fails**

Run z `trainings/server`: `node --test --test-name-pattern "logs: session.create|logs: a trimmed" test/api.test.js`

Expected: FAIL, `count` je `0`, protože `listAbl` vrací pevný souhrn.

- [ ] **Step 3: Write minimal implementation**

`trainings/server/abl/log/summary.js`:

```js
function byNewest(a, b) {
  if (a.at !== b.at) return a.at < b.at ? 1 : -1;
  if (a._id !== b._id) return a._id < b._id ? 1 : -1;
  return 0;
}

function median(values) {
  const sorted = values.slice().sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) return sorted[mid];
  return Math.round((sorted[mid - 1] + sorted[mid]) / 2);
}

function summarize(docs) {
  const measures = docs.filter((doc) => doc.kind === "measure" && doc.name === "session.create").sort(byNewest);
  if (measures.length === 0) {
    return { name: "session.create", count: 0, lastDurationMs: null, medianDurationMs: null };
  }
  return {
    name: "session.create",
    count: measures.length,
    lastDurationMs: measures[0].durationMs,
    medianDurationMs: median(measures.map((doc) => doc.durationMs)),
  };
}

module.exports = { summarize };
```

V `list-abl.js` nahraď pevný objekt `summary` voláním. Import: `const { summarize } = require("./summary");`. Návrat:

```js
  return {
    itemList: docs.map(toItem),
    summary: summarize(docs),
  };
```

- [ ] **Step 4: Run test to verify it passes**

Run z `trainings/server`: `node --test --test-name-pattern "logs:" test/api.test.js`

Expected: PASS, včetně testů z úkolu 1.

- [ ] **Step 5: Commit**

```bash
git add trainings/server/abl/log/summary.js trainings/server/abl/log/list-abl.js trainings/server/test/api.test.js
git commit -m "$(cat <<'EOF'
feat: summarize how long creating a training took

EOF
)"
```

---

### Task 3: Odmítnutí a ořez těla

**Files:**
- Modify: `trainings/server/abl/log/append-abl.js`
- Test: `trainings/server/test/api.test.js`

**Interfaces:**
- Consumes: `logDao.insert` z úkolu 1.
- Produces: stejné `appendAbl(db, user, body)`. Špatné tělo hází `AppError(400, "invalidDtoIn", ...)` a nic neuloží. Úspěch uloží oříznuté pole.

- [ ] **Step 1: Write the failing test**

Na konec `describe` přidej:

```js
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
```

- [ ] **Step 2: Run test to verify it fails**

Run z `trainings/server`: `node --test --test-name-pattern "logs: a bad body|logs: long text" test/api.test.js`

Expected: FAIL. Chybějící `durationMs` dnes vrátí 204 a uloží `null`. Délka 501 zůstane 501. `86400001` se uloží beze změny.

- [ ] **Step 3: Write minimal implementation**

Nahraď celý `trainings/server/abl/log/append-abl.js`:

```js
const { AppError } = require("../../errors");
const logDao = require("../../dao/log-dao");

const DAY_MS = 86400000;

function invalid(message) {
  throw new AppError(400, "invalidDtoIn", message);
}

function requireName(value) {
  if (typeof value !== "string") invalid("Log name must be 1 to 80 characters.");
  const name = value.trim();
  if (name.length < 1 || name.length > 80) invalid("Log name must be 1 to 80 characters.");
  return name;
}

function optionalText(value, max, message) {
  if (value == null) return null;
  if (typeof value !== "string") invalid(message);
  return value.slice(0, max);
}

function accept(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) invalid("Body must be a JSON object.");
  if (body.kind !== "error" && body.kind !== "measure") invalid("Log kind must be error or measure.");
  const name = requireName(body.name);
  if (body.kind === "error") {
    return {
      kind: "error",
      name,
      message: optionalText(body.message, 500, "Log message must be text."),
      stack: optionalText(body.stack, 4000, "Log stack must be text."),
      durationMs: null,
    };
  }
  if (typeof body.durationMs !== "number" || !Number.isInteger(body.durationMs) || body.durationMs < 0) {
    invalid("Measurement duration must be a whole number from 0.");
  }
  return {
    kind: "measure",
    name,
    message: null,
    stack: null,
    durationMs: Math.min(body.durationMs, DAY_MS),
  };
}

async function appendAbl(db, user, body) {
  const accepted = accept(body);
  await logDao.insert(db, {
    at: new Date().toISOString(),
    userId: String(user._id),
    username: user.username,
    ...accepted,
  });
}

module.exports = appendAbl;
```

- [ ] **Step 4: Run test to verify it passes**

Run z `trainings/server`: `node --test --test-name-pattern "logs:" test/api.test.js`

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add trainings/server/abl/log/append-abl.js trainings/server/test/api.test.js
git commit -m "$(cat <<'EOF'
fix: reject a log body that cannot be stored

EOF
)"
```

---

### Task 4: Strop 200

**Files:**
- Modify: `trainings/server/dao/log-dao.js`
- Test: `trainings/server/test/api.test.js`

**Interfaces:**
- Consumes: `insert` z úkolu 1. `_id` z `newId` roste v rámci procesu, takže při stejném `at` je starší menší `_id`.
- Produces: `insert` po vložení nechá nejvýš 200 dokumentů.

- [ ] **Step 1: Write the failing test**

Na konec `describe` přidej:

```js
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
```

- [ ] **Step 2: Run test to verify it fails**

Run z `trainings/server`: `node --test --test-name-pattern "logs: the 201st" test/api.test.js`

Expected: FAIL, `itemList.length` je 201.

- [ ] **Step 3: Write minimal implementation**

V `log-dao.js` nahraď `insert`:

```js
async function insert(db, entry) {
  const doc = { _id: newId(), ...entry };
  await collection(db).insertOne(doc);
  const stale = await collection(db)
    .find({}, { projection: { _id: 1 } })
    .sort({ at: -1, _id: -1 })
    .skip(200)
    .toArray();
  if (stale.length > 0) {
    await collection(db).deleteMany({ _id: { $in: stale.map((row) => row._id) } });
  }
  return doc;
}
```

- [ ] **Step 4: Run test to verify it passes**

Run z `trainings/server`: `node --test --test-name-pattern "logs:" test/api.test.js`

Expected: PASS. Test se 201 zápisy může trvat desítky sekund. Celý `test/api.test.js` nespouštěj, dokud neprojde filtr `logs:`.

- [ ] **Step 5: Commit**

```bash
git add trainings/server/dao/log-dao.js trainings/server/test/api.test.js
git commit -m "$(cat <<'EOF'
feat: keep only the newest 200 client logs

EOF
)"
```

---

### Task 5: Odesílač a formát délky

**Files:**
- Create: `trainings/client_uxB/src/log/report.js`
- Create: `trainings/client_uxB/src/log/format-duration.js`
- Create: `trainings/client_uxB/src/api.js` se jen rozšíří v úkolu 6. Tady `createReporter` dostane `post` zvenku.
- Test: `trainings/client_uxB/test/logs.test.js`

**Interfaces:**
- Consumes: nic ze serveru.
- Produces: `createReporter(post)` vrací `{ setToken(token), report(entry) }`. `report` vrací `Promise<boolean>` a nikdy nehází. `formatDuration(ms, locale)` vrací string. `logReporter` se přidá v úkolu 6, až bude `postLog`.

- [ ] **Step 1: Write the failing test**

Vytvoř `trainings/client_uxB/test/logs.test.js`:

```js
import assert from "node:assert/strict";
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
```

- [ ] **Step 2: Run test to verify it fails**

Run z `trainings/client_uxB`: `node --test test/logs.test.js`

Expected: FAIL, `Cannot find module`.

- [ ] **Step 3: Write minimal implementation**

`trainings/client_uxB/src/log/format-duration.js`:

```js
export function formatDuration(ms, locale) {
  if (ms < 1000) return ms + " ms";
  const seconds = ms / 1000;
  return (
    seconds.toLocaleString(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + " s"
  );
}
```

`trainings/client_uxB/src/log/report.js`:

```js
export function createReporter(post) {
  let token = null;
  return {
    setToken(next) {
      token = next || null;
    },
    async report(entry) {
      if (!token) return false;
      try {
        await post(token, entry);
        return true;
      } catch {
        return false;
      }
    },
  };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run z `trainings/client_uxB`: `node --test test/logs.test.js`

Expected: PASS. Když `cs` vrátí `1.0 s` místo `1,0 s`, Node v tom prostředí nemá locale `cs`. Test nezeslabuj. Prostředí projektu je Node `>=20` s plným ICU.

- [ ] **Step 5: Commit**

```bash
git add trainings/client_uxB/src/log/format-duration.js trainings/client_uxB/src/log/report.js trainings/client_uxB/test/logs.test.js
git commit -m "$(cat <<'EOF'
feat: report a client log without throwing

EOF
)"
```

---

### Task 6: Token a chyby mimo React

**Files:**
- Modify: `trainings/client_uxB/src/api.js`
- Modify: `trainings/client_uxB/src/log/report.js`
- Modify: `trainings/client_uxB/src/auth/provider.jsx`
- Modify: `trainings/client_uxB/src/main.jsx`
- Test: `trainings/client_uxB/test/logs.test.js`

**Interfaces:**
- Consumes: `createReporter(post)` z úkolu 5, `request` v `api.js`, session `{ token, user }` v `AuthProvider`.
- Produces: `postLog(token, body)`, `listLogs(token)`, export `logReporter` s `setToken` a `report`. `main.jsx` poslouchá `error` a `unhandledrejection` ještě před `createRoot`.

- [ ] **Step 1: Write the failing test**

Do `trainings/client_uxB/test/logs.test.js` přidej import `readFileSync` a test:

```js
import { readFileSync } from "node:fs";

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
  assert.ok(main.indexOf('addEventListener("error"') < main.indexOf("createRoot"));
});
```

- [ ] **Step 2: Run test to verify it fails**

Run z `trainings/client_uxB`: `node --test --test-name-pattern "signed-in token" test/logs.test.js`

Expected: FAIL, v `api.js` chybí `postLog`.

- [ ] **Step 3: Write minimal implementation**

Na konec `trainings/client_uxB/src/api.js`:

```js
export function postLog(token, body) {
  return request("/api/logs", { method: "POST", token, body });
}

export function listLogs(token) {
  return request("/api/logs", { token });
}
```

Na konec `trainings/client_uxB/src/log/report.js`:

```js
import { postLog } from "../api.js";

export const logReporter = createReporter(postLog);
```

`import` musí být první příkaz souboru. Přesuň ho nad `export function createReporter`. `export const logReporter` nech až za funkcí.

V `AuthProvider` importuj `logReporter` a přidej efekt vedle stávajícího `api.me`:

```js
import { logReporter } from "../log/report.js";
```

```js
  useEffect(() => {
    logReporter.setToken(session ? session.token : null);
  }, [session]);
```

`trainings/client_uxB/src/main.jsx` před `createRoot` (registrace service workeru může zůstat nad tím):

```js
import { logReporter } from "./log/report.js";

function reportWindow(error, fallback) {
  if (error instanceof Error) {
    const entry = { kind: "error", name: "window", message: error.message };
    if (typeof error.stack === "string") entry.stack = error.stack;
    void logReporter.report(entry);
    return;
  }
  if (fallback == null) return;
  void logReporter.report({ kind: "error", name: "window", message: String(fallback) });
}

window.addEventListener("error", (event) => {
  reportWindow(event.error, event.message);
});

window.addEventListener("unhandledrejection", (event) => {
  if (event.reason instanceof Error) reportWindow(event.reason);
  else reportWindow(null, event.reason);
});
```

- [ ] **Step 4: Run test to verify it passes**

Run z `trainings/client_uxB`: `node --test test/logs.test.js`

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add trainings/client_uxB/src/api.js trainings/client_uxB/src/log/report.js trainings/client_uxB/src/auth/provider.jsx trainings/client_uxB/src/main.jsx trainings/client_uxB/test/logs.test.js
git commit -m "$(cat <<'EOF'
feat: send window errors with the signed-in token

EOF
)"
```

---

### Task 7: Délka vytvoření termínu

**Files:**
- Modify: `trainings/client_uxB/src/session/list/create-modal.jsx`
- Test: `trainings/client_uxB/test/logs.test.js`

**Interfaces:**
- Consumes: `logReporter.report(entry)` z úkolu 6. Token už drží reporter. `CreateModal` má prop `onCreated(count)`.
- Produces: `function finish(count)` v `CreateModal`. Není `async`. Tři úspěšné cesty volají ji a `onCreated` přímo nevolají.

- [ ] **Step 1: Write the failing test**

Do `test/logs.test.js` přidej:

```js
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
```

`function finish(count)` obsahuje řetězec `finish(count)`, proto jsou výskyty `finish(count)` dva: definice a volání z `onSubmit`. `finish(keptItems.length)` jsou volání z přenosu rozvrhu a ze šablony týdne.

- [ ] **Step 2: Run test to verify it fails**

Run z `trainings/client_uxB`: `node --test --test-name-pattern "creating a training" test/logs.test.js`

Expected: FAIL, `function finish(count)` v souboru není.

- [ ] **Step 3: Write minimal implementation**

V `create-modal.jsx` přidej import `import { logReporter } from "../../log/report.js";`.

Vedle ostatních refů:

```js
  const startedAt = useRef(Date.now());
```

Před `onSubmit` přidej:

```js
  function finish(count) {
    void logReporter.report({
      kind: "measure",
      name: "session.create",
      durationMs: Math.max(0, Date.now() - startedAt.current),
    });
    onCreated(count);
  }
```

Nahraď `onCreated(keptItems.length)` v `planCarry` a v `onTemplateSubmit` za `finish(keptItems.length)`. Nahraď `onCreated(count)` v `onSubmit` za `finish(count)`. `onClick={onHide}` u zrušení neměň. Validační `return` a `catch` nechávají formulář otevřený a `finish` nevolají.

- [ ] **Step 4: Run test to verify it passes**

Run z `trainings/client_uxB`: `node --test test/logs.test.js`

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add trainings/client_uxB/src/session/list/create-modal.jsx trainings/client_uxB/test/logs.test.js
git commit -m "$(cat <<'EOF'
feat: measure how long creating a training takes

EOF
)"
```

---

### Task 8: Servisní obrazovka

**Files:**
- Create: `trainings/client_uxB/src/log/crash-panel.jsx`
- Create: `trainings/client_uxB/src/log/use-log-list.js`
- Create: `trainings/client_uxB/src/log/view.jsx`
- Create: `trainings/client_uxB/src/log/list.jsx`
- Modify: `trainings/client_uxB/src/app.jsx`
- Modify: `trainings/client_uxB/src/session/list.jsx`
- Modify: `trainings/client_uxB/src/session/list/view.jsx`
- Modify: `trainings/client_uxB/src/session/list/toolbar.jsx`
- Modify: `trainings/client_uxB/src/i18n.jsx`
- Test: `trainings/client_uxB/test/logs.test.js`

**Interfaces:**
- Consumes: `listLogs(token)`, `logReporter.report`, `formatDuration(ms, locale)`, `AsyncRegion`, `beginReload` / `finishReload` / `failReload`, `AppNavbar`.
- Produces: `LogList({ onBack })`. `SessionList` a `View` přijmou `onOpenLogs`. Toolbar pro `role === "admin"` vykreslí `t("logs.open")` hned za tlačítkem členů. `Shell` pustí `/logs` jen když `session.user.role === "admin"`.

- [ ] **Step 1: Write the failing test**

Do `test/logs.test.js` přidej:

```js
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
```

Každý klíč je v `i18n.jsx` dvakrát: en a cs.

- [ ] **Step 2: Run test to verify it fails**

Run z `trainings/client_uxB`: `node --test --test-name-pattern "logs screen" test/logs.test.js`

Expected: FAIL, `crash-panel.jsx` neexistuje.

- [ ] **Step 3: Write minimal implementation**

Do obou slovníků v `i18n.jsx` vlož hned za řádek `settings.open` stejné klíče. Anglicky:

```js
    "logs.open": "Logs",
    "logs.back": "Back to the board",
    "logs.loading": "Loading logs.",
    "logs.crash": "Break this panel",
    "logs.crashed": "The error was written to the log.",
    "logs.notWritten": "The error was not written.",
    "logs.again": "Try again",
    "logs.summary": "Creating a training",
    "logs.count": "Count",
    "logs.last": "Last",
    "logs.median": "Median",
    "logs.emptyMeasure": "No measurement yet.",
    "logs.errors": "Errors",
    "logs.measures": "Measurements",
    "logs.emptyErrors": "No errors.",
    "logs.emptyMeasures": "No measurements.",
    "logs.stack": "Stack",
```

Česky:

```js
    "logs.open": "Logy",
    "logs.back": "Zpět na rozvrh",
    "logs.loading": "Načítám logy.",
    "logs.crash": "Shodit tento panel",
    "logs.crashed": "Chyba se zapsala do logu.",
    "logs.notWritten": "Chyba se nezapsala.",
    "logs.again": "Znovu",
    "logs.summary": "Vytvoření termínu",
    "logs.count": "Počet",
    "logs.last": "Poslední",
    "logs.median": "Medián",
    "logs.emptyMeasure": "Zatím žádné měření.",
    "logs.errors": "Chyby",
    "logs.measures": "Měření",
    "logs.emptyErrors": "Žádné chyby.",
    "logs.emptyMeasures": "Žádná měření.",
    "logs.stack": "Stack",
```

`trainings/client_uxB/src/log/use-log-list.js`:

```js
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { listLogs } from "../api.js";
import { useAuth } from "../auth/use-auth.js";
import { beginReload, failReload, finishReload } from "../ui/async-view.js";

export const LogListContext = createContext(null);

export function useLogList() {
  const value = useContext(LogListContext);
  if (!value) throw new Error("useLogList must be used inside LogList.");
  return value;
}

export function useLogListState() {
  const { session, clear } = useAuth();
  const token = session && session.token;
  const [snapshot, setSnapshot] = useState({ state: "pending", data: null, error: null });

  const reload = useCallback(async () => {
    if (!token) return;
    setSnapshot((current) => beginReload(current));
    try {
      setSnapshot(finishReload(await listLogs(token)));
    } catch (error) {
      if (error.status === 401) {
        clear();
        return;
      }
      setSnapshot((current) => failReload(current, error));
    }
  }, [token, clear]);

  useEffect(() => {
    reload();
  }, [reload]);

  const handlerMap = useMemo(() => ({ reload }), [reload]);
  return { state: snapshot.state, data: snapshot.data, error: snapshot.error, handlerMap };
}
```

`trainings/client_uxB/src/log/crash-panel.jsx`:

```jsx
import { Component, useState } from "react";
import { Button } from "react-bootstrap";
import { useI18n } from "../i18n.jsx";
import { logReporter } from "./report.js";

function CrashBody() {
  const { t } = useI18n();
  const [armed, setArmed] = useState(false);
  if (armed) throw new Error("The log panel crashed on purpose.");
  return (
    <Button type="button" variant="outline-danger" onClick={() => setArmed(true)}>
      {t("logs.crash")}
    </Button>
  );
}

function Fallback({ written, onReset }) {
  const { t } = useI18n();
  const key = written == null ? "logs.loading" : written ? "logs.crashed" : "logs.notWritten";
  return (
    <div>
      <p>{t(key)}</p>
      <Button type="button" variant="outline-secondary" onClick={onReset}>
        {t("logs.again")}
      </Button>
    </div>
  );
}

class PanelBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null, written: null };
    this.reset = this.reset.bind(this);
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error) {
    const entry = { kind: "error", name: "ui", message: error.message };
    if (typeof error.stack === "string") entry.stack = error.stack;
    logReporter.report(entry).then((written) => {
      this.setState({ written });
      if (written && this.props.onLogged) this.props.onLogged();
    });
  }

  reset() {
    this.setState({ error: null, written: null });
  }

  render() {
    if (this.state.error) return <Fallback written={this.state.written} onReset={this.reset} />;
    return this.props.children;
  }
}

export function CrashPanel({ onLogged }) {
  return (
    <PanelBoundary onLogged={onLogged}>
      <CrashBody />
    </PanelBoundary>
  );
}
```

Dokud `report` nedoběhne, `written` je `null` a fallback ukazuje `logs.loading`, ne větu o úspěchu. Po resetu se `CrashBody` připojí znovu s `armed === false`, protože při fallbacku nebyl vykreslený.

`trainings/client_uxB/src/log/view.jsx`:

```jsx
import { Button } from "react-bootstrap";
import { useAuth } from "../auth/use-auth.js";
import { formatDuration } from "./format-duration.js";
import { useI18n } from "../i18n.jsx";
import { AppNavbar } from "../ui/navbar.jsx";
import { AsyncRegion } from "../ui/async-region.jsx";
import { ReloadButton } from "../ui/reload-button.jsx";
import { CrashPanel } from "./crash-panel.jsx";
import { useLogList } from "./use-log-list.js";

function stamp(iso, locale) {
  return new Date(iso).toLocaleString(locale);
}

function Rows({ items, locale, renderExtra }) {
  const { t } = useI18n();
  if (items.length === 0) return null;
  return items.map((item) => (
    <article key={item.id} className="border-top py-2">
      <p className="mb-1">
        {stamp(item.at, locale)} · {item.username} · {item.name}
      </p>
      {renderExtra(item, t, locale)}
    </article>
  ));
}

export function View({ onBack }) {
  const { session } = useAuth();
  const { locale, t } = useI18n();
  const { state, data, error, handlerMap } = useLogList();
  const items = data && data.itemList ? data.itemList : [];
  const summary = data && data.summary;
  const errors = items.filter((item) => item.kind === "error");
  const measures = items.filter((item) => item.kind === "measure");
  const role = session.user.role;
  const roleKey = role === "admin" || role === "trainer" ? "role." + role : "role.member";
  const identity = (
    <div>
      {session.user.name}
      <span> · {t(roleKey)}</span>
    </div>
  );
  const toolbar = (
    <>
      <Button type="button" variant="outline-secondary" onClick={onBack}>
        {t("logs.back")}
      </Button>
      <ReloadButton state={state} hasData={data != null} onReload={() => handlerMap.reload()} />
    </>
  );

  return (
    <>
      <AppNavbar identity={identity} toolbar={toolbar} />
      <main className="uxb-page">
        <div className="container uxb-shell py-3">
          <CrashPanel onLogged={() => handlerMap.reload()} />
          <AsyncRegion
            state={state}
            data={data}
            error={error}
            pendingLabel={t("logs.loading")}
            onReload={handlerMap.reload}
          >
            <h2 className="h5 mt-3">{t("logs.summary")}</h2>
            {summary && summary.count === 0 ? (
              <p>{t("logs.emptyMeasure")}</p>
            ) : (
              <p>
                {t("logs.count")}: {summary.count}
                {" · "}
                {t("logs.last")}: {formatDuration(summary.lastDurationMs, locale)}
                {" · "}
                {t("logs.median")}: {formatDuration(summary.medianDurationMs, locale)}
              </p>
            )}
            <h2 className="h5">{t("logs.errors")}</h2>
            {errors.length === 0 ? <p>{t("logs.emptyErrors")}</p> : null}
            <Rows
              items={errors}
              locale={locale}
              renderExtra={(item, translate) => (
                <>
                  {item.message ? <p className="mb-1">{item.message}</p> : null}
                  {item.stack ? (
                    <details>
                      <summary>{translate("logs.stack")}</summary>
                      <pre className="mb-0">{item.stack}</pre>
                    </details>
                  ) : null}
                </>
              )}
            />
            <h2 className="h5 mt-3">{t("logs.measures")}</h2>
            {measures.length === 0 ? <p>{t("logs.emptyMeasures")}</p> : null}
            <Rows
              items={measures}
              locale={locale}
              renderExtra={(item, translate, loc) => <p className="mb-0">{formatDuration(item.durationMs, loc)}</p>}
            />
          </AsyncRegion>
        </div>
      </main>
    </>
  );
}
```

`trainings/client_uxB/src/log/list.jsx`:

```jsx
import { LogListContext, useLogListState } from "./use-log-list.js";
import { View } from "./view.jsx";

export function LogList({ onBack }) {
  const value = useLogListState();
  return (
    <LogListContext.Provider value={value}>
      <View onBack={onBack} />
    </LogListContext.Provider>
  );
}
```

V `session/list.jsx` předej `onOpenLogs` do `View`. V `view.jsx` ho přidej do props a do `Toolbar`. V `toolbar.jsx` přidej prop a hned za tlačítko členů:

```jsx
      {role === "admin" ? (
        <Button type="button" variant="outline-secondary" onClick={onOpenLogs}>
          {t("logs.open")}
        </Button>
      ) : null}
```

V `app.jsx` importuj `LogList`. V `Shell`:

```jsx
  const admin = session && session.user.role === "admin";
```

Do efektu, který vrací nestaff z `/members`, přidej:

```jsx
    if (session && path === "/logs" && !admin) go("/");
```

a `admin` do závislostí. V renderu, mezi větví `/members` a `return <SessionList>`:

```jsx
  if (path === "/logs" && admin) return <LogList onBack={() => go("/")} />;
  return (
    <SessionList onOpenMembers={() => go("/members")} onOpenLogs={() => go("/logs")} />
  );
```

`console.log(session)` v `Shell` nemaž. Není součást tohohle úkolu.

- [ ] **Step 4: Run test to verify it passes**

Run z `trainings/client_uxB`: `node --test test/logs.test.js`

Expected: PASS.

Pak z `trainings/server`: `node --test --test-name-pattern "logs:" test/api.test.js`

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add trainings/client_uxB/src/log trainings/client_uxB/src/app.jsx trainings/client_uxB/src/session/list.jsx trainings/client_uxB/src/session/list/view.jsx trainings/client_uxB/src/session/list/toolbar.jsx trainings/client_uxB/src/i18n.jsx trainings/client_uxB/test/logs.test.js
git commit -m "$(cat <<'EOF'
feat: show client logs on an admin screen

EOF
)"
```

const assert = require("node:assert/strict");
const test = require("node:test");
const { normalizeSettings } = require("../abl/settings/normalize");

test("gym settings fall back and reject an unknown scheme", () => {
  assert.deepEqual(normalizeSettings({}), {
    themeId: "lime",
    radius: "round",
    defaultRoom: "",
    defaultCapacity: 12,
    passesEnabled: true,
    appTitle: "",
    weekTemplate: { name: "", room: "", durationMin: 60, slots: [] },
  });
  assert.deepEqual(
    normalizeSettings({
      weekTemplate: {
        name: " Kruháč ",
        room: " Sál A ",
        durationMin: "75",
        slots: [
          { weekday: 5, start: "18:00" },
          { weekday: 2, start: "07:00" },
        ],
      },
    }).weekTemplate,
    {
      name: "Kruháč",
      room: "Sál A",
      durationMin: 75,
      slots: [
        { weekday: 2, start: "07:00" },
        { weekday: 5, start: "18:00" },
      ],
    },
  );
  assert.deepEqual(normalizeSettings({ weekTemplate: [] }).weekTemplate, {
    name: "",
    room: "",
    durationMin: 60,
    slots: [],
  });
  assert.throws(() => normalizeSettings({ weekTemplate: { slots: [{ weekday: 1, start: "18:00" }] } }), /name/i);
  assert.throws(
    () => normalizeSettings({ weekTemplate: [{ weekday: 2, start: "07:00" }, { weekday: 2, start: "18:00" }] }),
    /weekday/i,
  );
  assert.equal(normalizeSettings({ themeId: "forest", radius: "none", defaultRoom: " Sál ", defaultCapacity: "8", passesEnabled: false }).defaultRoom, "Sál");
  assert.equal(normalizeSettings({ appTitle: "  Halový trénink  " }).appTitle, "Halový trénink");
  assert.throws(() => normalizeSettings({ appTitle: "x".repeat(41) }), /page title/i);
  assert.throws(() => normalizeSettings({ themeId: "nope" }), /colour scheme/i);
});

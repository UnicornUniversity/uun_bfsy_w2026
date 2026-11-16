import assert from "node:assert/strict";
import test from "node:test";
import { addMessage } from "./add-message.js";

test("inserts by id and keeps the same array for a duplicate", () => {
  const first = addMessage([], {
    id: 2,
    author: "Eva",
    text: "b",
    createdAt: "2026-11-16T08:00:00.000Z",
  });
  const second = addMessage(first, {
    id: 1,
    author: "Anna",
    text: "a",
    createdAt: "2026-11-16T08:00:01.000Z",
  });
  assert.deepEqual(
    second.map((message) => message.id),
    [1, 2],
  );
  assert.equal(addMessage(second, second[0]), second);
});

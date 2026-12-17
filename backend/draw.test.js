import { test } from "node:test";
import assert from "node:assert/strict";
import { pickReceiver } from "./draw.js";
import { lock, unlock } from "./lock.js";

function shuffled(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Simulates a full game where people draw in a random order (as if some were absent on day 1).
function playGame(n) {
  const participants = Array.from({ length: n }, (_, i) => ({ id: `p${i}`, drawn: false }));
  const taken = new Set();
  const result = new Map();
  for (const giver of shuffled(participants)) {
    const r = pickReceiver(participants, taken, giver.id);
    taken.add(r);
    giver.drawn = true;
    result.set(giver.id, r);
  }
  return { participants, result };
}

test("every game is valid: no one gets themselves, everyone gives and receives once", () => {
  for (let n = 3; n <= 15; n++) {
    for (let run = 0; run < 2000; run++) {
      const { participants, result } = playGame(n);
      assert.equal(result.size, n);
      for (const [giver, receiver] of result) assert.notEqual(giver, receiver);
      assert.equal(new Set(result.values()).size, n);
      for (const p of participants) assert.ok([...result.values()].includes(p.id));
    }
  }
});

test("the last-two rule forces the pick that avoids a dead end", () => {
  // A, B, C. A drew B. Now B draws; C is the only other one left to draw and C is still in the hat.
  const participants = [
    { id: "A", drawn: true },
    { id: "B", drawn: false },
    { id: "C", drawn: false },
  ];
  for (let i = 0; i < 100; i++) {
    assert.equal(pickReceiver(participants, new Set(["B"]), "B"), "C");
  }
});

test("lock/unlock round trip and wrong PIN", () => {
  const box = lock("Alice", "1234");
  assert.equal(unlock(box, "1234"), "Alice");
  assert.equal(unlock(box, "0000"), null);
  assert.ok(!JSON.stringify(box).includes("Alice"));
});

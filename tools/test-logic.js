#!/usr/bin/env node
/* Sanity checks for js/logic.js against data/game-data.js. Run: node tools/test-logic.js */
const fs = require("fs");
const path = require("path");
const assert = require("assert");
const L = require("../js/logic.js");

const src = fs.readFileSync(path.join(__dirname, "..", "data", "game-data.js"), "utf8");
const D = JSON.parse(src.slice(src.indexOf("window.GAME_DATA =") + 18, src.lastIndexOf("}") + 1));
const [M, F] = [D.players.find((p) => p.gender === "M"), D.players.find((p) => p.gender === "F")];

// Boards: tile count in range, exactly 2 ladders + 2 chutes, valid directions, no shared endpoints.
for (let i = 0; i < 2000; i++) {
  const b = L.generateBoard(D.settings, 6);
  assert(b.tiles >= D.settings.minTiles && b.tiles <= D.settings.maxTiles);
  assert.strictEqual(b.jumps.filter((j) => j.kind === "ladder").length, 2);
  assert.strictEqual(b.jumps.filter((j) => j.kind === "chute").length, 2);
  const ends = new Set();
  for (const j of b.jumps) {
    assert(j.kind === "ladder" ? j.to > j.from : j.to < j.from);
    for (const t of [j.from, j.to]) { assert(t > 1 && t < b.tiles); assert(!ends.has(t)); ends.add(t); }
  }
}

// Gender filter and card fields.
const byName = Object.fromEntries(D.bodyParts.map((b) => [b.name, b]));
const tally = { question: 0, action: 0 };
const movesByLevel = {};
for (let i = 0; i < 20000; i++) {
  const p = i % 2 ? M : F;
  const c = L.drawCard(D, p, []);
  tally[c.type]++;
  if (c.type === "question") { assert.strictEqual(c.move, D.settings.questionMove); continue; }
  assert(byName[c.part].who.includes(p.gender), `${p.gender} drew ${c.part}`);
  const a = D.actions.find((x) => x.name === c.action);
  assert(c.seconds % 10 === 0 && c.seconds >= Math.round(a.minSeconds / 10) * 10 && c.seconds <= Math.round(a.maxSeconds / 10) * 10);
  assert(c.move >= 1 && c.move <= 6);
  (movesByLevel[c.level] = movesByLevel[c.level] || []).push(c.move);
}
const qRate = tally.question / 20000;
assert(qRate > 0.08 && qRate < 0.12, `question rate ${qRate}`);

// Positions follow the per-cell weights (position chance x modifier chance).
const counts = {};
const N = 200000;
for (let i = 0; i < N; i++) { const s = L.rollSex(D); counts[s.position + "|" + s.modifier] = (counts[s.position + "|" + s.modifier] || 0) + 1; }
const expect = D.sex.positions[0].weight * D.sex.modifiers[0].weight;
const got = counts[D.sex.positions[0].name + "|" + D.sex.modifiers[0].name] / N;
assert(Math.abs(got - expect) < 0.01, `${got} vs ${expect}`);

// Movement: ladder/chute applied, finish caps at last tile.
const b = { tiles: 30, cols: 6, jumps: [{ kind: "ladder", from: 4, to: 15 }, { kind: "chute", from: 20, to: 9 }] };
assert.deepStrictEqual(L.applyMove(b, 1, 3).end, 15);
assert.deepStrictEqual(L.applyMove(b, 17, 3).end, 9);
assert.strictEqual(L.applyMove(b, 27, 6).won, true);

console.log("Question rate:", (qRate * 100).toFixed(1) + "%");
console.log("Average move by level:");
for (const lv of Object.keys(movesByLevel).sort((a, b) => a - b)) {
  const m = movesByLevel[lv];
  console.log(`  level ${lv}: avg ${(m.reduce((s, x) => s + x, 0) / m.length).toFixed(2)}, range ${Math.min(...m)}-${Math.max(...m)}`);
}
console.log("All logic checks passed.");

#!/usr/bin/env node
/* Sanity checks for js/logic.js against data/game-data.js. Run: node tools/test-logic.js */
const fs = require("fs");
const path = require("path");
const assert = require("assert");
const L = require("../js/logic.js");

const src = fs.readFileSync(path.join(__dirname, "..", "data", "game-data.js"), "utf8");
const D = JSON.parse(src.slice(src.indexOf("window.GAME_DATA =") + 18, src.lastIndexOf("}") + 1));
const [M, F] = [D.players.find((p) => p.gender === "M"), D.players.find((p) => p.gender === "F")];

// Boards: tile count in range, ladder/chute counts each within their own range (and every count
// in the range occurs), valid directions, no shared endpoints.
const seen = { ladder: new Set(), chute: new Set() };
for (let i = 0; i < 3000; i++) {
  const b = L.generateBoard(D.settings, 5);
  assert(b.tiles >= D.settings.minTiles && b.tiles <= D.settings.maxTiles);
  const nl = b.jumps.filter((j) => j.kind === "ladder").length;
  const nc = b.jumps.filter((j) => j.kind === "chute").length;
  assert(nl >= D.settings.minLadders && nl <= D.settings.maxLadders, `ladders ${nl}`);
  assert(nc >= D.settings.minChutes && nc <= D.settings.maxChutes, `chutes ${nc}`);
  seen.ladder.add(nl); seen.chute.add(nc);
  const ends = new Set();
  for (const j of b.jumps) {
    assert(j.kind === "ladder" ? j.to > j.from : j.to < j.from);
    for (const t of [j.from, j.to]) { assert(t > 1 && t < b.tiles); assert(!ends.has(t)); ends.add(t); }
  }
}
assert.strictEqual(seen.ladder.size, D.settings.maxLadders - D.settings.minLadders + 1);
assert.strictEqual(seen.chute.size, D.settings.maxChutes - D.settings.minChutes + 1);
// The busiest board fits even at the smallest tile count.
for (let i = 0; i < 300; i++) {
  L.generateBoard({ ...D.settings, maxTiles: D.settings.minTiles }, 5, { ladders: D.settings.maxLadders, chutes: D.settings.maxChutes });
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
  const partner = p === M ? F : M;
  assert.strictEqual(c.receiverId, partner.id);
  assert(byName[c.part].who.includes(partner.gender), `${p.gender} drew ${c.part}, which is not for ${partner.gender}`);
  const [lo, hi] = D.settings.moveRanges[c.level];
  assert(c.move >= lo && c.move <= hi, `level ${c.level} moved ${c.move}`);
  const a = D.actions.find((x) => x.name === c.action);
  assert(c.seconds >= 10 && c.seconds % 10 === 0 && c.seconds >= Math.round(a.minSeconds / 10) * 10 && c.seconds <= Math.round(a.maxSeconds / 10) * 10);
  assert(c.move >= 1 && c.move <= 6);
  (movesByLevel[c.level] = movesByLevel[c.level] || []).push(c.move);
}
// Spencer (M) never draws M-only rows; Becca (F) never draws F-only rows.
for (let i = 0; i < 5000; i++) {
  const s = L.drawCard(D, M, []), b = L.drawCard(D, F, []);
  if (s.type === "action") assert.notStrictEqual(byName[s.part].who, "M");
  if (b.type === "action") assert.notStrictEqual(byName[b.part].who, "F");
}
// Unlisted levels fall back to the closest listed level below.
assert(L.moveForLevel({ settings: { moveRanges: { 1: [1, 2], 4: [3, 5] } } }, 3) <= 2);

// Stakes: exactly the configured list, each equally likely.
const stakeCounts = {};
for (let i = 0; i < 90000; i++) { const st = L.rollStake(D); stakeCounts[st] = (stakeCounts[st] || 0) + 1; }
assert.strictEqual(Object.keys(stakeCounts).length, D.stakes.length);
for (const st of D.stakes) assert(Math.abs(stakeCounts[st] / 90000 - 1 / D.stakes.length) < 0.01, "stake odds " + st);

const qRate = tally.question / 20000;
assert(qRate > 0.08 && qRate < 0.12, `question rate ${qRate}`);
assert.strictEqual(tally.drink, undefined, "no drinking cards with Drinking Mode off");

// Drinking Mode: odds from settings.drinkingModeOdds, drink values equally likely, no move.
const dOdds = D.settings.drinkingModeOdds;
assert(Math.abs(dOdds.drink + dOdds.question + dOdds.action - 1) < 1e-9);
assert.deepStrictEqual(L.drawOdds(D, false), { drink: 0, question: D.settings.questionChance, action: 1 - D.settings.questionChance });
const dTally = { drink: 0, question: 0, action: 0 };
const drinkCounts = {};
const ND = 120000;
for (let i = 0; i < ND; i++) {
  const c = L.drawCard(D, i % 2 ? M : F, [], { drinking: true });
  dTally[c.type]++;
  if (c.type !== "drink") continue;
  assert.strictEqual(c.move, 0);
  assert(D.drinks.includes(c.text));
  drinkCounts[c.text] = (drinkCounts[c.text] || 0) + 1;
}
for (const k of ["drink", "question", "action"]) assert(Math.abs(dTally[k] / ND - dOdds[k]) < 0.01, `drinking ${k} rate ${dTally[k] / ND}`);
assert.strictEqual(Object.keys(drinkCounts).length, D.drinks.length);
for (const d of D.drinks) assert(Math.abs(drinkCounts[d] / dTally.drink - 1 / D.drinks.length) < 0.015, "drink odds " + d);

// Positions follow the per-cell weights (position chance x modifier chance).
const counts = {};
const N = 200000;
for (let i = 0; i < N; i++) { const s = L.rollSex(D); counts[s.position + "|" + s.modifier] = (counts[s.position + "|" + s.modifier] || 0) + 1; }
const expect = D.sex.positions[0].weight * D.sex.modifiers[0].weight;
const got = counts[D.sex.positions[0].name + "|" + D.sex.modifiers[0].name] / N;
assert(Math.abs(got - expect) < 0.01, `${got} vs ${expect}`);

// Movement: ladder/chute applied, finish caps at last tile.
const b = { tiles: 30, cols: 5, jumps: [{ kind: "ladder", from: 4, to: 15 }, { kind: "chute", from: 20, to: 9 }] };
assert.deepStrictEqual(L.applyMove(b, 1, 3).end, 15);
assert.deepStrictEqual(L.applyMove(b, 17, 3).end, 9);
assert.strictEqual(L.applyMove(b, 27, 6).won, true);

console.log("Question rate:", (qRate * 100).toFixed(1) + "%");
console.log("Drinking Mode rates:", Object.entries(dTally).map(([k, v]) => `${k} ${((v / ND) * 100).toFixed(1)}%`).join(", "));
console.log("Average move by level:");
for (const lv of Object.keys(movesByLevel).sort((a, b) => a - b)) {
  const m = movesByLevel[lv];
  console.log(`  level ${lv}: avg ${(m.reduce((s, x) => s + x, 0) / m.length).toFixed(2)}, range ${Math.min(...m)}-${Math.max(...m)}`);
}
console.log("All logic checks passed.");

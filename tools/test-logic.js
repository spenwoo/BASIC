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

// Board size 30-40: every size occurs.
assert.strictEqual(D.settings.minTiles, 30);
assert.strictEqual(D.settings.maxTiles, 40);
const sizes = new Set();
for (let i = 0; i < 3000; i++) sizes.add(L.generateBoard(D.settings, 5).tiles);
assert.strictEqual(sizes.size, 11, "tile counts " + [...sizes].sort((x, y) => x - y));
// Cards are drawn on tiles 1..tiles-1 (FINISH ends the game), so an add-on can come up on a board
// when its range starts below the board's last tile: "30+" needs 31+ tiles, every other range fits all boards.
for (const m of D.cardModifiers) {
  const boards = [];
  for (let n = D.settings.minTiles; n <= D.settings.maxTiles; n++) if (m.minTile <= n - 1) boards.push(n);
  if (m.minTile >= 30) assert.deepStrictEqual(boards[0], 31, m.text);
  else assert.strictEqual(boards.length, D.settings.maxTiles - D.settings.minTiles + 1, m.text);
}
for (let i = 0; i < 300; i++) {
  L.generateBoard({ ...D.settings, minTiles: D.settings.maxTiles }, 5, { ladders: D.settings.maxLadders, chutes: D.settings.maxChutes });
}

// How to Play: data/how-to-play.js renders with every placeholder known, both modes.
const win = {};
new Function("window", fs.readFileSync(path.join(__dirname, "..", "data", "how-to-play.js"), "utf8"))(win);
new Function("window", fs.readFileSync(path.join(__dirname, "..", "js", "howto.js"), "utf8"))(win);
for (const drinking of [false, true]) {
  const h = win.HowTo.html(D, L, { drinking });
  assert(!h.includes("htp-unknown") && !h.includes("{{"), "unknown How to Play placeholder");
  assert(h.includes("30–40 tiles") && h.includes(`${D.settings.skipsPerGame} skips`));
  assert.strictEqual(h.includes("Drinking cards"), drinking);
}
assert(win.HowTo.render("## T\nHello {{nope}} {{minTiles}}", win.HowTo.values(D, L, {})).includes('htp-unknown" title="Unknown placeholder">{{nope}}'));
assert.strictEqual(win.HowTo.render("## A\n- one\n- two\nPara **b**", win.HowTo.values(D, L, {})),
  '<section class="htp-card"><h3>A</h3><ul><li>one</li><li>two</li></ul><p>Para <b>b</b></p></section>');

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

// Card modifiers: tile ranges are inclusive tile numbers; "30+" has no upper limit.
const mods = D.cardModifiers;
assert.strictEqual(mods.length, 6);
const forTile = (t) => L.modifiersForTile(D, t).map((m) => m.text);
assert.deepStrictEqual(forTile(1), []);
assert.deepStrictEqual(forTile(9), []);
assert.strictEqual(forTile(10).length, 2);
assert.deepStrictEqual(forTile(20), forTile(10));
assert.strictEqual(forTile(21).length, 2);
assert.notDeepStrictEqual(forTile(21), forTile(20));
assert.strictEqual(forTile(30).length, 4, "tile 30 is in both 21-30 and 30+");
assert.strictEqual(forTile(31).length, 2);
assert.deepStrictEqual(forTile(35), forTile(31));
assert.strictEqual(L.rollCardModifier(D, "Massage", null), null);

function modifierRates(action, tile, n) {
  const out = {};
  for (let i = 0; i < n; i++) { const m = L.rollCardModifier(D, action, tile) || "none"; out[m] = (out[m] || 0) + 1; }
  for (const k in out) out[k] /= n;
  return out;
}
const near = (x, y) => Math.abs((x || 0) - y) < 0.01;
// Both tile-10-20 modifiers fit Massage: 20% each, 60% none (never two).
let mr = modifierRates("Massage", 15, 100000);
assert(near(mr["Do this while making eye contact"], 0.2) && near(mr["Do this while kissing their neck"], 0.2) && near(mr.none, 0.6), JSON.stringify(mr));
// "Kissing their neck" has no X under Kiss: when rolled it's dropped, not swapped for the other one.
mr = modifierRates("Kiss", 15, 100000);
assert(near(mr["Do this while making eye contact"], 0.2) && near(mr.none, 0.8) && !mr["Do this while kissing their neck"], JSON.stringify(mr));
// Tile 30: all four eligible, 20% each.
mr = modifierRates("Massage", 30, 100000);
assert(Object.keys(mr).length === 5 && near(mr.none, 0.2), JSON.stringify(mr));
// Shares are capped so they never exceed 100% in total.
const crowded = { ...D, cardModifiers: Array.from({ length: 8 }, (_, i) => ({ text: "m" + i, minTile: 1, maxTile: null, actions: ["Massage"] })) };
assert.strictEqual(L.rollCardModifier(crowded, "Massage", 5) !== null, true);
// drawCard: modifiers only on action cards, only from the drawer's tile, always one the action allows.
let modded = 0, actionsAt15 = 0;
for (let i = 0; i < 20000; i++) {
  const c = L.drawCard(D, i % 2 ? M : F, [], { tile: 15, drinking: i % 3 === 0 });
  if (c.type !== "action") { assert.strictEqual(c.modifier, undefined); continue; }
  actionsAt15++;
  if (!c.modifier) continue;
  modded++;
  const m = mods.find((x) => x.text === c.modifier);
  assert(m && m.minTile <= 15 && m.maxTile >= 15 && m.actions.includes(c.action), JSON.stringify(c));
}
assert(modded > 0);
for (let i = 0; i < 3000; i++) {
  assert.strictEqual(L.drawCard(D, M, [], { tile: 5 }).modifier, undefined);
  assert.strictEqual(L.drawCard(D, M, []).modifier, undefined);
  assert.strictEqual(L.quickForeplay(D).modifier, undefined);
}

// Skips: a redrawn card keeps the first card's move, whatever either card's type.
for (const [first, firstMove] of [["drink", 0], ["question", D.settings.questionMove], ["action", null]]) {
  let f;
  do f = L.drawCard(D, M, [], { drinking: true, tile: 15 }); while (f.type !== first);
  if (firstMove != null) assert.strictEqual(f.move, firstMove);
  const seenTypes = new Set();
  for (let i = 0; i < 300; i++) {
    const r = L.lockMove(L.drawCard(D, M, [], { drinking: true, tile: 15 }), f.move);
    seenTypes.add(r.type);
    assert.strictEqual(r.move, f.move, `${first} first: redrawn ${r.type} moves ${r.move}`);
    assert.strictEqual(r.moveLocked, true);
    if (r.type === "action") assert(r.seconds >= 10, "redrawn action keeps its own timer");
  }
  assert.strictEqual(seenTypes.size, 3);
}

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
console.log("Foreplay cards drawn from tile 15 with an add-on:", ((modded / actionsAt15) * 100).toFixed(1) + "%");
console.log("Drinking Mode rates:", Object.entries(dTally).map(([k, v]) => `${k} ${((v / ND) * 100).toFixed(1)}%`).join(", "));
console.log("Average move by level:");
for (const lv of Object.keys(movesByLevel).sort((a, b) => a - b)) {
  const m = movesByLevel[lv];
  console.log(`  level ${lv}: avg ${(m.reduce((s, x) => s + x, 0) / m.length).toFixed(2)}, range ${Math.min(...m)}-${Math.max(...m)}`);
}
console.log("All logic checks passed.");

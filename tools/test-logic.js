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
// Cards are drawn on tiles 1..tiles-1 (FINISH ends the game). Every current add-on
// range starts on tile 26 or earlier, so each one fits every 30–40 tile board.
for (const m of D.cardModifiers) {
  const boards = [];
  for (let n = D.settings.minTiles; n <= D.settings.maxTiles; n++) if (m.minTile <= n - 1) boards.push(n);
  assert.strictEqual(boards.length, D.settings.maxTiles - D.settings.minTiles + 1, m.text);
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
  assert(h.includes("Either of you can skip the card") && h.includes("comes off whoever taps it"));
  assert(h.includes("A player with none left"));
  assert(h.includes("Your move stays locked to the first card you drew that turn"));
  assert(h.includes("50%") && h.includes("Until Orgasm"));
  assert(h.includes("with lube") && h.includes("scalp, ears, and the back of the neck"));
  assert(h.includes("Either of you can draw") && h.includes("you do it together"));
  assert(h.includes("in the deck more than once") && h.includes("<b>3</b> times"), "69 is in the deck 3 times");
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
  const a = c.shared ? D.sharedCards.find((x) => x.action === c.action) : D.actions.find((x) => x.name === c.action);
  if (c.untilOrgasm) assert.strictEqual(c.seconds, null);
  else assert(c.seconds >= 10 && c.seconds % 10 === 0 && c.seconds >= Math.round(a.minSeconds / 10) * 10 && c.seconds <= Math.round(a.maxSeconds / 10) * 10);
  if (c.shared) { tally.shared = (tally.shared || 0) + 1; assert.strictEqual(c.move, 0); continue; }
  assert(byName[c.part].who.includes(partner.gender), `${p.gender} drew ${c.part}, which is not for ${partner.gender}`);
  const [lo, hi] = D.settings.moveRanges[c.level];
  assert(c.move >= lo && c.move <= hi, `level ${c.level} moved ${c.move}`);
  assert(c.move >= 1 && c.move <= 6);
  (movesByLevel[c.level] = movesByLevel[c.level] || []).push(c.move);
}
// Spencer (M) never draws M-only rows; Becca (F) never draws F-only rows.
for (let i = 0; i < 5000; i++) {
  const s = L.drawCard(D, M, []), b = L.drawCard(D, F, []);
  if (s.type === "action" && !s.shared) assert.notStrictEqual(byName[s.part].who, "M");
  if (b.type === "action" && !b.shared) assert.notStrictEqual(byName[b.part].who, "F");
}
// Unlisted levels fall back to the closest listed level below.
assert(L.moveForLevel({ settings: { moveRanges: { 1: [1, 2], 4: [3, 5] } } }, 3) <= 2);

// Stakes: exactly the configured list, each equally likely.
const stakeCounts = {};
for (let i = 0; i < 90000; i++) { const st = L.rollStake(D); stakeCounts[st] = (stakeCounts[st] || 0) + 1; }
assert.strictEqual(Object.keys(stakeCounts).length, D.stakes.length);
for (const st of D.stakes) assert(Math.abs(stakeCounts[st] / 90000 - 1 / D.stakes.length) < 0.01, "stake odds " + st);

// Card modifiers: tile ranges are inclusive and do not overlap. "26+" has no upper limit.
const mods = D.cardModifiers;
assert.strictEqual(mods.length, 6);
const forTile = (t) => L.modifiersForTile(D, t).map((m) => m.text);
const early = ["Do this while making eye contact", "Do this while kissing their neck"];
const mid = ["Do this while touching yourself", "Do this while making out"];
const late = ["Do this while dry humping", "Do this while putting a finger inside them"];
assert.deepStrictEqual(forTile(1), early);
assert.deepStrictEqual(forTile(10), early);
assert.deepStrictEqual(forTile(11), mid);
assert.deepStrictEqual(forTile(25), mid);
assert.notDeepStrictEqual(forTile(10), forTile(11));
assert.deepStrictEqual(forTile(26), late);
assert.deepStrictEqual(forTile(35), late);
assert.strictEqual(forTile(25).length, 2, "tile 25 is only in 11–25");
assert.strictEqual(L.rollCardModifier(D, "Massage", null), null);

function modifierRates(action, tile, n) {
  const out = {};
  for (let i = 0; i < n; i++) { const m = L.rollCardModifier(D, action, tile) || "none"; out[m] = (out[m] || 0) + 1; }
  for (const k in out) out[k] /= n;
  return out;
}
const near = (x, y) => Math.abs((x || 0) - y) < 0.01;
// Both tile 1–10 modifiers fit Massage: 20% each, 60% none (never two).
let mr = modifierRates("Massage", 5, 100000);
assert(near(mr["Do this while making eye contact"], 0.2) && near(mr["Do this while kissing their neck"], 0.2) && near(mr.none, 0.6), JSON.stringify(mr));
// "Making out" has no X under Kiss: when rolled it's dropped, not swapped for the other one.
mr = modifierRates("Kiss", 15, 100000);
assert(near(mr["Do this while touching yourself"], 0.2) && near(mr.none, 0.8) && !mr["Do this while making out"], JSON.stringify(mr));
// Tile 26: the two 26+ modifiers, 20% each.
mr = modifierRates("Massage", 26, 100000);
assert(Object.keys(mr).length === 3 && near(mr.none, 0.6), JSON.stringify(mr));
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
  const c = L.drawCard(D, M, [], { tile: 5 });
  if (c.type === "action" && c.modifier) assert(early.includes(c.modifier), c.modifier);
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
    if (r.type === "action" && !r.untilOrgasm) assert(r.seconds >= 10, "redrawn action keeps its own timer");
  }
  assert.strictEqual(seenTypes.size, 3);
}

// Either player can skip the showing card. It comes off the skipper's own count,
// a player at 0 cannot, and the locked move survives a skip by either player.
{
  const firstMoves = [0, D.settings.questionMove, 4];
  for (const skipper of ["becca", "spencer"]) {
    for (const firstMove of firstMoves) {
      const redraw = L.drawCard(D, M, [], { drinking: true, tile: 15 });
      const before = { spencer: 2, becca: 1 };
      const res = L.applySkip(before, skipper, firstMove, redraw);
      assert.strictEqual(res.skips[skipper], before[skipper] - 1, `${skipper} count`);
      const other = skipper === "spencer" ? "becca" : "spencer";
      assert.strictEqual(res.skips[other], before[other], `${other} count unchanged`);
      assert.deepStrictEqual(before, { spencer: 2, becca: 1 }, "input counts unchanged");
      assert.strictEqual(res.card.move, firstMove, `skip by ${skipper} keeps move ${firstMove} on a ${redraw.type}`);
      assert.strictEqual(res.card.moveLocked, true);
      assert.notStrictEqual(res.card, redraw);
      if (redraw.type === "action" && !redraw.untilOrgasm) assert.strictEqual(res.card.seconds, redraw.seconds);
    }
  }
  const none = { spencer: 0, becca: 3 };
  const blocked = { type: "action", action: "Kiss", part: "Neck", move: 6, seconds: 40 };
  assert.strictEqual(L.applySkip(none, "spencer", 4, blocked), null);
  assert.deepStrictEqual(none, { spencer: 0, becca: 3 });
  assert.strictEqual(blocked.move, 6, "a refused skip does not lock the redraw");
  const partner = L.applySkip(none, "becca", 0, { type: "action", action: "Kiss", part: "Neck", move: 5, seconds: 50 });
  assert.deepStrictEqual(partner.skips, { spencer: 0, becca: 2 });
  assert.strictEqual(partner.card.move, 0, "other player skipping still keeps the first card's move");
  assert.strictEqual(partner.card.moveLocked, true);
  assert.strictEqual(partner.card.seconds, 50);
  assert.strictEqual(L.applySkip({ spencer: 3 }, "becca", 1, blocked), null, "a missing count cannot skip");
}

// The 69 card is three copies in each player's deck: three times a single-copy card.
// A sheet cell of 2 is two copies of that same card. Question and drink splits are unchanged.
assert.strictEqual(D.sharedCards[0].copies, 3);
const entryCopies = (part, action) => {
  const v = byName[part].actions[action];
  return v != null && typeof v === "object" ? v.copies : 1;
};
assert.strictEqual(entryCopies("Clit", "Lick"), 2);
assert.strictEqual(entryCopies("Clit", "Massage"), 1);
assert.strictEqual(byName["Clit"].actions.Lick.level, 6);
assert.strictEqual(byName["Neck (front)"].actions.Suck, undefined);
assert.strictEqual(byName["Neck (back)"].actions.Suck, undefined);
assert(D.untilOrgasm.cards.some((c) => entryCopies(c.part, c.action) === 2), "a two-copy card can still roll Until Orgasm");
const posNames = D.sex.positions.map((p) => p.name);
for (const name of ["Oral Only", "Handjobs Only", "On the Couch (any position)", "Try a brand new position"]) assert(posNames.includes(name), name);
assert(!posNames.includes("Oral") && !posNames.includes("Handjobs"));
for (const p of [M, F]) {
  const partner = p === M ? F : M;
  const pool = L.foreplayCells(D, partner.gender);
  const total = pool.reduce((s, c) => s + c.copies, 0);
  assert.strictEqual(pool.filter((c) => c.shared).length, D.sharedCards.length);
  assert.strictEqual(pool.find((c) => c.shared).copies, 3);
  const n = 300000, got = {};
  for (let i = 0; i < n; i++) {
    const c = L.drawCard(D, p, []);
    if (c.type === "action") got[c.action + "|" + c.part] = (got[c.action + "|" + c.part] || 0) + 1;
  }
  const actions = Object.values(got).reduce((x, y) => x + y, 0);
  assert.strictEqual(Object.keys(got).length, pool.length, "every card in the pool comes up");
  const rate69 = got["69|Together"] / actions;
  assert(Math.abs(rate69 - 3 / total) < 0.25 * (3 / total), `69 for ${p.name}: ${rate69} vs ${3 / total}`);
  const single = pool.find((c) => !c.shared && c.copies === 1);
  const twice = pool.find((c) => !c.shared && c.copies === 2);
  const ratio = got[twice.action + "|" + twice.part] / got[single.action + "|" + single.part];
  assert(Math.abs(ratio - 2) < 0.35, `${p.name} two-copy/one-copy ${ratio}`);
}
// Copies only change the draw. Until Orgasm is still one roll on that card, and a recent card drops every copy.
{
  const deck = {
    ...D,
    questions: [],
    drinks: [],
    sharedCards: [{ action: "69", part: "Together", minSeconds: 30, maxSeconds: 90, move: 0, copies: 3 }],
    bodyParts: [{ name: "Clit", who: "F", actions: { Lick: { level: 6, copies: 2 }, Kiss: { level: 3, copies: 1 } } }],
    settings: { ...D.settings, questionChance: 0 },
    untilOrgasm: { chance: 0.5, cards: [{ part: "Clit", action: "Lick" }] },
  };
  const counts = { Lick: 0, Kiss: 0, "69": 0 };
  let until = 0;
  const N = 60000;
  for (let i = 0; i < N; i++) {
    const c = L.drawCard(deck, M, [], { tile: 35 });
    assert.strictEqual(c.type, "action");
    counts[c.action]++;
    if (c.action === "Lick") {
      assert.strictEqual(c.level, 6);
      if (c.untilOrgasm) { until++; assert.strictEqual(c.seconds, null); }
    } else if (c.action === "Kiss") assert.strictEqual(c.untilOrgasm, undefined);
    else {
      assert.deepStrictEqual([c.action, c.part, c.move, c.modifier, c.untilOrgasm], ["69", "Together", 0, undefined, undefined]);
    }
  }
  const close = (got, exp, msg) => assert(Math.abs(got - exp) < 0.02, `${msg}: ${got} vs ${exp}`);
  close(counts.Lick / N, 2 / 6, "lick");
  close(counts.Kiss / N, 1 / 6, "kiss");
  close(counts["69"] / N, 3 / 6, "69");
  close(until / counts.Lick, 0.5, "until orgasm on a two-copy card");
  const fresh = { Kiss: 0, "69": 0 };
  for (let i = 0; i < 20000; i++) {
    const c = L.drawCard(deck, M, ["A:Lick|Clit"]);
    assert.notStrictEqual(c.action, "Lick");
    fresh[c.action]++;
  }
  close(fresh.Kiss / 20000, 1 / 4, "kiss after lick is out");
  close(fresh["69"] / 20000, 3 / 4, "69 after lick is out");
  const byWeight = L.foreplayCells({ ...deck, sharedCards: [{ action: "69", part: "Together", minSeconds: 30, maxSeconds: 90, move: 0, weight: 3 }] }, "F");
  assert.strictEqual(byWeight.find((c) => c.shared).copies, 3);
  const legacy = L.drawCard({ ...deck, sharedCards: [], bodyParts: [{ name: "Ear", who: "MF", actions: { Kiss: 4 } }], untilOrgasm: { chance: 0, cards: [] } }, M, []);
  assert.strictEqual(legacy.action, "Kiss");
  assert.strictEqual(legacy.level, 4);
}
const sixtyNine = { ...D, questions: [], sharedCards: [{ ...D.sharedCards[0] }] };
const secs69 = new Set();
for (let i = 0; i < 4000; i++) {
  const c = L.drawCard({ ...sixtyNine, bodyParts: [] }, M, [], { tile: 35 });
  assert.deepStrictEqual([c.type, c.action, c.part, c.move, c.shared, c.modifier, c.untilOrgasm], ["action", "69", "Together", 0, true, undefined, undefined]);
  secs69.add(c.seconds);
}
assert.deepStrictEqual([...secs69].sort((x, y) => x - y), [30, 40, 50, 60, 70, 80, 90]);

// Until Orgasm: only the listed cards, its own 50% roll, independent of (and stacking with) add-ons.
const uoKey = new Set(D.untilOrgasm.cards.map((c) => c.part + "|" + c.action));
assert.strictEqual(D.untilOrgasm.chance, 0.5);
const uo = { listed: 0, until: 0, both: 0, modded: 0 };
for (let i = 0; i < 400000; i++) {
  const c = L.drawCard(D, M, [], { tile: 35 });
  if (c.type !== "action") continue;
  if (!uoKey.has(c.part + "|" + c.action)) { assert.strictEqual(c.untilOrgasm, undefined, c.part + " " + c.action); continue; }
  uo.listed++;
  if (c.modifier) uo.modded++;
  if (c.untilOrgasm) { uo.until++; assert.strictEqual(c.seconds, null); if (c.modifier) uo.both++; }
}
assert(Math.abs(uo.until / uo.listed - 0.5) < 0.03, `until orgasm rate ${uo.until / uo.listed}`);
assert(uo.both > 0, "Until Orgasm stacks with an add-on");
assert(Math.abs(uo.both / uo.until - uo.modded / uo.listed) < 0.05, "Until Orgasm roll is independent of the add-on roll");
assert.strictEqual(L.rollUntilOrgasm({ ...D, untilOrgasm: { chance: 1, cards: [{ part: "Clit", action: "Lick" }] } }, { part: "Clit", action: "Lick" }), true);
assert.strictEqual(L.rollUntilOrgasm({ ...D, untilOrgasm: { chance: 1, cards: [{ part: "Clit", action: "Lick" }] } }, { part: "Clit", action: "Kiss" }), false);
assert.strictEqual(L.rollUntilOrgasm({ ...D, untilOrgasm: { chance: 0, cards: D.untilOrgasm.cards } }, { part: "Clit", action: "Lick" }), false);

// "with lube" is its own roll on Massage and Stroke, not a card, and it stacks.
for (const a of D.actions) assert(!/with lube/i.test(a.name), a.name);
for (const bp of D.bodyParts) {
  for (const name of Object.keys(bp.actions)) assert(!/with lube/i.test(name), bp.name + " " + name);
}
assert.strictEqual(D.withLube.chance, 0.5);
assert.deepStrictEqual(D.withLube.actions, ["Massage", "Stroke"]);
assert.deepStrictEqual(D.withLube.excludedParts, ["Scalp", "Ear", "Neck (back)"]);
L.setRandom(() => 0);
assert.strictEqual(L.rollWithLube(D, { action: "Massage", part: "Clit" }), true);
assert.strictEqual(L.rollWithLube(D, { action: "Stroke", part: "Penis Shaft" }), true);
assert.strictEqual(L.rollWithLube(D, { action: "Massage", part: "Scalp" }), false);
assert.strictEqual(L.rollWithLube(D, { action: "Massage", part: "Ear" }), false);
assert.strictEqual(L.rollWithLube(D, { action: "Stroke", part: "Neck (back)" }), false);
assert.strictEqual(L.rollWithLube(D, { action: "Kiss", part: "Clit" }), false);
assert.strictEqual(L.rollWithLube(D, { action: "Massage", part: "Clit", shared: true }), false);
L.setRandom(() => 0.5);
assert.strictEqual(L.rollWithLube(D, { action: "Massage", part: "Clit" }), false);
L.setRandom(Math.random);
{
  let eligible = 0, lubed = 0;
  const excluded = new Set(D.withLube.excludedParts);
  const acts = new Set(D.withLube.actions);
  for (let i = 0; i < 12000; i++) {
    const c = L.drawCard(D, i % 2 ? M : F, []);
    if (c.type !== "action" || c.shared) { assert.strictEqual(c.withLube, undefined); continue; }
    if (!acts.has(c.action) || excluded.has(c.part)) {
      assert.strictEqual(c.withLube, undefined, `${c.action} ${c.part}`);
      continue;
    }
    eligible++;
    if (c.withLube) lubed++;
  }
  assert(eligible > 100 && Math.abs(lubed / eligible - 0.5) < 0.05, `with lube rate ${lubed}/${eligible}`);
}
{
  const stacked = {
    ...D,
    questions: [],
    drinks: [],
    sharedCards: [],
    bodyParts: [{ name: "Clit", who: "F", actions: { Lick: { level: 6, copies: 1, secondHalfCopies: 1 } } }],
    settings: { ...D.settings, questionChance: 0, cardModifierChance: 1 },
    untilOrgasm: { chance: 1, cards: [{ part: "Clit", action: "Lick" }] },
    withLube: { chance: 1, actions: ["Lick"], excludedParts: [] },
    cardModifiers: [{ text: "Do this while making eye contact", minTile: 1, maxTile: null, actions: ["Lick"] }],
  };
  const c = L.drawCard(stacked, M, [], { tile: 5, tiles: 30 });
  assert.strictEqual(c.action, "Lick");
  assert.strictEqual(c.withLube, true);
  assert.strictEqual(c.untilOrgasm, true);
  assert.strictEqual(c.seconds, null);
  assert.strictEqual(c.modifier, "Do this while making eye contact");
}

// Second Half Matrix: past halfway (tiles/2) that player's draw uses secondHalfCopies.
// The halfway tile itself, and a tile with no board length, stay on the first matrix.
{
  const cell = (pool, part, action) => pool.find((c) => c.part === part && c.action === action);
  const first = L.foreplayCells(D, "F", { tile: 15, tiles: 30 });
  const second = L.foreplayCells(D, "F", { tile: 16, tiles: 30 });
  assert(cell(first, "Ear", "Tickle"), "Ear Tickle is in the first half");
  assert.strictEqual(cell(second, "Ear", "Tickle"), undefined, "Ear Tickle drops out past halfway");
  assert(cell(L.foreplayCells(D, "F", { tile: 15, tiles: 30 }), "Ear", "Tickle"));
  assert(cell(L.foreplayCells(D, "F", { tile: 15, tiles: 31 }), "Ear", "Tickle"), "15 of 31 is not past 15.5");
  assert.strictEqual(cell(L.foreplayCells(D, "F", { tile: 16, tiles: 31 }), "Ear", "Tickle"), undefined);
  assert.strictEqual(cell(first, "Mouth", "Kiss").copies, 2);
  assert.strictEqual(cell(second, "Mouth", "Kiss").copies, 3);
  assert.strictEqual(cell(L.foreplayCells(D, "F"), "Ear", "Tickle").copies, 1, "no tile uses the first matrix");
  assert(cell(L.foreplayCells(D, "F", { tile: 28 }), "Ear", "Tickle"), "a tile without the board length stays on the first matrix");
  const earlyM = L.foreplayCells(D, "M", { tile: 10, tiles: 30 });
  const lateM = L.foreplayCells(D, "M", { tile: 20, tiles: 30 });
  assert.strictEqual(cell(earlyM, "Penis Shaft", "Stroke").copies, 2);
  assert.strictEqual(cell(lateM, "Penis Shaft", "Stroke").copies, 3);
  assert.strictEqual(second.find((c) => c.action === "69").copies, 3, "69 keeps its weight past halfway");
  const seenSecond = new Set();
  for (let i = 0; i < 4000; i++) {
    const c = L.drawCard(D, F, [], { tile: 20, tiles: 30 });
    if (c.type === "action" && !c.shared) seenSecond.add(c.action + "|" + c.part);
  }
  assert(!seenSecond.has("Tickle|Ear"), "Becca past halfway does not draw Ear Tickle");
  assert(seenSecond.has("Stroke|Penis Shaft"), "her late draw still hits Spencer's cards");
}

const qRate = tally.question / 20000;
assert(qRate > 0.08 && qRate < 0.12, `question rate ${qRate}`);
assert.strictEqual(tally.drink, undefined, "no drinking cards with Drinking Mode off");

// Drinking Mode: odds from settings.drinkingModeOdds, drink values equally likely, no move.
assert.deepStrictEqual(D.settings.drinkingModeOdds, { drink: 0.35, question: 0.06, action: 0.59 });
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

// Pose catalog: only the "new position" finale opens it. Stick figures, no photos.
const poseWin = {};
new Function("window", fs.readFileSync(path.join(__dirname, "..", "data", "pose-catalog.js"), "utf8"))(poseWin);
new Function("window", fs.readFileSync(path.join(__dirname, "..", "js", "poses.js"), "utf8"))(poseWin);
const P = poseWin.Poses;
const catalog = poseWin.POSE_CATALOG;
assert.strictEqual(P.wantsCatalog("Try a brand new position"), true);
assert.strictEqual(P.wantsCatalog("  choose a new position "), true);
assert.strictEqual(P.wantsCatalog("CHOOSE A NEW POSITION"), true);
for (const name of ["Missionary", "Oral Only", "On the Couch (any position)", "Prone", "Handjobs Only", ""]) {
  assert.strictEqual(P.wantsCatalog(name), false, name);
}
assert.strictEqual(catalog.license, "CC BY 4.0");
assert.strictEqual(catalog.poses.length, 226);
const coupleCodes = {};
const poseNames = new Set();
for (const pose of catalog.poses) {
  assert(pose.name && pose.description && !pose.description.includes("On camera") && !pose.description.includes("AI design"), pose.name);
  assert(!poseNames.has(pose.name), pose.name);
  poseNames.add(pose.name);
  assert(pose.composition_code, pose.name);
  coupleCodes[pose.composition_code] = (coupleCodes[pose.composition_code] || 0) + 1;
  assert(pose.people.length >= 1 && pose.people.length <= 5, pose.name);
  for (const person of pose.people) assert.strictEqual(person.points.length, 17, pose.name);
  const svg = P.figure(pose);
  assert(svg.includes("<svg ") && svg.includes('class="pose-head"') && svg.includes('class="pose-torso"') && svg.includes('class="pose-limb"') && svg.includes('class="pose-joint"'), pose.name);
  assert(!svg.includes("<image") && !/https?:/i.test(svg), pose.name);
}
// composition_code is the catalog's participant composition. MF is one man and one woman.
assert.strictEqual(coupleCodes.MF, 155);
assert.strictEqual(P.available(), 155);
for (const code of ["solo_f", "solo_m", "FF", "MM", "MMF", "FFM", "MMM", "FFF", "MFM", "group_mixed"]) {
  assert(coupleCodes[code] > 0, code);
}
const peg = catalog.poses.find((p) => p.name === "The Peg");
const pegSvg = P.figure(peg);
assert(pegSvg.includes("#2de2ff") && pegSvg.includes("#ff6b98"));
const pegJoints = [...pegSvg.matchAll(/class="pose-joint" cx="([^"]+)" cy="([^"]+)"/g)];
assert(pegJoints.length >= 2, "bend joints are drawn");
for (const [, x, y] of pegJoints) assert(pegSvg.includes(`${x} ${y}`), `joint ${x},${y} is on a limb`);
const blocked = new Set(catalog.poses.filter((p) => p.composition_code !== "MF").map((p) => p.name));
P.setRandom(() => 0);
assert.strictEqual(P.draw(null).name, "Missionary");
assert.strictEqual(P.draw(null).composition_code, "MF");
assert.notStrictEqual(P.draw("Missionary").name, "Missionary");
assert.strictEqual(P.draw("Missionary").composition_code, "MF");
P.setRandom(Math.random);
const again = new Set();
let prev = "Missionary";
for (let i = 0; i < 80; i++) {
  const drawn = P.draw(prev);
  assert.strictEqual(drawn.composition_code, "MF", drawn.name);
  assert(!blocked.has(drawn.name), drawn.name);
  assert.notStrictEqual(drawn.name, prev);
  again.add(drawn.name);
  prev = drawn.name;
}
assert(again.size > 1 && !again.has("Scissoring (tribadism)") && !again.has("Frot") && !again.has("Solo display (standing)"));

console.log("69 cards in 20000 draws:", tally.shared, "· Until Orgasm on listed cards:", ((uo.until / uo.listed) * 100).toFixed(1) + "%");
console.log("Question rate:", (qRate * 100).toFixed(1) + "%");
console.log("Foreplay cards drawn from tile 15 with an add-on:", ((modded / actionsAt15) * 100).toFixed(1) + "%");
console.log("Drinking Mode rates:", Object.entries(dTally).map(([k, v]) => `${k} ${((v / ND) * 100).toFixed(1)}%`).join(", "));
console.log("Average move by level:");
for (const lv of Object.keys(movesByLevel).sort((a, b) => a - b)) {
  const m = movesByLevel[lv];
  console.log(`  level ${lv}: avg ${(m.reduce((s, x) => s + x, 0) / m.length).toFixed(2)}, range ${Math.min(...m)}-${Math.max(...m)}`);
}
console.log("All logic checks passed.");

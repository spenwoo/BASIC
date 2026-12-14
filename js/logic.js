/* Pure game rules: no DOM access, so this file also runs under Node for tests. */
(function (root) {
  "use strict";

  let rand = Math.random;

  function setRandom(fn) { rand = fn || Math.random; }
  function randInt(min, max) { return min + Math.floor(rand() * (max - min + 1)); }
  function pick(list) { return list[Math.floor(rand() * list.length)]; }

  function weightedPick(items, weightOf) {
    const total = items.reduce((s, it) => s + Math.max(0, weightOf(it)), 0);
    if (total <= 0) return pick(items);
    let r = rand() * total;
    for (const it of items) {
      r -= Math.max(0, weightOf(it));
      if (r < 0) return it;
    }
    return items[items.length - 1];
  }

  function actionByName(data, name) {
    return data.actions.find((a) => a.name === name) || { name, minSeconds: 30, maxSeconds: 60 };
  }

  /**
   * Copies of one deck entry. `copies` wins, then `weight`, then 1.
   * A level stored as a bare number (older data) is one copy.
   */
  function copiesOf(entry) {
    const raw = entry != null && typeof entry === "object" ? (entry.copies ?? entry.weight) : undefined;
    const n = Number(raw ?? 1);
    return Number.isFinite(n) && n > 0 ? n : 1;
  }

  function levelOf(entry) {
    return entry != null && typeof entry === "object" ? entry.level : entry;
  }

  /** Past the halfway tile (tile count / 2). The halfway tile itself stays on the first matrix. */
  function pastHalfway(tile, tiles) {
    return tile != null && tiles != null && tile > tiles / 2;
  }

  /**
   * Copies for this half of the board. `secondHalfCopies` is the Second Half Matrix.
   * A card without that field keeps one weight the whole game. An explicit 0 is not in that half.
   */
  function copiesForHalf(entry, past) {
    if (entry == null || typeof entry !== "object") return copiesOf(entry);
    if (past && Object.prototype.hasOwnProperty.call(entry, "secondHalfCopies")) {
      const n = Number(entry.secondHalfCopies);
      return Number.isFinite(n) && n > 0 ? n : 0;
    }
    if (!past && Object.prototype.hasOwnProperty.call(entry, "copies")) {
      const n = Number(entry.copies);
      return Number.isFinite(n) && n > 0 ? n : 0;
    }
    return copiesOf(entry);
  }

  /**
   * Every allowed body part x action cell whose "who" column includes the gender (or all cells
   * if gender is null), plus one entry per shared card (sharedCards), which anyone can draw.
   * Each cell's `copies` is how many times it sits in the deck. A draw picks by those copies,
   * so a 2 is twice a 1, and the 69 card (copies 3) is three times a single copy.
   * opts.tile and opts.tiles pick the half: past tiles/2, that draw uses secondHalfCopies.
   */
  function foreplayCells(data, gender, opts) {
    const past = pastHalfway(opts && opts.tile, opts && opts.tiles);
    const cells = [];
    for (const bp of data.bodyParts) {
      if (gender && !bp.who.includes(gender)) continue;
      for (const action in bp.actions) {
        const entry = bp.actions[action];
        const copies = copiesForHalf(entry, past);
        if (copies <= 0) continue;
        cells.push({ part: bp.name, who: bp.who, action, level: levelOf(entry), copies });
      }
    }
    for (const c of data.sharedCards || []) {
      cells.push({ ...c, who: "MF", level: null, shared: true, copies: copiesOf(c) });
    }
    return cells;
  }

  function pickCell(cells) {
    return weightedPick(cells, (c) => c.copies ?? 1);
  }

  /** The cell's own time range for shared cards, otherwise its action's. */
  function timeRange(data, cell) {
    return cell.shared ? cell : actionByName(data, cell.action);
  }

  /** Random whole second count in [min, max] inclusive, rounded to the nearest `step`. */
  function randomSeconds(min, max, step) {
    step = step || 10;
    const t = randInt(Math.round(min), Math.round(max));
    return Math.max(step, Math.round(t / step) * step);
  }

  /**
   * Uniform random move within the level's [min, max] from settings.moveRanges.
   * A level with no entry uses the closest listed level below it (or the lowest one).
   */
  function moveForLevel(data, level) {
    const ranges = data.settings.moveRanges || { 1: [1, 6] };
    const keys = Object.keys(ranges).map(Number).sort((x, y) => x - y);
    const key = keys.filter((k) => k <= level).pop() ?? keys[0];
    const [lo, hi] = ranges[key];
    return randInt(lo, hi);
  }

  function partnerOf(data, player) {
    return data.players.find((p) => p.id !== player.id) || player;
  }

  function cardKey(card) {
    if (card.type === "drink") return "D:" + card.text;
    return card.type === "question" ? "Q:" + card.text : "A:" + card.action + "|" + card.part;
  }

  /**
   * Chance of each card type per draw. Off: questionChance, the rest actions.
   * Drinking Mode: settings.drinkingModeOdds, normalised to sum to 1.
   */
  function drawOdds(data, drinking) {
    const s = data.settings;
    const o = s.drinkingModeOdds;
    if (!drinking || !o || !(data.drinks || []).length) return { drink: 0, question: s.questionChance, action: 1 - s.questionChance };
    const total = (o.drink || 0) + (o.question || 0) + (o.action || 0) || 1;
    return { drink: (o.drink || 0) / total, question: (o.question || 0) / total, action: (o.action || 0) / total };
  }

  /** Card modifiers whose tile range (inclusive; maxTile null = no upper limit) covers `tile`. */
  function modifiersForTile(data, tile) {
    return (data.cardModifiers || []).filter((m) => tile >= m.minTile && (m.maxTile == null || tile <= m.maxTile));
  }

  /**
   * At most one modifier per card: one roll in which each modifier eligible for the
   * tile takes `cardModifierChance` (shares are scaled down if they'd exceed 100%).
   * A rolled modifier the card's action isn't marked for is dropped, not rerolled.
   */
  function rollCardModifier(data, action, tile) {
    const eligible = tile == null ? [] : modifiersForTile(data, tile);
    if (!eligible.length) return null;
    const share = Math.min(data.settings.cardModifierChance ?? 0.2, 1 / eligible.length);
    const i = Math.floor(rand() / share);
    const m = eligible[i];
    return m && m.actions.includes(action) ? m.text : null;
  }

  /** Separate roll (untilOrgasm.chance) for the cards in untilOrgasm.cards; stacks with any add-on. */
  function rollUntilOrgasm(data, cell) {
    const u = data.untilOrgasm;
    if (!u || !(u.cards || []).some((c) => c.part === cell.part && c.action === cell.action)) return false;
    return rand() < (u.chance ?? 0.5);
  }

  /**
   * Separate roll (withLube.chance) on Massage and Stroke, except the listed parts.
   * Independent of tile add-ons and Until Orgasm, so all three can land together.
   */
  function rollWithLube(data, cell) {
    const w = data.withLube;
    if (!w || cell.shared) return false;
    if (!(w.actions || []).includes(cell.action)) return false;
    if ((w.excludedParts || []).includes(cell.part)) return false;
    return rand() < (w.chance ?? 0.5);
  }

  /**
   * An action card for the cell. "Until Orgasm" cards have no timer (seconds is null);
   * shared cards move their own `move` (default 0).
   */
  function actionCard(data, cell, receiver, tile) {
    const a = timeRange(data, cell);
    const card = {
      type: "action",
      action: cell.action,
      part: cell.part,
      level: cell.level,
      seconds: randomSeconds(a.minSeconds, a.maxSeconds, data.settings.timeRoundTo),
      move: cell.shared ? cell.move || 0 : moveForLevel(data, cell.level),
      receiverId: receiver.id,
    };
    if (cell.shared) card.shared = true;
    const modifier = rollCardModifier(data, cell.action, tile);
    if (modifier) card.modifier = modifier;
    if (rollUntilOrgasm(data, cell)) { card.untilOrgasm = true; card.seconds = null; }
    if (rollWithLube(data, cell)) card.withLube = true;
    return card;
  }

  /**
   * Draw a card for the given player. Action cards are things the drawer does to
   * their partner, so they are filtered by the partner's gender. `recent` is a
   * list of recent card keys to avoid repeats. With opts.drinking, some draws are
   * drinking cards (every value equally likely, no move, no timer). opts.tile is
   * the drawer's tile, which decides the card modifiers that can apply.
   * opts.tiles is that game's board length: past tiles/2, this player's draw uses
   * the second-half weights. The other player's tile is not consulted.
   */
  function drawCard(data, player, recent, opts) {
    const s = data.settings;
    recent = recent || [];
    const odds = drawOdds(data, opts && opts.drinking);
    const r = rand();
    if (r < odds.drink) return { type: "drink", text: pick(data.drinks), move: 0 };
    if (data.questions.length && r < odds.drink + odds.question) {
      const fresh = data.questions.filter((q) => !recent.includes("Q:" + q));
      const text = pick(fresh.length ? fresh : data.questions);
      return { type: "question", text, level: 1, move: s.questionMove };
    }
    const receiver = partnerOf(data, player);
    let cells = foreplayCells(data, receiver.gender, opts);
    if (!cells.length) cells = foreplayCells(data, receiver.gender);
    const fresh = cells.filter((c) => !recent.includes("A:" + c.action + "|" + c.part));
    const cell = pickCell(fresh.length ? fresh : cells);
    return actionCard(data, cell, receiver, opts && opts.tile);
  }

  /**
   * A card redrawn by a skip keeps the first card's move, whatever its type
   * (so a skipped drinking card locks 0, a skipped question locks its question move).
   */
  function lockMove(card, move) {
    return { ...card, move, moveLocked: true };
  }

  /**
   * Either player may skip the card that's showing. The skip comes off
   * skipperId's own count, and the redraw keeps the first card's move.
   * Returns null when that player has none left; the counts are not changed.
   */
  function applySkip(skips, skipperId, firstMove, redraw) {
    const left = skips && skips[skipperId];
    if (!left || left <= 0) return null;
    return { skips: { ...skips, [skipperId]: left - 1 }, card: lockMove(redraw, firstMove) };
  }

  /** Quick-roll foreplay: any cell, with the receiving player chosen to match the row's gender. */
  function quickForeplay(data) {
    const cell = pickCell(foreplayCells(data, null));
    const eligible = data.players.filter((p) => cell.who.includes(p.gender));
    const receiver = pick(eligible.length ? eligible : data.players);
    const card = actionCard(data, cell, receiver, null);
    delete card.move;
    return card;
  }

  /** Final position: probability of each cell = position weight x modifier weight. */
  function rollSex(data) {
    const cells = [];
    for (const p of data.sex.positions) {
      for (const m of data.sex.modifiers) cells.push({ position: p.name, modifier: m.name, weight: p.weight * m.weight });
    }
    const c = weightedPick(cells, (x) => x.weight);
    const total = cells.reduce((s, x) => s + x.weight, 0) || 1;
    return { position: c.position, modifier: c.modifier, chance: c.weight / total };
  }

  function rollStake(data) { return pick(data.stakes); }

  function segmentsCross(a, b, c, d) {
    const o = (p, q, r) => Math.sign((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x));
    return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0;
  }

  function pointSegmentDist(p, a, b) {
    const dx = b.x - a.x, dy = b.y - a.y;
    const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy)));
    return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
  }

  function segmentGap(a, b, c, d) {
    if (segmentsCross(a, b, c, d)) return 0;
    return Math.min(pointSegmentDist(a, c, d), pointSegmentDist(b, c, d), pointSegmentDist(c, a, b), pointSegmentDist(d, a, b));
  }

  /** How many ladders and chutes a new board gets: each independently random in its min..max. */
  function jumpCounts(settings) {
    const range = (min, max, fixed) => (min != null && max != null ? randInt(min, max) : fixed ?? 2);
    return {
      ladders: range(settings.minLadders, settings.maxLadders, settings.ladders),
      chutes: range(settings.minChutes, settings.maxChutes, settings.chutes),
    };
  }

  // Minimum distance (board units) between any two jumps, so they never touch or overlap.
  const MIN_JUMP_GAP = 50;

  /**
   * Board of n tiles (1 = start, n = finish) with the given numbers of ladders
   * (go up) and chutes (go down). Jumps never cross or run close together, and
   * no tile is the endpoint of more than one jump.
   */
  function generateBoard(settings, cols, counts) {
    cols = cols || 5;
    const { ladders, chutes } = counts || jumpCounts(settings);
    const kinds = [];
    for (let i = 0; i < Math.max(ladders, chutes); i++) {
      if (i < ladders) kinds.push("ladder");
      if (i < chutes) kinds.push("chute");
    }
    for (let attempt = 0; attempt < 1000; attempt++) {
      const n = randInt(settings.minTiles, settings.maxTiles);
      const board = { tiles: n, cols, jumps: [] };
      const used = new Set([1, n]);
      const center = (t) => tileCenter(board, t);
      // Jumps span 1-2 rows and shift exactly one column, so they run diagonally
      // between tiles instead of covering the tiles of the rows they cross.
      const fits = (from, to) => {
        if (Math.abs(to - from) < 4) return false;
        const a = center(from), b = center(to);
        const rows = Math.abs(a.y - b.y) / GEOM.rowGap;
        if (rows < 1 || rows > 2 || Math.abs(a.x - b.x) !== GEOM.spacing) return false;
        return board.jumps.every((j) => segmentGap(a, b, center(j.from), center(j.to)) >= MIN_JUMP_GAP);
      };
      const tryAdd = (kind) => {
        const options = [];
        for (let from = 2; from < n; from++) {
          if (used.has(from)) continue;
          for (let to = 2; to < n; to++) {
            if (used.has(to) || (kind === "ladder" ? to <= from : to >= from)) continue;
            if (fits(from, to)) options.push([from, to]);
          }
        }
        if (!options.length) return false;
        const [from, to] = pick(options);
        used.add(from); used.add(to);
        board.jumps.push({ kind, from, to });
        return true;
      };
      if (kinds.every(tryAdd)) return board;
    }
    throw new Error(`Could not fit ${ladders} ladders and ${chutes} chutes on a board with these settings`);
  }

  /** Apply a move. Returns the path of tiles visited, final tile, any jump taken, and whether the player won. */
  function applyMove(board, from, steps) {
    const path = [];
    let pos = from;
    for (let i = 0; i < steps && pos < board.tiles; i++) path.push(++pos);
    const jump = board.jumps.find((j) => j.from === pos) || null;
    if (jump) pos = jump.to;
    return { path, end: pos, jump, won: pos >= board.tiles };
  }

  /*
   * Board geometry (SVG units): tiles sit on a serpentine track. Each run of
   * `cols` tiles is straight, and runs are joined by half-circle U-turns, so
   * the track reads as one continuous winding path from START to FINISH.
   */
  const GEOM = { spacing: 100, rowGap: 120, marginX: 90, marginY: 70 };

  function boardSize(board) {
    const rows = Math.ceil(board.tiles / board.cols);
    return {
      width: GEOM.marginX * 2 + (board.cols - 1) * GEOM.spacing,
      height: GEOM.marginY * 2 + (rows - 1) * GEOM.rowGap,
      rows,
    };
  }

  function tileCenter(board, tile) {
    const { height } = boardSize(board);
    const idx = tile - 1;
    const r = Math.floor(idx / board.cols);
    let c = idx % board.cols;
    if (r % 2 === 1) c = board.cols - 1 - c;
    return { x: GEOM.marginX + c * GEOM.spacing, y: height - GEOM.marginY - r * GEOM.rowGap, row: r };
  }

  /** SVG path for the track through every tile in order, with arcs at the row ends. */
  function trackPath(board) {
    let d = "";
    for (let t = 1; t <= board.tiles; t++) {
      const p = tileCenter(board, t);
      if (t === 1) { d += `M${p.x},${p.y}`; continue; }
      const prev = tileCenter(board, t - 1);
      if (prev.row === p.row) d += ` L${p.x},${p.y}`;
      else d += ` A${GEOM.rowGap / 2},${GEOM.rowGap / 2} 0 0 ${prev.row % 2 === 0 ? 0 : 1} ${p.x},${p.y}`;
    }
    return d;
  }

  const api = {
    setRandom, randInt, pick, weightedPick, copiesOf, foreplayCells, randomSeconds, moveForLevel, partnerOf,
    cardKey, drawOdds, modifiersForTile, rollCardModifier, rollUntilOrgasm, rollWithLube, drawCard, lockMove, applySkip, quickForeplay, rollSex, rollStake, generateBoard, jumpCounts, applyMove, tileCenter, boardSize, trackPath, GEOM,
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Logic = api;
})(typeof window !== "undefined" ? window : globalThis);

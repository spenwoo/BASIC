/* Pure game rules: no DOM access, so this file also runs under Node for tests. */
(function (root) {
  "use strict";

  let rand = Math.random;

  function setRandom(fn) { rand = fn || Math.random; }
  function randInt(min, max) { return min + Math.floor(rand() * (max - min + 1)); }
  function pick(list) { return list[Math.floor(rand() * list.length)]; }
  function clamp(x, lo, hi) { return Math.max(lo, Math.min(hi, x)); }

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

  function maxLevel(data) {
    let m = 1;
    for (const bp of data.bodyParts) for (const k in bp.actions) m = Math.max(m, bp.actions[k]);
    return m;
  }

  /** Every allowed body part x action cell whose "who" column includes the gender (or all cells if gender is null). */
  function foreplayCells(data, gender) {
    const cells = [];
    for (const bp of data.bodyParts) {
      if (gender && !bp.who.includes(gender)) continue;
      for (const action in bp.actions) {
        cells.push({ part: bp.name, who: bp.who, action, level: bp.actions[action] });
      }
    }
    return cells;
  }

  /** Random whole second count in [min, max] inclusive, rounded to the nearest `step`. */
  function randomSeconds(min, max, step) {
    step = step || 10;
    const t = randInt(Math.round(min), Math.round(max));
    return Math.max(step, Math.round(t / step) * step);
  }

  /**
   * Quasi-random 1-6 move that tracks the cell level: the level is mapped
   * linearly onto 1..6 and then jittered by a triangular +/-1.5.
   */
  function moveForLevel(level, topLevel) {
    topLevel = Math.max(2, topLevel || 9);
    const base = 1 + ((clamp(level, 1, topLevel) - 1) * 5) / (topLevel - 1);
    const jitter = (rand() + rand() - 1) * 1.5;
    return clamp(Math.round(base + jitter), 1, 6);
  }

  function cardKey(card) {
    return card.type === "question" ? "Q:" + card.text : "A:" + card.action + "|" + card.part;
  }

  /** Draw a card for the given player. `recent` is a list of recent card keys to avoid repeats. */
  function drawCard(data, player, recent) {
    const s = data.settings;
    recent = recent || [];
    if (data.questions.length && rand() < s.questionChance) {
      const fresh = data.questions.filter((q) => !recent.includes("Q:" + q));
      const text = pick(fresh.length ? fresh : data.questions);
      return { type: "question", text, level: 1, move: s.questionMove };
    }
    const cells = foreplayCells(data, player.gender);
    const fresh = cells.filter((c) => !recent.includes("A:" + c.action + "|" + c.part));
    const cell = pick(fresh.length ? fresh : cells);
    const a = actionByName(data, cell.action);
    return {
      type: "action",
      action: cell.action,
      part: cell.part,
      level: cell.level,
      seconds: randomSeconds(a.minSeconds, a.maxSeconds, s.timeRoundTo),
      move: moveForLevel(cell.level, maxLevel(data)),
    };
  }

  /** Quick-roll foreplay: any cell, with the receiving player chosen to match the row's gender. */
  function quickForeplay(data) {
    const cell = pick(foreplayCells(data, null));
    const a = actionByName(data, cell.action);
    const eligible = data.players.filter((p) => cell.who.includes(p.gender));
    const receiver = pick(eligible.length ? eligible : data.players);
    return {
      type: "action",
      action: cell.action,
      part: cell.part,
      level: cell.level,
      seconds: randomSeconds(a.minSeconds, a.maxSeconds, data.settings.timeRoundTo),
      receiverId: receiver.id,
    };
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

  /**
   * Board of n tiles (1 = start, n = finish) with exactly `ladders` ladders
   * (go up) and `chutes` chutes (go down). Every jump spans at least one
   * board row, and no tile is the endpoint of more than one jump.
   */
  function segmentsCross(a, b, c, d) {
    const o = (p, q, r) => Math.sign((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x));
    return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0;
  }

  function generateBoard(settings, cols) {
    cols = cols || 6;
    const ladders = settings.ladders ?? 2;
    const chutes = settings.chutes ?? 2;
    for (let attempt = 0; attempt < 500; attempt++) {
      const n = randInt(settings.minTiles, settings.maxTiles);
      const board = { tiles: n, cols, jumps: [] };
      const used = new Set([1, n]);
      const center = (t) => tileCenter(board, t);
      // Jumps span 1-3 rows and drift at most 1 column so they read as up/down, not sideways.
      const fits = (from, to) => {
        if (Math.abs(to - from) < 4) return false;
        const a = center(from), b = center(to);
        const rows = Math.abs(a.y - b.y) / 100;
        if (rows < 1 || rows > 3 || Math.abs(a.x - b.x) > 100) return false;
        return board.jumps.every((j) => !segmentsCross(a, b, center(j.from), center(j.to)));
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
      let ok = true;
      for (let i = 0; i < ladders && ok; i++) ok = tryAdd("ladder");
      for (let i = 0; i < chutes && ok; i++) ok = tryAdd("chute");
      if (ok) return board;
    }
    throw new Error("Could not generate a board with these settings");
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

  /** Tile centre in board units (each tile is 100x100), snaking from the bottom-left. */
  function tileCenter(board, tile) {
    const rows = Math.ceil(board.tiles / board.cols);
    const idx = tile - 1;
    const r = Math.floor(idx / board.cols);
    let c = idx % board.cols;
    if (r % 2 === 1) c = board.cols - 1 - c;
    return { x: c * 100 + 50, y: (rows - 1 - r) * 100 + 50 };
  }

  const api = {
    setRandom, randInt, pick, weightedPick, foreplayCells, randomSeconds, moveForLevel, maxLevel,
    cardKey, drawCard, quickForeplay, rollSex, rollStake, generateBoard, applyMove, tileCenter,
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Logic = api;
})(typeof window !== "undefined" ? window : globalThis);

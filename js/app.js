(function () {
  "use strict";

  const D = window.GAME_DATA;
  const L = window.Logic;
  const SAVE_KEY = "bsic.save";
  const RECORDS_KEY = "bsic.records";
  const $ = (id) => document.getElementById(id);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  if (!D || !L) {
    document.body.innerHTML = '<p style="color:#fff;padding:2rem;font-family:sans-serif">Could not load data/game-data.js. ' +
      "If you edited it, check that the part after <code>window.GAME_DATA =</code> is valid JSON.</p>";
    return;
  }

  const players = D.players;
  const playerById = (id) => players.find((p) => p.id === id);
  const partnerOf = (p) => players.find((x) => x.id !== p.id);
  const possessive = (name) => name + (name.endsWith("s") ? "'" : "'s");

  let game = null;
  let busy = false;

  /* ---------- storage ---------- */

  function loadJSON(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch (e) { return fallback; }
  }
  function saveGame() { if (game) localStorage.setItem(SAVE_KEY, JSON.stringify(game)); }
  function clearSave() { localStorage.removeItem(SAVE_KEY); }
  function loadSave() {
    const g = loadJSON(SAVE_KEY, null);
    if (!g || !g.board || !g.positions || g.winner) return null;
    if (!g.order.every((id) => playerById(id))) return null;
    return g;
  }
  function records() {
    const r = loadJSON(RECORDS_KEY, {});
    r.wins = r.wins || {};
    players.forEach((p) => { r.wins[p.id] = r.wins[p.id] || 0; });
    r.games = r.games || 0;
    r.history = r.history || [];
    return r;
  }

  /* ---------- navigation ---------- */

  function show(name) {
    document.querySelectorAll(".screen:not(#login-screen)").forEach((s) => s.classList.toggle("active", s.id === "screen-" + name));
    if (name === "menu") renderMenu();
  }
  document.addEventListener("click", (e) => {
    const nav = e.target.closest("[data-nav]");
    if (nav) show(nav.dataset.nav);
  });

  /* ---------- menu ---------- */

  function renderMenu() {
    $("tagline").textContent = players.map((p) => p.name).join("  vs  ");
    const save = loadSave();
    $("btn-continue").hidden = !save;
    if (save) {
      const p = playerById(save.order[save.turn]);
      $("continue-info").innerHTML = `${esc(p.name)}'s turn · ${save.turns} turns in<br>Skips left: ${skipsSummary(save)}`;
    }
    const r = records();
    $("standings").innerHTML = players.map((p, i) =>
      `<div class="standing" style="--c:${p.color}">
         <span class="standing-name">${esc(p.name)}</span>
         <span class="standing-wins">${r.wins[p.id]}</span>
         <span class="standing-sub">${r.wins[p.id]}–${r.games - r.wins[p.id]}</span>
       </div>${i === 0 ? '<div class="vs">vs</div>' : ""}`).join("");
    const last = r.history[r.history.length - 1];
    $("standings-meta").textContent = r.games
      ? `${r.games} game${r.games === 1 ? "" : "s"} played · last winner: ${playerById(last.winner)?.name || "?"}`
      : "No games played yet";
    $("btn-mute").textContent = Sound.isMuted() ? "Sound: off" : "Sound: on";
  }

  $("btn-start").addEventListener("click", () => {
    if (loadSave() && !confirm("Start a new game? The paused game will be discarded.")) return;
    $("first-buttons").innerHTML =
      players.map((p) => `<button class="btn" style="--c:${p.color}" data-first="${p.id}">${esc(p.name)}</button>`).join("") +
      `<button class="btn btn-primary" data-first="random">Random</button>`;
    show("setup");
  });
  $("first-buttons").addEventListener("click", (e) => {
    const b = e.target.closest("[data-first]");
    if (!b) return;
    let first = b.dataset.first;
    if (first === "random") first = L.pick(players).id;
    newGame(first);
  });
  $("btn-continue").addEventListener("click", () => {
    game = loadSave();
    if (!game) return renderMenu();
    enterGame();
  });
  $("btn-mute").addEventListener("click", () => { Sound.toggleMute(); renderMenu(); });

  /* ---------- quick-roll reels ---------- */

  const REEL_ITEM = 64;
  const easeOut = (t) => 1 - Math.pow(1 - t, 4);

  /** Reel strip of decoys ending on the pre-chosen result; returns the strip's HTML and final index. */
  function reelHTML(decoys, finalItem) {
    const items = [...decoys, finalItem, ...decoys.slice(0, 2)];
    return { html: `<div class="reel"><div class="reel-strip">${items.map((x) => `<div class="reel-item">${x}</div>`).join("")}</div></div>`, final: decoys.length };
  }

  /** Spin every .reel in `root` to its final index, easing out; reel i stops after durations[i] ms. */
  function spinReels(root, finals, durations) {
    const strips = [...root.querySelectorAll(".reel-strip")];
    const lastIdx = strips.map(() => -1);
    const start = performance.now();
    const place = (el, idx) => { el.style.transform = `translateY(${REEL_ITEM - idx * REEL_ITEM}px)`; };
    strips.forEach((el) => place(el, 0));
    return new Promise((resolve) => {
      function frame(now) {
        let running = false;
        strips.forEach((el, i) => {
          const t = Math.min(1, (now - start) / durations[i]);
          const pos = easeOut(t) * finals[i];
          place(el, pos);
          const idx = Math.floor(pos + 0.5);
          if (idx !== lastIdx[i] && t < 1) { lastIdx[i] = idx; Sound.reelTick(); }
          if (t < 1) running = true;
          else if (!el.classList.contains("stopped")) {
            el.classList.add("stopped");
            el.children[finals[i]].classList.add("hit");
            Sound.reelStop();
          }
        });
        if (running) requestAnimationFrame(frame);
        else resolve();
      }
      requestAnimationFrame(frame);
    });
  }

  const decoys = (n, make) => Array.from({ length: n }, make);
  const foreplayItem = (c) => {
    const r = playerById(c.receiverId);
    return `<b>${esc(actionName(c))}</b><span style="color:${r.color}">${c.shared ? esc(c.part) : `${esc(possessive(r.name))} ${esc(c.part)}`}</span>`;
  };
  const modName = (m) => (m === "No Modifiers" ? "No modifiers" : m);

  let rolling = false;
  $("btn-quick-foreplay").addEventListener("click", async () => {
    if (rolling) return;
    rolling = true;
    const c = L.quickForeplay(D);
    const reel = reelHTML(decoys(26, () => foreplayItem(L.quickForeplay(D))), foreplayItem(c));
    modal(`
      <p class="kicker">Quick Roll · Foreplay</p>
      <div class="reels" id="reels">${reel.html}</div>`);
    await spinReels($("reels"), [reel.final], [3000]);
    await sleep(500);
    closeModal();
    rolling = false;
    openCard({ ...c, move: null }, { quick: true });
  });
  $("btn-quick-sex").addEventListener("click", quickSex);

  async function quickSex() {
    if (rolling) return;
    rolling = true;
    const s = L.rollSex(D);
    const pos = reelHTML(decoys(24, () => `<b>${esc(L.pick(D.sex.positions).name)}</b>`), `<b>${esc(s.position)}</b>`);
    const mod = reelHTML(decoys(30, () => `<span>${esc(modName(L.pick(D.sex.modifiers).name))}</span>`), `<span>${esc(modName(s.modifier))}</span>`);
    modal(`
      <p class="kicker red">Quick Roll · Sex</p>
      <div class="reels two" id="reels">${pos.html}${mod.html}</div>`);
    await spinReels($("reels"), [pos.final, mod.final], [2700, 3300]);
    await sleep(400);
    rolling = false;
    $("modal-body").innerHTML = `
      <p class="kicker red">Quick Roll · Sex</p>
      <div class="finale">${finaleHTML(s)}</div>
      <div class="modal-buttons">
        ${showMeHTML(s.position)}
        <button class="btn btn-red" id="m-again">Roll again</button>
        <button class="btn btn-ghost" id="m-close">Close</button>
      </div>`;
    $("m-again").onclick = quickSex;
    $("m-close").onclick = closeModal;
    bindShowMe();
  }

  /* ---------- game lifecycle ---------- */

  function newGame(firstId) {
    const order = [firstId, ...players.filter((p) => p.id !== firstId).map((p) => p.id)];
    game = {
      v: 1,
      board: L.generateBoard(D.settings, 5),
      positions: Object.fromEntries(players.map((p) => [p.id, 1])),
      order,
      turn: 0,
      turns: 0,
      stake: L.rollStake(D),
      recent: [],
      skips: Object.fromEntries(players.map((p) => [p.id, SKIPS])),
      startedAt: Date.now(),
    };
    saveGame();
    enterGame();
    showStake(true);
  }

  function enterGame() {
    show("game");
    renderBoard();
    renderTurn();
    busy = false;
    if (game.pending) {
      busy = true;
      openCard(game.pending, { quick: false, drawer: current() });
    }
  }

  function current() { return playerById(game.order[game.turn]); }

  const SKIPS = D.settings.skipsPerGame ?? 3;
  /** Saves from before skips existed start with the full count. */
  function skipsLeft(id, g) {
    g = g || game;
    if (!g.skips) g.skips = Object.fromEntries(players.map((p) => [p.id, SKIPS]));
    return g.skips[id] ?? SKIPS;
  }
  function skipsSummary(g) {
    return players.map((q) => `<b style="color:${q.color}">${esc(q.name)} ${skipsLeft(q.id, g)}</b>`).join(" · ");
  }

  function showStake(isStart) {
    modal(`
      <p class="kicker">${isStart ? "New game" : "Game in progress"}</p>
      <h2 class="stake-title">Tonight's stakes</h2>
      <p class="stake-text">${esc(game.stake)}</p>
      <p class="muted">${boardSummary(game.board)} · first to the finish wins</p>
      <div class="modal-buttons"><button class="btn btn-primary" id="m-ok">${isStart ? "Let's play" : "Back to board"}</button></div>`);
    $("m-ok").onclick = closeModal;
  }

  function boardSummary(b) {
    const n = (kind) => b.jumps.filter((j) => j.kind === kind).length;
    const plural = (k, word) => `${k} ${word}${k === 1 ? "" : "s"}`;
    return `${b.tiles} tiles · ${plural(n("ladder"), "ladder")} · ${plural(n("chute"), "chute")}`;
  }

  $("btn-stake").addEventListener("click", () => showStake(false));
  $("btn-pause").addEventListener("click", () => {
    if (busy) return;
    saveGame();
    modal(`
      <p class="kicker">Paused</p>
      <div class="modal-buttons">
        <button class="btn btn-primary" id="m-resume">Resume</button>
        <button class="btn btn-blue" id="m-howto">How to Play</button>
        <button class="btn btn-blue" id="m-settings">Settings</button>
        <button class="btn btn-ghost" id="m-exit">Save &amp; exit to menu</button>
      </div>`);
    $("m-resume").onclick = closeModal;
    $("m-howto").onclick = () => { closeModal(); openHowTo("game"); };
    $("m-settings").onclick = () => openSettings(() => $("btn-pause").click());
    $("m-exit").onclick = () => { closeModal(); show("menu"); };
  });

  $("btn-too-soon").addEventListener("click", () => {
    if (busy || !game || game.winner) return;
    modal(`
      <p class="kicker red">Came too soon</p>
      <h2 class="confirm-title">Are you sure you want to end the game early?</h2>
      <div class="modal-buttons row">
        <button class="btn btn-green" id="m-yes">Yes</button>
        <button class="btn btn-red solid" id="m-no">No</button>
      </div>`);
    $("m-yes").onclick = endEarly;
    $("m-no").onclick = closeModal;
  });

  /* ---------- how to play ---------- */

  let howtoReturn = "menu";
  function openHowTo(from) {
    howtoReturn = from;
    $("howto-body").innerHTML = HowTo.html(D, L, { drinking: Settings.get("drinkingMode") });
    show("howto");
    $("howto-body").scrollTop = 0;
  }
  $("btn-howto").addEventListener("click", () => openHowTo("menu"));
  $("btn-howto-back").addEventListener("click", () => show(howtoReturn));

  let poseFrom = "menu";
  function openPose() {
    const active = document.querySelector(".screen.active");
    const name = active ? active.id.replace(/^screen-/, "") : "menu";
    if (name !== "pose") poseFrom = name;
    showPose(Poses.draw(null));
  }
  function showPose(pose) {
    if (!pose) return;
    const cat = window.POSE_CATALOG || {};
    const people = (pose.people || []).length;
    $("pose-body").innerHTML = `
      <h3 class="pose-name">${esc(pose.name)}</h3>
      ${Poses.figure(pose)}
      ${people > 1 ? `<p class="muted pose-note">Each colour is one person.</p>` : ""}
      <button class="btn btn-ghost" id="btn-pose-skip" type="button">Skip</button>
      <div class="pose-copy">${pose.description.split(/\n\n+/).map((p) => `<p>${esc(p)}</p>`).join("")}</div>
      <p class="muted pose-credit">Positions from the <a href="${esc(cat.url || "")}">${esc(cat.title || "Erotic Pose Catalog")}</a> by ${esc(cat.author || "Ethnic Erotic")}, ${esc(cat.license || "CC BY 4.0")}.</p>`;
    $("btn-pose-skip").onclick = () => showPose(Poses.draw(pose.name));
    show("pose");
    $("pose-body").scrollTop = 0;
  }
  $("btn-pose-back").addEventListener("click", () => show(poseFrom));

  /* ---------- settings ---------- */

  function toggleRow(id, label, on, opts) {
    opts = opts || {};
    return `<label class="setting ${opts.disabled ? "disabled" : ""}" for="${id}">
      <span class="setting-text">
        <span class="setting-label">${label}${opts.badge ? ` <span class="badge">${opts.badge}</span>` : ""}</span>
        ${opts.note ? `<span class="setting-note">${opts.note}</span>` : ""}
      </span>
      <input type="checkbox" class="switch" id="${id}" ${on ? "checked" : ""} ${opts.disabled ? "disabled" : ""}>
    </label>`;
  }

  function drinkNote() {
    const o = L.drawOdds(D, true);
    return `${Math.round(o.drink * 100)}% of draws become drinking cards. Takes effect on the next draw.`;
  }

  function openSettings(onBack) {
    const wl = Settings.wakeLockStatus();
    modal(`
      <p class="kicker">Settings</p>
      <div class="settings-list">
        ${toggleRow("set-sound", "Sound", !Sound.isMuted())}
        <div class="setting test-sound">
          <span class="setting-text">
            <span class="setting-label">Test sound</span>
            <span class="setting-note" id="sound-status"></span>
          </span>
          <button class="btn btn-blue small-btn" id="btn-test-sound">Play</button>
        </div>
        ${toggleRow("set-awake", "Keep screen awake", wl.available && Settings.get("keepAwake"), { disabled: !wl.available, note: esc(wl.note) })}
        ${toggleRow("set-drink", "Drinking Mode", Settings.get("drinkingMode"), { note: drinkNote() })}
        <div class="setting reset" id="reset-row"></div>
      </div>
      <div class="modal-buttons"><button class="btn btn-primary" id="m-done">${onBack ? "Back" : "Done"}</button></div>`);
    const showStatus = () => {
      const st = Sound.status();
      $("sound-status").textContent = !st.supported ? "This browser has no Web Audio support."
        : Sound.isMuted() ? "Sound is off. Turn it on above to hear the game."
        : `Audio ${st.state === "running" ? "ready" : st.state}. Plays the timer-end chime.${st.isIOS ? " If you hear nothing, turn the volume up." : ""}`;
    };
    showStatus();
    $("set-sound").onchange = (e) => { if (e.target.checked === Sound.isMuted()) Sound.toggleMute(); renderMenu(); showStatus(); };
    $("btn-test-sound").onclick = () => {
      Sound.unlock();
      if (Sound.isMuted()) return showStatus();
      Sound.done();
      setTimeout(showStatus, 300);
    };
    $("set-awake").onchange = (e) => Settings.set("keepAwake", e.target.checked);
    $("set-drink").onchange = (e) => Settings.set("drinkingMode", e.target.checked);
    const resetRow = (done) => {
      const r = records();
      $("reset-row").innerHTML = `
        <span class="setting-text">
          <span class="setting-label">Reset standings</span>
          <span class="setting-note">${done ? "Done: standings are back to 0–0. " : ""}Lifetime standings: ${players.map((p) => `${esc(p.name)} ${r.wins[p.id]}`).join(" · ")}</span>
        </span>
        <button class="btn btn-red small-btn" id="btn-reset" ${r.games ? "" : "disabled"}>Reset</button>`;
      $("reset-row").classList.remove("confirming");
      $("btn-reset").onclick = () => {
        $("reset-row").classList.add("confirming");
        $("reset-row").innerHTML = `
          <span class="setting-text"><span class="setting-label">Reset lifetime standings to 0–0?</span>
            <span class="setting-note">This can't be undone.</span></span>
          <span class="confirm-btns">
            <button class="btn btn-red small-btn" id="btn-reset-yes">Reset</button>
            <button class="btn btn-ghost small-btn" id="btn-reset-no">Cancel</button>
          </span>`;
        $("btn-reset-yes").onclick = () => { localStorage.removeItem(RECORDS_KEY); renderMenu(); resetRow(true); };
        $("btn-reset-no").onclick = () => resetRow();
      };
    };
    resetRow();
    $("m-done").onclick = () => { closeModal(); if (onBack) onBack(); };
  }
  $("btn-settings").addEventListener("click", () => openSettings(null));

  /* ---------- board rendering ---------- */

  function renderBoard() {
    const b = game.board;
    const size = L.boardSize(b);
    const svg = $("board");
    svg.setAttribute("viewBox", `0 0 ${size.width} ${size.height}`);
    const ladderTiles = new Set(b.jumps.filter((j) => j.kind === "ladder").map((j) => j.from));
    const chuteTiles = new Set(b.jumps.filter((j) => j.kind === "chute").map((j) => j.from));
    const track = L.trackPath(b);

    let arrows = "";
    for (let t = 1; t < b.tiles; t++) {
      const p = L.tileCenter(b, t), q = L.tileCenter(b, t + 1);
      if (p.row !== q.row) continue;
      const dir = q.x > p.x ? 1 : -1;
      const mx = (p.x + q.x) / 2;
      arrows += `<path class="arrow" d="M${mx - 6 * dir},${p.y - 8} L${mx + 6 * dir},${p.y} L${mx - 6 * dir},${p.y + 8}"></path>`;
    }

    let tiles = "";
    for (let t = 1; t <= b.tiles; t++) {
      const { x, y } = L.tileCenter(b, t);
      const cls = ["tile", t % 2 ? "odd" : "even"];
      const end = t === 1 || t === b.tiles;
      if (t === 1) cls.push("start");
      if (t === b.tiles) cls.push("finish");
      if (ladderTiles.has(t)) cls.push("ladder-foot");
      if (chuteTiles.has(t)) cls.push("chute-top");
      const label = t === 1 ? "START" : t === b.tiles ? "FINISH" : t;
      tiles += `<g class="${cls.join(" ")}"><circle cx="${x}" cy="${y}" r="${end ? 40 : 31}"></circle>
        <text class="${end ? "tile-word" : "tile-num"}" x="${x}" y="${y + (end ? 6 : 8)}">${label}</text></g>`;
    }

    let jumps = "";
    for (const j of b.jumps) {
      const a = L.tileCenter(b, j.from);
      const z = L.tileCenter(b, j.to);
      jumps += j.kind === "ladder" ? ladderSVG(a, z) : chuteSVG(a, z);
    }

    svg.innerHTML = `
      <defs>
        <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="4" result="b"></feGaussianBlur>
          <feMerge><feMergeNode in="b"></feMergeNode><feMergeNode in="SourceGraphic"></feMergeNode></feMerge>
        </filter>
        <linearGradient id="track-grad" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stop-color="#1ea7ff"></stop><stop offset="1" stop-color="#ff2a6d"></stop>
        </linearGradient>
      </defs>
      <path class="track-bed" d="${track}"></path>
      <path class="track-line" d="${track}"></path>
      <g class="arrows">${arrows}</g>
      <g class="tiles">${tiles}</g>
      <g class="jumps" filter="url(#glow)">${jumps}</g>
      <g class="pieces">${players.map((p) =>
        `<g class="piece" id="piece-${p.id}" style="--c:${p.color}">
           <circle r="20" fill="${p.color}"></circle>
           <text y="7">${esc(p.name[0])}</text>
         </g>`).join("")}</g>`;
    placePieces(false);
  }

  /** Shorten a jump so it starts and ends at the tile edges, leaving the numbers visible. */
  function trim(a, z, by) {
    const dx = z.x - a.x, dy = z.y - a.y;
    const len = Math.hypot(dx, dy);
    const ux = dx / len, uy = dy / len;
    return [{ x: a.x + ux * by, y: a.y + uy * by }, { x: z.x - ux * by, y: z.y - uy * by }, ux, uy, len - 2 * by];
  }

  function ladderSVG(from, to) {
    const [a, z, ux, uy, len] = trim(from, to, 24);
    const px = -uy * 12, py = ux * 12;
    let s = `<g class="ladder">
      <line x1="${a.x + px}" y1="${a.y + py}" x2="${z.x + px}" y2="${z.y + py}"></line>
      <line x1="${a.x - px}" y1="${a.y - py}" x2="${z.x - px}" y2="${z.y - py}"></line>`;
    for (let d = 12; d < len - 6; d += 20) {
      const cx = a.x + ux * d, cy = a.y + uy * d;
      s += `<line class="rung" x1="${cx + px}" y1="${cy + py}" x2="${cx - px}" y2="${cy - py}"></line>`;
    }
    return s + "</g>";
  }

  function chuteSVG(from, to) {
    const [a, z] = trim(from, to, 26);
    const dx = z.x - a.x, dy = z.y - a.y;
    const len = Math.hypot(dx, dy);
    const px = (-dy / len) * 22, py = (dx / len) * 22;
    const d = `M${a.x},${a.y} C${a.x + dx * 0.33 + px},${a.y + dy * 0.33 + py} ${a.x + dx * 0.66 - px},${a.y + dy * 0.66 - py} ${z.x},${z.y}`;
    return `<g class="chute"><path class="chute-outer" d="${d}"></path><path class="chute-inner" d="${d}"></path>
      <circle cx="${z.x}" cy="${z.y}" r="8"></circle></g>`;
  }

  function piecePoint(id, tile) {
    const c = L.tileCenter(game.board, tile);
    const sharing = players.filter((p) => game.positions[p.id] === tile);
    if (sharing.length > 1) {
      const i = sharing.findIndex((p) => p.id === id);
      c.x += i === 0 ? -14 : 14;
      c.y += 10;
    } else {
      c.y += 6;
    }
    return c;
  }

  function placePieces(animate) {
    players.forEach((p) => {
      const el = $("piece-" + p.id);
      if (!el) return;
      const { x, y } = piecePoint(p.id, game.positions[p.id]);
      el.classList.toggle("no-anim", !animate);
      el.style.transform = `translate(${x}px, ${y}px)`;
      el.classList.toggle("active", game.order[game.turn] === p.id);
    });
  }

  function renderTurn() {
    const p = current();
    const ti = $("turn-indicator");
    ti.style.setProperty("--c", p.color);
    ti.innerHTML = `<span class="dot"></span><span class="turn-text"><span class="turn-name">${esc(p.name)}'s turn</span><span class="turn-skips">${skipsSummary()}</span></span>`;
    ti.classList.remove("flash");
    void ti.offsetWidth;
    ti.classList.add("flash");
    $("deck").style.setProperty("--c", p.color);
    $("deck-hint").textContent = `${p.name}, tap the deck to draw`;
    $("progress").innerHTML = game.order.map((id) => {
      const q = playerById(id);
      const pct = Math.round(((game.positions[id] - 1) / (game.board.tiles - 1)) * 100);
      return `<div class="prog" style="--c:${q.color}"><span>${esc(q.name)}</span><b>${game.positions[id]}/${game.board.tiles}</b>
        <i style="width:${pct}%"></i></div>`;
    }).join("");
    placePieces(true);
  }

  function toast(msg, kind) {
    const t = $("toast");
    t.textContent = msg;
    t.className = "toast show " + (kind || "");
    clearTimeout(t._h);
    t._h = setTimeout(() => { t.className = "toast"; }, 2200);
  }

  /* ---------- drawing a card ---------- */

  $("deck").addEventListener("click", () => {
    if (busy || !game || game.winner) return;
    busy = true;
    drawFor(current());
  });

  function commitCard(p, card) {
    game.recent = [...game.recent, L.cardKey(card)].slice(-30);
    game.pending = card;
    saveGame();
    Sound.draw();
    openCard(card, { quick: false, drawer: p });
  }

  function drawFor(p) {
    commitCard(p, L.drawCard(D, p, game.recent, { drinking: Settings.get("drinkingMode"), tile: game.positions[p.id], tiles: game.board.tiles }));
  }

  /**
   * Either player may throw the open card away. The skip comes off that player's
   * own count; the same player draws again, and the move stays the first card's.
   */
  function skipCard(skipperId) {
    if (!game || !game.pending) return;
    const drawer = current();
    skipsLeft(skipperId);
    if (game.skips[skipperId] == null) game.skips[skipperId] = SKIPS;
    const redraw = L.drawCard(D, drawer, game.recent, { drinking: Settings.get("drinkingMode"), tile: game.positions[drawer.id], tiles: game.board.tiles });
    const result = L.applySkip(game.skips, skipperId, game.pending.move, redraw);
    if (!result) return;
    game.skips = result.skips;
    renderTurn();
    const left = result.skips[skipperId];
    toast(`${playerById(skipperId).name} skipped · ${left} skip${left === 1 ? "" : "s"} left`);
    commitCard(drawer, result.card);
  }

  const actionLabel = (card) => card.action + (card.withLube ? " with lube" : "");
  const actionName = (card) => actionLabel(card) + (card.untilOrgasm ? " Until Orgasm" : "");
  const lockedChip = (card) => `<span class="chip move locked">Move: ${card.move} (locked from first card)</span>`;

  function cardFrontHTML(card, opts) {
    if (card.type === "drink") {
      const d = opts.drawer;
      return `
        <p class="kicker drink-kicker">Drinking Mode</p>
        <div class="drink-glass" aria-hidden="true"><span></span></div>
        <p class="card-who"><b style="color:${d.color}">${esc(d.name)}</b> drew it</p>
        <p class="card-drink">${esc(card.text)}</p>
        <div class="card-meta">${card.moveLocked ? lockedChip(card) : '<span class="chip drink">No move</span>'}</div>`;
    }
    if (card.type === "question") {
      const d = opts.drawer;
      return `
        <p class="kicker">Question</p>
        <p class="card-who"><b style="color:${d.color}">${esc(d.name)}</b> drew it · you both answer</p>
        <p class="card-question">${esc(card.text)}</p>
        <div class="card-meta">${card.moveLocked ? lockedChip(card) : `<span class="chip move">${esc(d.name)} +${card.move} spaces</span>`}</div>`;
    }
    const receiver = playerById(card.receiverId);
    const giver = partnerOf(receiver);
    const who = card.shared
      ? `<b style="color:${giver.color}">${esc(giver.name)}</b> &amp; <b style="color:${receiver.color}">${esc(receiver.name)}</b>, together`
      : `<b style="color:${giver.color}">${esc(giver.name)}</b>, on <b style="color:${receiver.color}">${esc(receiver.name)}</b>`;
    const moveChip = card.moveLocked ? lockedChip(card)
      : card.move ? `<span class="chip move">+${card.move} space${card.move === 1 ? "" : "s"}</span>`
      : card.move === 0 ? '<span class="chip move">No move</span>' : "";
    return `
      <p class="kicker">${opts.quick ? "Quick Roll · " : ""}Foreplay</p>
      <p class="card-who">${who}</p>
      <p class="card-action">${esc(actionLabel(card))}</p>
      ${card.untilOrgasm ? '<p class="card-until">Until Orgasm</p>' : ""}
      <p class="card-part">${card.shared ? esc(card.part) : `${esc(possessive(receiver.name))} ${esc(card.part)}`}</p>
      ${card.modifier ? `<p class="card-modifier"><span>Add-on</span>${esc(card.modifier)}</p>` : ""}
      <div class="card-meta">
        <span class="chip time">${card.untilOrgasm ? "No timer" : formatTime(card.seconds)}</span>
        ${moveChip}
      </div>`;
  }

  function formatTime(s) {
    return s >= 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}` : `${s}s`;
  }

  function openCard(card, opts) {
    const ov = $("card-overlay");
    ov.hidden = false;
    ov.classList.add("open");
    $("card-stage").hidden = false;
    $("timer-stage").hidden = true;
    const front = $("card-front");
    front.innerHTML = cardFrontHTML(card, opts);
    const cardColor = { question: "#b44dff", drink: "#ffb020" }[card.type];
    front.style.setProperty("--c", cardColor || partnerOf(playerById(card.receiverId)).color);
    front.classList.toggle("drink", card.type === "drink");

    const actions = $("card-actions");
    const untimed = card.type === "question" || card.type === "drink" || !!card.untilOrgasm;
    actions.classList.toggle("bottom", untimed);
    $("card-stage").classList.toggle("question", untimed);
    if (card.type === "drink") {
      actions.innerHTML = `<button class="btn btn-drink big" id="btn-ready">Done</button>`;
      $("btn-ready").onclick = () => finishCard(card, opts);
    } else if (card.type === "question") {
      actions.innerHTML = `<button class="btn btn-primary big" id="btn-ready">We're both done · move on</button>`;
      $("btn-ready").onclick = () => finishCard(card, opts);
    } else if (card.untilOrgasm) {
      actions.innerHTML = `<button class="btn btn-primary big" id="btn-ready">Done</button>`;
      $("btn-ready").onclick = () => { Sound.done(); finishCard(card, opts); };
    } else {
      actions.innerHTML = `<button class="btn btn-primary big pulse" id="btn-ready">Ready?</button>
        ${opts.quick ? '<button class="btn btn-ghost" id="btn-card-close">Close</button>' : ""}`;
      $("btn-ready").onclick = () => runTimer(card, opts);
      if (opts.quick) $("btn-card-close").onclick = closeCard;
    }
    if (!opts.quick) {
      actions.insertAdjacentHTML("beforeend", players.map((q) => {
        const left = skipsLeft(q.id);
        return `<button class="btn btn-ghost skip-btn" type="button" data-skip="${q.id}" ${left ? "" : "disabled"}>Skip (${esc(q.name)}, ${left} left)</button>`;
      }).join(""));
      actions.querySelectorAll("[data-skip]").forEach((btn) => {
        btn.onclick = () => skipCard(btn.dataset.skip);
      });
    }

    const c3d = $("card3d");
    const deck = $("deck").getBoundingClientRect();
    const box = c3d.getBoundingClientRect();
    const fromDeck = !opts.quick && deck.width > 0;
    const dx = fromDeck ? deck.left + deck.width / 2 - (box.left + box.width / 2) : 0;
    const dy = fromDeck ? deck.top + deck.height / 2 - (box.top + box.height / 2) : 140;
    c3d.animate([
      { transform: `translate(${dx}px, ${dy}px) scale(0.35) rotateY(180deg) rotateZ(-8deg)`, opacity: 0.6 },
      { transform: `translate(${dx * 0.3}px, ${dy * 0.3 - 40}px) scale(0.9) rotateY(90deg) rotateZ(-3deg)`, opacity: 1, offset: 0.55 },
      { transform: "none", opacity: 1 },
    ], { duration: 750, easing: "cubic-bezier(.2,.8,.2,1)" });
    actions.animate([{ opacity: 0, transform: "translateY(16px)" }, { opacity: 0, offset: 0.6 }, { opacity: 1, transform: "none" }], { duration: 900 });
  }

  function closeCard() {
    const ov = $("card-overlay");
    ov.classList.remove("open");
    ov.hidden = true;
    releaseWakeLock();
  }

  /* ---------- countdown + timer ---------- */

  const holdWakeLock = () => Settings.holdForTimer(true);
  const releaseWakeLock = () => Settings.holdForTimer(false);

  async function runTimer(card, opts) {
    const receiver = playerById(card.receiverId);
    holdWakeLock();
    $("card-stage").hidden = true;
    const ts = $("timer-stage");
    ts.hidden = false;
    const giver = partnerOf(receiver);
    ts.style.setProperty("--c", giver.color);
    $("timer-label").innerHTML = (card.shared
      ? `<b>${esc(giver.name)} &amp; ${esc(receiver.name)}</b>: ${esc(actionLabel(card))}`
      : `<b>${esc(giver.name)}</b>: ${esc(actionLabel(card))} · ${esc(possessive(receiver.name))} ${esc(card.part)}`) +
      (card.modifier ? `<span class="timer-modifier">${esc(card.modifier)}</span>` : "");
    const ring = $("ring-fg");
    const num = $("ring-num");
    const CIRC = 2 * Math.PI * 88;
    ring.style.strokeDasharray = CIRC;
    ring.style.strokeDashoffset = 0;
    $("timer-buttons").style.visibility = "hidden";

    for (let n = D.settings.countdownSeconds || 3; n > 0; n--) {
      num.textContent = n;
      num.className = "ring-num count";
      void num.offsetWidth;
      num.classList.add("bump");
      Sound.tick();
      await sleep(1000);
    }
    Sound.go();
    num.className = "ring-num";
    $("timer-buttons").style.visibility = "visible";

    const total = card.seconds * 1000;
    let remaining = total;
    let last = performance.now();
    let paused = false;
    let skip = false;
    const pauseBtn = $("btn-timer-pause");
    pauseBtn.textContent = "Pause";
    pauseBtn.onclick = () => { paused = !paused; pauseBtn.textContent = paused ? "Resume" : "Pause"; ts.classList.toggle("paused", paused); };
    $("btn-timer-skip").onclick = () => { skip = true; };

    await new Promise((resolve) => {
      function frame(now) {
        const dt = now - last;
        last = now;
        if (!paused) remaining -= dt;
        if (skip) remaining = 0;
        const secs = Math.max(0, Math.ceil(remaining / 1000));
        num.textContent = formatTime(secs);
        ring.style.strokeDashoffset = CIRC * (1 - Math.max(0, remaining) / total);
        if (remaining <= 0) return resolve();
        requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    });

    ts.classList.remove("paused");
    num.textContent = "Time!";
    num.className = "ring-num done";
    Sound.done();
    if (navigator.vibrate) navigator.vibrate([120, 80, 120]);
    $("timer-buttons").style.visibility = "hidden";
    await sleep(1300);
    finishCard(card, opts);
  }

  async function finishCard(card, opts) {
    closeCard();
    if (opts.quick) return;
    delete game.pending;
    if (card.move) await movePlayer(current(), card.move);
    else endTurn();
  }

  /* ---------- movement + turns ---------- */

  async function movePlayer(p, steps) {
    const res = L.applyMove(game.board, game.positions[p.id], steps);
    for (const tile of res.path) {
      game.positions[p.id] = tile;
      placePieces(true);
      Sound.step();
      await sleep(320);
    }
    if (res.jump) {
      const up = res.jump.kind === "ladder";
      toast(up ? `Ladder! ${p.name} climbs to ${res.jump.to}` : `Chute! ${p.name} slides to ${res.jump.to}`, up ? "blue" : "red");
      up ? Sound.ladder() : Sound.chute();
      await sleep(450);
      game.positions[p.id] = res.jump.to;
      $("piece-" + p.id).classList.add("jumping");
      placePieces(true);
      await sleep(900);
      $("piece-" + p.id).classList.remove("jumping");
    }
    if (res.won) { game.turns++; return win(p); }
    endTurn();
  }

  function endTurn() {
    game.turns++;
    game.turn = (game.turn + 1) % game.order.length;
    saveGame();
    renderTurn();
    busy = false;
  }

  /* ---------- end of game ---------- */

  function recordWin(p, extra) {
    game.winner = p.id;
    clearSave();
    const r = records();
    r.wins[p.id]++;
    r.games++;
    r.history.push({ winner: p.id, at: Date.now(), turns: game.turns, ...extra });
    r.history = r.history.slice(-50);
    localStorage.setItem(RECORDS_KEY, JSON.stringify(r));
  }

  /** "Came too soon": the game ends now and settings.cameTooSoonWinner takes the win. */
  function endEarly() {
    const p = playerById(D.settings.cameTooSoonWinner) || players.find((x) => x.gender === "F") || players[1];
    recordWin(p, { early: true });
    Sound.win();
    modal(`
      <p class="kicker red">Game ended early · ${game.turns} turn${game.turns === 1 ? "" : "s"}</p>
      <h2 class="win-title" style="--c:${p.color}">${esc(p.name)} wins!</h2>
      <div class="stake-box">
        <p class="muted">${esc(p.name)} gets · ${esc(partnerOf(p).name)} delivers</p>
        <p class="stake-text">${esc(game.stake)}</p>
      </div>
      <div class="modal-buttons">
        <button class="btn btn-primary" id="m-again">Play again</button>
        <button class="btn btn-ghost" id="m-menu">Main menu</button>
      </div>`);
    $("m-again").onclick = () => { closeModal(); $("btn-start").click(); };
    $("m-menu").onclick = () => { closeModal(); game = null; show("menu"); };
  }

  function win(p) {
    recordWin(p);
    Sound.win();
    const loser = partnerOf(p);
    modal(`
      <p class="kicker">Game over · ${game.turns} turns</p>
      <h2 class="win-title" style="--c:${p.color}">${esc(p.name)} wins!</h2>
      <div class="stake-box">
        <p class="muted">${esc(p.name)} gets · ${esc(loser.name)} delivers</p>
        <p class="stake-text">${esc(game.stake)}</p>
      </div>
      <div id="finale-slot" class="finale"></div>
      <div class="modal-buttons" id="win-buttons">
        <button class="btn btn-red big pulse" id="m-finale">Roll the finale</button>
      </div>`);
    $("m-finale").onclick = rollFinale;
    busy = false;
  }

  async function rollFinale() {
    const slot = $("finale-slot");
    $("win-buttons").innerHTML = "";
    const result = L.rollSex(D);
    for (let i = 0; i < 16; i++) {
      slot.innerHTML = finaleHTML({ position: L.pick(D.sex.positions).name, modifier: L.pick(D.sex.modifiers).name }, true);
      Sound.step();
      await sleep(60 + i * 12);
    }
    slot.innerHTML = finaleHTML(result);
    Sound.done();
    $("win-buttons").innerHTML = `
      ${showMeHTML(result.position)}
      <button class="btn btn-primary" id="m-again">Play again</button>
      <button class="btn btn-ghost" id="m-menu">Main menu</button>`;
    bindShowMe();
    $("m-again").onclick = () => { closeModal(); $("btn-start").click(); };
    $("m-menu").onclick = () => { closeModal(); game = null; show("menu"); };
  }

  /** Only the "try a new position" result offers the catalog. Other finales stay as they are. */
  function showMeHTML(position) {
    const ready = window.Poses && Poses.wantsCatalog(position) && Poses.available() > 0;
    return ready ? `<button class="btn btn-primary" id="m-show-pose" type="button">Show me!</button>` : "";
  }
  function bindShowMe() {
    const btn = $("m-show-pose");
    if (btn) btn.onclick = openPose;
  }

  function finaleHTML(s, spinning) {
    const mod = s.modifier === "No Modifiers" ? "No modifiers" : s.modifier;
    const motion = spinning ? "" : " land";
    return `<p class="muted">Tonight's finale</p>
      <p class="finale-pos${motion}">${esc(s.position)}</p>
      <p class="finale-mod${motion}">${esc(mod)}</p>
      ${s.chance != null ? `<p class="muted small">${(s.chance * 100).toFixed(s.chance < 0.01 ? 2 : 1)}% chance</p>` : ""}`;
  }

  /* ---------- modal ---------- */

  function modal(html) {
    $("modal-body").innerHTML = html;
    $("modal").hidden = false;
    $("modal").classList.add("open");
  }
  function closeModal() {
    $("modal").hidden = true;
    $("modal").classList.remove("open");
  }

  /* ---------- PWA (only when served over http/https) ---------- */

  if (location.protocol.startsWith("http")) {
    const link = document.createElement("link");
    link.rel = "manifest";
    link.href = "manifest.webmanifest";
    document.head.appendChild(link);
    if ("serviceWorker" in navigator) {
      const updating = !!navigator.serviceWorker.controller;
      navigator.serviceWorker.addEventListener("controllerchange", () => {
        // A new version took over; show it now unless that would interrupt a game.
        if (updating && $("screen-menu").classList.contains("active") && !$("modal").classList.contains("open")) location.reload();
      });
      navigator.serviceWorker.register("sw.js").catch(() => {});
    }
  }

  window.addEventListener("resize", () => { if (game && $("screen-game").classList.contains("active")) placePieces(false); });
  show("menu");
})();

/*
 * Renders the How to Play page: the wording comes from data/how-to-play.js, the live
 * numbers and lists ({{placeholders}}) from data/game-data.js.
 */
(function (root) {
  "use strict";

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const pct = (x) => {
    const p = x * 100;
    return (p >= 10 || Number.isInteger(p) ? Math.round(p) : p.toFixed(1)) + "%";
  };
  const fmtSecs = (s) => (s >= 60 && s % 60 === 0 ? `${s / 60} min` : `${s}s`);
  const range = (min, max, fixed) => (min != null && max != null ? (min === max ? `${min}` : `${min}–${max}`) : `${fixed ?? 2}`);

  /** Placeholder values: `inline` are plain text, `blocks` are HTML that sits on its own line. */
  function values(D, L, opts) {
    const s = D.settings;
    const drinking = !!(opts && opts.drinking);
    const odds = L.drawOdds(D, drinking);
    const [a, b] = D.players;
    const partner = (p) => D.players.find((x) => x.id !== p.id);
    const step = s.timeRoundTo || 10;
    const roundTime = (t) => Math.max(step, Math.round(t / step) * step);

    const addOns = [];
    for (const m of D.cardModifiers || []) {
      const r = m.maxTile == null ? `${m.minTile}+` : `${m.minTile}–${m.maxTile}`;
      const group = addOns.find(([k]) => k === r);
      if (group) group[1].push(m.text); else addOns.push([r, [m.text]]);
    }

    const usedLevels = new Set();
    D.bodyParts.forEach((bp) => Object.values(bp.actions).forEach((lv) => usedLevels.add(String(lv != null && typeof lv === "object" ? lv.level : lv))));
    const levels = Object.keys(s.moveRanges || {}).sort((x, y) => x - y);
    const moveRows = levels.map((lv) => {
      const [lo, hi] = s.moveRanges[lv];
      return `<tr class="${usedLevels.has(lv) ? "" : "unused"}"><td>${lv}</td><td>${lo === hi ? lo : `${lo}–${hi}`}</td></tr>`;
    }).join("");

    const chips = (list, label) => `<div class="htp-chips">${list.map((x) => `<span class="htp-chip">${label(x)}</span>`).join("")}</div>`;
    const weighted = (list) => {
      const total = list.reduce((t, x) => t + x.weight, 0) || 1;
      return chips([...list].sort((x, y) => y.weight - x.weight), (x) => `${esc(x.name)} <i>${pct(x.weight / total)}</i>`);
    };
    const cardLine = (p) => {
      const q = partner(p);
      const cells = L.foreplayCells(D, q.gender);
      const n = cells.reduce((t, c) => t + (c.copies || 1), 0);
      return `<li><b style="color:${p.color}">${esc(p.name)}</b> draws cards for <b style="color:${q.color}">${esc(q.name)}</b>'s body (${n} possible cards) and does the action to ${esc(q.name)}.</li>`;
    };
    const sixtyNine = (D.sharedCards || []).find((c) => c.action === "69");

    return {
      flags: { drinking, addOns: addOns.length > 0 },
      inline: {
        player1: a.name, player2: b.name,
        minTiles: s.minTiles, maxTiles: s.maxTiles,
        ladders: range(s.minLadders, s.maxLadders, s.ladders), chutes: range(s.minChutes, s.maxChutes, s.chutes),
        actionPct: pct(odds.action), questionPct: pct(odds.question), drinkPct: pct(odds.drink),
        skips: s.skipsPerGame ?? 3,
        minTime: fmtSecs(roundTime(Math.min(...D.actions.map((x) => x.minSeconds)))),
        maxTime: fmtSecs(roundTime(Math.max(...D.actions.map((x) => x.maxSeconds)))),
        timeStep: step, countdownSeconds: s.countdownSeconds, questionMove: s.questionMove,
        addOnPct: pct(s.cardModifierChance ?? 0.2),
        stakeCount: D.stakes.length, positionCount: D.sex.positions.length, finaleModifierCount: D.sex.modifiers.length,
        drinkCount: (D.drinks || []).length,
        untilOrgasmPct: pct((D.untilOrgasm && D.untilOrgasm.chance) ?? 0.5),
        withLubePct: pct((D.withLube && D.withLube.chance) ?? 0.5),
        sixtyNineCopies: sixtyNine ? L.copiesOf(sixtyNine) : 1,
        tooSoonWinner: (D.players.find((p) => p.id === s.cameTooSoonWinner) || b).name,
      },
      blocks: {
        cardLines: `<ul>${cardLine(a)}${cardLine(b)}</ul>`,
        addOnList: `<ul>${addOns.map(([r, list]) => `<li><b>Tiles ${r}</b>: ${list.map(esc).join(" · ")}</li>`).join("")}</ul>`,
        drinkChips: chips(D.drinks || [], esc),
        moveTable: `<table class="htp-table"><thead><tr><th>Level</th><th>Spaces</th></tr></thead><tbody>${moveRows}</tbody></table>` +
          (levels.some((lv) => !usedLevels.has(lv)) ? '<p class="muted small">Dimmed levels aren\'t on any card yet.</p>' : ""),
        positionChips: weighted(D.sex.positions),
        finaleModifierChips: weighted(D.sex.modifiers),
      },
    };
  }

  /** A box holding one of these blocks gets the matching look. */
  const BLOCK_STYLES = { drinkChips: "drink" };

  /** The page text format described at the top of data/how-to-play.js. */
  function render(src, v) {
    const text = src.replace(/\{\{#if (\w+)\}\}([\s\S]*?)\{\{\/if\}\}/g, (m, flag, body) => (v.flags[flag] ? body : ""));
    const inline = (s) => s
      .replace(/\{\{(\w+)\}\}/g, (m, k) => (k in v.inline ? esc(v.inline[k]) : `<mark class="htp-unknown" title="Unknown placeholder">${esc(m)}</mark>`))
      .replace(/\*\*(.+?)\*\*/g, "<b>$1</b>")
      .replace(/\*(.+?)\*/g, "<i>$1</i>");

    const sections = [];
    let cur = null, para = [], list = [];
    const out = (html) => {
      if (!cur) { cur = { title: "", body: "" }; sections.push(cur); }
      cur.body += html;
    };
    const flushPara = () => { if (para.length) out(`<p>${para.join(" ")}</p>`); para = []; };
    const flushList = () => { if (list.length) out(`<ul>${list.map((x) => `<li>${x}</li>`).join("")}</ul>`); list = []; };
    const flush = () => { flushPara(); flushList(); };
    for (const raw of text.split("\n")) {
      const line = raw.trim();
      const block = line.match(/^\{\{(\w+)\}\}$/);
      if (line.startsWith("## ")) { flush(); cur = { title: inline(line.slice(3).trim()), body: "" }; sections.push(cur); }
      else if (!line) flush();
      else if (block && block[1] in v.blocks) {
        flush();
        out(v.blocks[block[1]]);
        if (block[1] in BLOCK_STYLES) cur.cls = BLOCK_STYLES[block[1]];
      }
      else if (line.startsWith("- ")) { flushPara(); list.push(inline(line.slice(2))); }
      else { flushList(); para.push(inline(line)); }
    }
    flush();
    return sections.filter((s) => s.title || s.body)
      .map((s) => `<section class="htp-card${s.cls ? " " + s.cls : ""}">${s.title ? `<h3>${s.title}</h3>` : ""}${s.body}</section>`).join("\n");
  }

  function html(D, L, opts) {
    const src = root.HOW_TO_PLAY;
    if (typeof src !== "string") {
      return `<section class="htp-card"><h3>How to Play couldn't load</h3><p>Check <b>data/how-to-play.js</b>: keep its first and last lines as they were,
        and don't use the backtick character ( \` ) in the text.</p></section>`;
    }
    return render(src, values(D, L, opts));
  }

  root.HowTo = { html, render, values };
})(typeof window !== "undefined" ? window : globalThis);

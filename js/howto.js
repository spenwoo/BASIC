/* Builds the How to Play page from the game data, so the numbers follow data/game-data.js. */
(function (root) {
  "use strict";

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const pct = (x) => {
    const p = x * 100;
    return (p >= 10 || Number.isInteger(p) ? Math.round(p) : p.toFixed(1)) + "%";
  };
  const fmtSecs = (s) => (s >= 60 && s % 60 === 0 ? `${s / 60} min` : `${s}s`);

  const range = (min, max, fixed) => (min != null && max != null ? (min === max ? `${min}` : `${min}–${max}`) : `${fixed ?? 2}`);

  function html(D, L, opts) {
    const s = D.settings;
    const drinking = !!(opts && opts.drinking);
    const odds = L.drawOdds(D, drinking);
    const p100 = (x) => Math.round(x * 100);
    const addOns = [];
    for (const m of D.cardModifiers || []) {
      const r = m.maxTile == null ? `${m.minTile}+` : `${m.minTile}–${m.maxTile}`;
      const group = addOns.find(([k]) => k === r);
      if (group) group[1].push(m.text); else addOns.push([r, [m.text]]);
    }
    const [a, b] = D.players;
    const partner = (p) => D.players.find((x) => x.id !== p.id);
    const step = s.timeRoundTo || 10;
    const roundTime = (t) => Math.max(step, Math.round(t / step) * step);
    const minT = roundTime(Math.min(...D.actions.map((x) => x.minSeconds)));
    const maxT = roundTime(Math.max(...D.actions.map((x) => x.maxSeconds)));

    const cardLine = (p) => {
      const q = partner(p);
      const n = L.foreplayCells(D, q.gender).length;
      return `<li><b style="color:${p.color}">${esc(p.name)}</b> draws cards for <b style="color:${q.color}">${esc(q.name)}</b>'s body (${n} possible cards) and does the action to ${esc(q.name)}.</li>`;
    };

    const usedLevels = new Set();
    D.bodyParts.forEach((bp) => Object.values(bp.actions).forEach((lv) => usedLevels.add(String(lv))));
    const levels = Object.keys(s.moveRanges || {}).sort((x, y) => x - y);
    const moveRows = levels.map((lv) => {
      const [lo, hi] = s.moveRanges[lv];
      return `<tr class="${usedLevels.has(lv) ? "" : "unused"}"><td>${lv}</td><td>${lo === hi ? lo : `${lo}–${hi}`}</td></tr>`;
    }).join("");

    const posTotal = D.sex.positions.reduce((t, p) => t + p.weight, 0) || 1;
    const modTotal = D.sex.modifiers.reduce((t, m) => t + m.weight, 0) || 1;
    const chips = (list, total) => [...list].sort((x, y) => y.weight - x.weight)
      .map((x) => `<span class="htp-chip">${esc(x.name)} <i>${pct(x.weight / total)}</i></span>`).join("");

    return `
      <section class="htp-card">
        <h3>Objective</h3>
        <p>Race ${esc(a.name)} vs ${esc(b.name)} along a winding track of <b>${s.minTiles}–${s.maxTiles} tiles</b>.
        The first to reach <b>FINISH</b> wins. You don't need an exact count; passing it counts.</p>
      </section>

      <section class="htp-card">
        <h3>The board</h3>
        <ul>
          <li>Every game gets a new random board with <b>${range(s.minLadders, s.maxLadders, s.ladders)} ladders</b> and <b>${range(s.minChutes, s.maxChutes, s.chutes)} chutes</b>, each count picked at random. Tap ★ in a game to see this board's counts.</li>
          <li><span class="blue-t">Ladders</span>: land on a tile with a <span class="blue-t">blue ring</span> and you climb up.</li>
          <li><span class="red-t">Chutes</span>: land on a tile with a <span class="red-t">red ring</span> and you slide back down.</li>
          <li>Follow the arrows: the track snakes back and forth from START to FINISH.</li>
        </ul>
      </section>

      <section class="htp-card">
        <h3>Your turn: draw a card</h3>
        <p>Tap the deck. <b>${p100(odds.action)}%</b> of draws are foreplay cards and <b>${p100(odds.question)}%</b> are question cards${
          drinking ? `, and <b>${p100(odds.drink)}%</b> are <span class="drink-t">drinking cards</span> (Drinking Mode is on)` : ""}.
        On foreplay cards the drawer always acts <i>on their partner</i>:</p>
        <ul>${cardLine(a)}${cardLine(b)}</ul>
      </section>

      <section class="htp-card">
        <h3>Timers</h3>
        <ul>
          <li>Each foreplay card has a time between <b>${fmtSecs(minT)}</b> and <b>${fmtSecs(maxT)}</b>, always a multiple of ${step} seconds.</li>
          <li>Tap <b>Ready?</b> for a <b>${s.countdownSeconds}-second countdown</b>, then the timer runs. You can pause it or tap <b>Done early</b>.</li>
          <li>At zero a chime plays, your piece moves, and it's your partner's turn.</li>
        </ul>
      </section>

      <section class="htp-card">
        <h3>Question cards</h3>
        <p>No timer: you <b>both</b> answer the question. When you're both done, tap
        <b>We're both done · move on</b>. The drawer moves <b>${s.questionMove} spaces</b>.</p>
      </section>
${addOns.length ? `
      <section class="htp-card">
        <h3>Add-ons</h3>
        <p>Further along the track, a foreplay card can come with an <span class="addon-t">add-on</span>, shown on the card.
        It depends on the tile you draw from: each add-on listed for that tile has a <b>${p100(s.cardModifierChance ?? 0.2)}%</b> chance,
        never more than one per card, and only with actions it fits.</p>
        <ul>${addOns.map(([r, list]) => `<li><b>Tiles ${r}</b>: ${list.map(esc).join(" · ")}</li>`).join("")}</ul>
      </section>
` : ""}
${drinking ? `
      <section class="htp-card drink">
        <h3>Drinking cards</h3>
        <p>Drinking Mode is on in Settings. A drinking card has no timer and nobody moves: do what it says, tap <b>Done</b>,
        and it's your partner's turn. Each of these is equally likely:</p>
        <div class="htp-chips">${D.drinks.map((d) => `<span class="htp-chip">${esc(d)}</span>`).join("")}</div>
      </section>
` : ""}
      <section class="htp-card">
        <h3>How far you move</h3>
        <p>Every foreplay card has a hidden level (it isn't shown on the card). Hotter cards have higher levels and move you further,
        a random number of spaces within the range below.</p>
        <table class="htp-table"><thead><tr><th>Level</th><th>Spaces</th></tr></thead><tbody>${moveRows}</tbody></table>
        ${[...levels].some((lv) => !usedLevels.has(lv)) ? '<p class="muted small">Dimmed levels aren\'t on any card yet.</p>' : ""}
      </section>

      <section class="htp-card">
        <h3>Stakes and the finale</h3>
        <ul>
          <li>At the start one <b>game stake</b> is rolled from ${D.stakes.length}: what the winner gets and the loser delivers. Tap ★ during the game to see it.</li>
          <li>When someone wins, tap <b>Roll the finale</b> to pick tonight's position (${D.sex.positions.length} options) and a modifier (${D.sex.modifiers.length} options), weighted by these chances:</li>
        </ul>
        <div class="htp-chips">${chips(D.sex.positions, posTotal)}</div>
        <div class="htp-chips">${chips(D.sex.modifiers, modTotal)}</div>
      </section>

      <section class="htp-card">
        <h3>Standings, saving and quick rolls</h3>
        <ul>
          <li>Every win counts toward the <b>lifetime standings</b> on the main menu.</li>
          <li>The game saves after every turn. Use ☰ to pause, and <b>Continue Game</b> to pick it back up.</li>
          <li><b>Quick Roll</b> on the menu gives a random foreplay card (with its timer) or a random position without playing a game.</li>
        </ul>
      </section>`;
  }

  root.HowTo = { html };
})(window);

/* Stick figures for the Erotic Pose Catalog. No photos: COCO-17 keypoints only. */
(function (root) {
  "use strict";

  let rand = Math.random;
  function setRandom(fn) { rand = fn || Math.random; }

  /** The sheet's "try something we don't already list" finale. */
  function wantsCatalog(name) {
    const n = String(name || "").trim().toLowerCase().replace(/\s+/g, " ");
    return n === "try a brand new position" || n === "choose a new position";
  }

  function poses() {
    return (root.POSE_CATALOG && root.POSE_CATALOG.poses) || [];
  }

  /** One catalog position, not the one just shown when there is another. */
  function draw(except) {
    const all = poses();
    const pool = except && all.length > 1 ? all.filter((p) => p.name !== except) : all;
    if (!pool.length) return null;
    return pool[Math.floor(rand() * pool.length)];
  }

  const BONES = [
    [0, 1], [0, 2], [1, 3], [2, 4],
    [5, 6],
    [5, 7], [7, 9], [6, 8], [8, 10],
    [5, 11], [6, 12], [11, 12],
    [11, 13], [13, 15], [12, 14], [14, 16],
  ];
  const COLORS = ["#2de2ff", "#ff6b98", "#c084ff", "#ffd34d", "#7dffb2"];

  /** SVG stick figure. Points are [x, y] in the catalog's top-left frame, or null. */
  function figure(pose) {
    const people = (pose.people || []).map((person) => (person.points || []).map((p) => (
      p && Number.isFinite(p[0]) && Number.isFinite(p[1]) ? { x: p[0], y: p[1] } : null
    )));
    const pts = people.flat().filter(Boolean);
    if (!pts.length) return "";
    let minX = Math.min(...pts.map((p) => p.x));
    let maxX = Math.max(...pts.map((p) => p.x));
    let minY = Math.min(...pts.map((p) => p.y));
    let maxY = Math.max(...pts.map((p) => p.y));
    const span = Math.max(maxX - minX, maxY - minY, 0.2);
    const pad = span * 0.12;
    minX -= pad; maxX += pad; minY -= pad; maxY += pad;
    const w = maxX - minX;
    const h = maxY - minY;
    const stroke = Math.min(w, h) * 0.018;
    let body = "";
    people.forEach((joints, i) => {
      const color = COLORS[i % COLORS.length];
      for (const [a, b] of BONES) {
        const p = joints[a];
        const q = joints[b];
        if (!p || !q) continue;
        body += `<line x1="${p.x}" y1="${p.y}" x2="${q.x}" y2="${q.y}" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round"/>`;
      }
      const nose = joints[0];
      if (nose) {
        body += `<circle cx="${nose.x}" cy="${nose.y}" r="${stroke * 2.4}" fill="none" stroke="${color}" stroke-width="${stroke * 0.85}"/>`;
      }
      for (const p of joints) {
        if (!p) continue;
        body += `<circle cx="${p.x}" cy="${p.y}" r="${stroke * 0.7}" fill="${color}"/>`;
      }
    });
    return `<svg class="pose-fig" viewBox="${minX} ${minY} ${w} ${h}" role="img" aria-label="Stick figure">${body}</svg>`;
  }

  const api = { setRandom, wantsCatalog, draw, figure };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Poses = api;
})(typeof window !== "undefined" ? window : globalThis);

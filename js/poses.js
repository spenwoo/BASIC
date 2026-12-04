/* Diagrams for the Erotic Pose Catalog. No photos: COCO-17 keypoints only.
   The position page draws composition_code MF (one man and one woman). */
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

  /** Catalog field composition_code. MF is the one-man, one-woman couple. */
  const COUPLE = "MF";

  function couplePoses() {
    return poses().filter((p) => p.composition_code === COUPLE);
  }

  function available() {
    return couplePoses().length;
  }

  /** One male/female position, not the one just shown when there is another. */
  function draw(except) {
    const all = couplePoses();
    const pool = except && all.length > 1 ? all.filter((p) => p.name !== except) : all;
    if (!pool.length) return null;
    return pool[Math.floor(rand() * pool.length)];
  }

  const COLORS = ["#2de2ff", "#ff6b98", "#c084ff", "#ffd34d", "#7dffb2"];
  const INK = "#07091a";

  function n(v) {
    return String(Math.round(v * 1000) / 1000);
  }

  function pt(p) {
    return p && Number.isFinite(p[0]) && Number.isFinite(p[1]) ? { x: p[0], y: p[1] } : null;
  }

  function dist(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  function mid(a, b) {
    if (a && b) return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    return a || b || null;
  }

  function centroid(list) {
    const pts = list.filter(Boolean);
    if (!pts.length) return null;
    return {
      x: pts.reduce((s, p) => s + p.x, 0) / pts.length,
      y: pts.reduce((s, p) => s + p.y, 0) / pts.length,
    };
  }

  /** Round-capped stroke. A chain bends through each joint, so the pieces meet. */
  function stroke(cls, points, color, width) {
    const pts = points.filter(Boolean);
    if (pts.length < 2) return "";
    const d = pts.map((p, i) => `${i ? "L" : "M"} ${n(p.x)} ${n(p.y)}`).join(" ");
    const common = `d="${d}" fill="none" stroke-linecap="round" stroke-linejoin="round"`;
    return `<path class="${cls}" ${common} stroke="${INK}" stroke-width="${n(width * 1.42)}"/>` +
      `<path class="${cls}" ${common} stroke="${color}" stroke-width="${n(width)}"/>`;
  }

  function dot(cls, p, color, r) {
    if (!p) return "";
    return `<circle class="${cls}" cx="${n(p.x)}" cy="${n(p.y)}" r="${n(r)}" fill="${color}" stroke="${INK}" stroke-width="${n(r * 0.28)}"/>`;
  }

  /** Side-on templates stack the two sides. Draw one limb until the pair actually splits. */
  function limbChains(a, b, limbW) {
    let spread = 0;
    let paired = false;
    for (let i = 0; i < a.length; i++) {
      if (a[i] && b[i]) {
        spread = Math.max(spread, dist(a[i], b[i]));
        paired = true;
      }
    }
    if (paired && spread < limbW * 0.9) return [a.map((p, i) => mid(p, b[i]))];
    const root = mid(a[0], b[0]);
    const left = a.slice();
    const right = b.slice();
    if (root && a[0] && b[0] && dist(a[0], b[0]) < limbW * 1.25) {
      left[0] = root;
      right[0] = root;
    }
    return [left, right];
  }

  /**
   * One person. These templates are side-on, so the left and right joints sit
   * almost on top of each other. The torso and head get a real thickness from
   * the spine length; the keypoints alone are only a hairline.
   */
  function person(joints, color, cover) {
    const j = joints.map(pt);
    const shoulder = mid(j[5], j[6]);
    const hip = mid(j[11], j[12]);
    const face = [j[0], j[1], j[2], j[3], j[4]].filter(Boolean);
    const faceC = centroid(face);
    const torsoLen = shoulder && hip ? Math.max(dist(shoulder, hip), 0.04) : 0.2;
    const limbW = torsoLen * 0.1;
    const torsoW = torsoLen * 0.36;
    let headR = torsoLen * 0.2;
    if (faceC) {
      let spread = 0;
      for (const p of face) spread = Math.max(spread, dist(faceC, p));
      headR = Math.max(headR, spread * 1.85);
    }
    const headC = faceC || shoulder || hip;

    let limbs = "";
    let bends = "";
    const pairs = [
      [[j[11], j[13], j[15]], [j[12], j[14], j[16]]],
      [[j[5], j[7], j[9]], [j[6], j[8], j[10]]],
    ];
    for (const [a, b] of pairs) {
      for (const chain of limbChains(a, b, limbW)) {
        limbs += stroke("pose-limb", chain, color, limbW);
        for (const p of chain) if (p) cover(p, limbW / 2);
        const bend = chain[1];
        if (bend && !insideBody(bend)) {
          bends += dot("pose-joint", bend, color, limbW * 0.42);
          cover(bend, limbW);
        }
      }
    }
    let torso = "";
    if (shoulder && hip) {
      let torsoStart = shoulder;
      if (headC) {
        const reach = dist(shoulder, headC) || 1;
        const push = Math.min(reach * 0.42, headR * 0.55);
        torsoStart = {
          x: shoulder.x + ((headC.x - shoulder.x) / reach) * push,
          y: shoulder.y + ((headC.y - shoulder.y) / reach) * push,
        };
      }
      torso = stroke("pose-torso", [torsoStart, hip], color, torsoW);
      cover(torsoStart, torsoW / 2);
      cover(hip, torsoW / 2);
    }
    let neck = "";
    if (headC && shoulder && dist(shoulder, headC) > headR * 0.35) {
      neck = stroke("pose-neck", [shoulder, headC], color, limbW * 0.7);
      cover(headC, limbW);
    }
    function insideBody(p) {
      if (!shoulder || !hip) return false;
      const dx = hip.x - shoulder.x;
      const dy = hip.y - shoulder.y;
      const len2 = dx * dx + dy * dy || 1;
      const t = Math.max(0, Math.min(1, ((p.x - shoulder.x) * dx + (p.y - shoulder.y) * dy) / len2));
      return Math.hypot(p.x - shoulder.x - t * dx, p.y - shoulder.y - t * dy) < torsoW * 0.42;
    }
    let head = "";
    if (headC) {
      head =
        `<circle class="pose-head" cx="${n(headC.x)}" cy="${n(headC.y)}" r="${n(headR)}" fill="${color}" fill-opacity="0.55" stroke="${INK}" stroke-width="${n(limbW * 0.55)}"/>` +
        `<circle class="pose-head" cx="${n(headC.x)}" cy="${n(headC.y)}" r="${n(headR)}" fill="none" stroke="${color}" stroke-width="${n(limbW * 0.38)}"/>`;
      cover(headC, headR + limbW * 0.35);
      if (j[0]) {
        head += `<circle class="pose-face" cx="${n(j[0].x)}" cy="${n(j[0].y)}" r="${n(Math.max(headR * 0.12, limbW * 0.18))}" fill="#f2f5ff"/>`;
      }
    }
    // Neck and limbs sit under the torso and head so the body reads as one piece.
    return limbs + neck + torso + head + bends;
  }

  /** SVG diagram. Points are [x, y] in the catalog's top-left frame, or null. */
  function figure(pose) {
    const people = pose.people || [];
    const boxes = [];
    function cover(p, r) {
      if (!p) return;
      boxes.push(p.x - r, p.y - r, p.x + r, p.y + r);
    }
    let body = "";
    people.forEach((personData, i) => {
      body += `<g class="pose-person">` + person(personData.points || [], COLORS[i % COLORS.length], cover) + `</g>`;
    });
    if (!boxes.length) return "";
    let minX = Math.min(...boxes.filter((_, i) => i % 2 === 0));
    let minY = Math.min(...boxes.filter((_, i) => i % 2 === 1));
    let maxX = Math.max(...boxes.filter((_, i) => i % 2 === 0));
    let maxY = Math.max(...boxes.filter((_, i) => i % 2 === 1));
    const span = Math.max(maxX - minX, maxY - minY, 0.2);
    const pad = span * 0.08;
    minX -= pad; maxX += pad; minY -= pad; maxY += pad;
    const label = people.length > 1 ? `Diagram of ${people.length} people` : "Diagram of one person";
    return `<svg class="pose-fig" viewBox="${n(minX)} ${n(minY)} ${n(maxX - minX)} ${n(maxY - minY)}" role="img" aria-label="${label}">${body}</svg>`;
  }

  const api = { setRandom, wantsCatalog, draw, figure, available };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Poses = api;
})(typeof window !== "undefined" ? window : globalThis);

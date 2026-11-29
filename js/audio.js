/* All sounds are synthesised with Web Audio, so there are no audio files to load. */
(function (root) {
  "use strict";
  let ctx = null;
  let muted = localStorage.getItem("bsic.muted") === "1";

  function ac() {
    if (!ctx) {
      const AC = root.AudioContext || root.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }

  function tone(freq, start, dur, opts) {
    const c = ac();
    if (!c || muted) return;
    opts = opts || {};
    const t0 = c.currentTime + start;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = opts.type || "sine";
    osc.frequency.setValueAtTime(freq, t0);
    if (opts.to) osc.frequency.exponentialRampToValueAtTime(opts.to, t0 + dur);
    const vol = opts.vol ?? 0.25;
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  const Sound = {
    unlock() { ac(); },
    isMuted() { return muted; },
    toggleMute() {
      muted = !muted;
      localStorage.setItem("bsic.muted", muted ? "1" : "0");
      return muted;
    },
    tick() { tone(880, 0, 0.12, { type: "square", vol: 0.12 }); },
    reelTick() { tone(1500, 0, 0.03, { type: "square", vol: 0.05 }); },
    reelStop() { tone(660, 0, 0.12, { type: "triangle", vol: 0.2 }); tone(990, 0.08, 0.3, { type: "triangle", vol: 0.2 }); },
    go() { tone(1320, 0, 0.25, { type: "square", vol: 0.15 }); },
    draw() { tone(300, 0, 0.18, { type: "triangle", to: 900, vol: 0.15 }); },
    step() { tone(520, 0, 0.06, { type: "triangle", vol: 0.1 }); },
    done() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, i * 0.11, 0.45, { type: "sine", vol: 0.28 }));
    },
    ladder() { tone(330, 0, 0.5, { type: "sawtooth", to: 1320, vol: 0.1 }); },
    chute() { tone(1100, 0, 0.6, { type: "sawtooth", to: 180, vol: 0.1 }); },
    win() {
      [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5].forEach((f, i) => tone(f, i * 0.14, 0.5, { type: "triangle", vol: 0.25 }));
    },
  };
  root.Sound = Sound;
})(window);

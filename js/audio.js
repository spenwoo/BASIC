/*
 * All sounds are synthesised with Web Audio, so there are no audio files to load.
 *
 * Mobile constraints this handles:
 * - An AudioContext only starts (or resumes) inside a user gesture that counts as
 *   "activation": touchend / click / keydown. pointerdown/touchstart do NOT count on iOS.
 *   So every such gesture re-unlocks until the context is running, and again whenever
 *   it gets suspended or "interrupted" (iOS does this on lock, calls, app switching).
 * - iOS treats Web Audio as "ambient" sound, which the ring/silent switch mutes.
 *   Declaring the page's audio session as "playback" (Safari 17+) or, on older iOS,
 *   keeping a silent looping <audio> element playing makes it media playback instead,
 *   which the silent switch doesn't mute.
 */
(function (root) {
  "use strict";
  let ctx = null;
  let muted = localStorage.getItem("bsic.muted") === "1";
  let silentEl = null;
  const nav = root.navigator;
  const isIOS = /iPhone|iPad|iPod/i.test(nav.userAgent) || (nav.platform === "MacIntel" && nav.maxTouchPoints > 1);
  const hasAudioSession = !!(nav.audioSession && "type" in nav.audioSession);

  function getCtx() {
    if (!ctx) {
      const AC = root.AudioContext || root.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      ctx.onstatechange = () => { if (ctx.state === "running") disarmUnlock(); else armUnlock(); };
    }
    return ctx;
  }

  /**
   * 0.5s of 8-bit silence as a WAV data: URL, for the iOS media-playback workaround.
   * Not a blob: URL: looping a blob stalls page timers in WebKit.
   */
  function silentWavUrl() {
    const rate = 8000, n = rate / 2;
    const buf = new ArrayBuffer(44 + n);
    const v = new DataView(buf);
    const str = (o, s) => [...s].forEach((ch, i) => v.setUint8(o + i, ch.charCodeAt(0)));
    str(0, "RIFF"); v.setUint32(4, 36 + n, true); str(8, "WAVE"); str(12, "fmt ");
    v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, rate, true); v.setUint32(28, rate, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true);
    str(36, "data"); v.setUint32(40, n, true);
    for (let i = 0; i < n; i++) v.setUint8(44 + i, 128);
    let bin = "";
    new Uint8Array(buf).forEach((b) => { bin += String.fromCharCode(b); });
    return "data:audio/wav;base64," + btoa(bin);
  }

  function routeAsPlayback() {
    if (hasAudioSession) {
      try { nav.audioSession.type = "playback"; } catch (e) { /* unsupported value */ }
      return;
    }
    if (!isIOS) return;
    if (!silentEl) {
      silentEl = document.createElement("audio");
      silentEl.src = silentWavUrl();
      silentEl.loop = true;
      silentEl.preload = "auto";
      silentEl.setAttribute("playsinline", "");
      silentEl.setAttribute("x-webkit-airplay", "deny");
    }
    if (silentEl.paused) silentEl.play().catch(() => {});
  }

  /** Must run inside an activating gesture. Safe to call repeatedly. */
  function unlock() {
    const c = getCtx();
    if (!c) return;
    if (!muted) routeAsPlayback();
    if (c.state !== "running") c.resume().catch(() => {});
    // Playing a buffer inside the gesture is what actually unlocks output on older iOS.
    const src = c.createBufferSource();
    src.buffer = c.createBuffer(1, 1, 22050);
    src.connect(c.destination);
    src.start(0);
    if (c.state === "running") disarmUnlock();
  }

  const GESTURES = ["touchend", "click", "keydown"];
  let armed = false;
  const onGesture = () => unlock();
  function armUnlock() {
    if (armed) return;
    armed = true;
    GESTURES.forEach((t) => document.addEventListener(t, onGesture, true));
  }
  function disarmUnlock() {
    if (!armed) return;
    armed = false;
    GESTURES.forEach((t) => document.removeEventListener(t, onGesture, true));
  }
  armUnlock();

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      if (ctx && ctx.state !== "running") ctx.resume().catch(() => {});
      if (silentEl && !muted && silentEl.paused) silentEl.play().catch(() => {});
      armUnlock();
    } else if (silentEl) {
      silentEl.pause();
    }
  });

  function tone(freq, start, dur, opts) {
    if (muted) return;
    const c = getCtx();
    if (!c) return;
    if (c.state !== "running") c.resume().catch(() => {});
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
    unlock,
    isMuted() { return muted; },
    toggleMute() {
      muted = !muted;
      localStorage.setItem("bsic.muted", muted ? "1" : "0");
      if (muted && silentEl) silentEl.pause();
      else if (!muted) unlock();
      return muted;
    },
    /** Snapshot for the Settings panel. */
    status() {
      return {
        state: ctx ? ctx.state : "not started",
        supported: !!(root.AudioContext || root.webkitAudioContext),
        route: hasAudioSession ? "audio session: " + nav.audioSession.type : silentEl ? "silent-audio workaround" : "default",
        isIOS,
      };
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

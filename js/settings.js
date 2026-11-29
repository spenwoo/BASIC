/* User settings (persisted in localStorage) and Screen Wake Lock handling. */
(function (root) {
  "use strict";
  const KEY = "bsic.settings";
  const DEFAULTS = { keepAwake: false, drinkingMode: false };

  let values = { ...DEFAULTS };
  try { values = { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || "{}") }; } catch (e) { /* keep defaults */ }

  const nav = root.navigator;
  const isMobile = nav.userAgentData?.mobile ??
    (/Android|iPhone|iPad|iPod|Mobile/i.test(nav.userAgent) || (nav.platform === "MacIntel" && nav.maxTouchPoints > 1));
  const hasApi = "wakeLock" in nav;
  const secure = root.isSecureContext === true;

  /** Whether "Keep screen awake" can be offered here, and why not if it can't. */
  function wakeLockStatus() {
    if (!isMobile) return { available: false, note: "Phones and tablets only." };
    if (!secure) return { available: false, note: "Needs the app opened over https (or localhost). A plain http:// address on your network can't keep the screen awake." };
    if (!hasApi) return { available: false, note: "This browser doesn't support Screen Wake Lock (needs iOS 16.4+ or a recent Chrome / Firefox on Android)." };
    return { available: true, note: "The screen stays on while the app is open." };
  }

  let sentinel = null;
  let timerHold = false;

  function wanted() {
    return timerHold || (values.keepAwake && wakeLockStatus().available);
  }

  async function sync() {
    if (!hasApi) return;
    if (wanted() && document.visibilityState === "visible" && !sentinel) {
      try {
        sentinel = await nav.wakeLock.request("screen");
        sentinel.addEventListener("release", () => { sentinel = null; });
      } catch (e) {
        sentinel = null;
      }
    } else if (!wanted() && sentinel) {
      const s = sentinel;
      sentinel = null;
      s.release().catch(() => {});
    }
  }

  // The browser drops the lock whenever the page is hidden; take it again on return.
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") sync(); });

  root.Settings = {
    get: (k) => values[k],
    set(k, v) {
      values[k] = v;
      localStorage.setItem(KEY, JSON.stringify(values));
      if (k === "keepAwake") sync();
    },
    wakeLockStatus,
    isWakeLockActive: () => !!sentinel,
    /** The countdown timer also keeps the screen on while it runs, whatever the setting. */
    holdForTimer(on) { timerHold = on; sync(); },
    sync,
  };
  sync();
})(window);

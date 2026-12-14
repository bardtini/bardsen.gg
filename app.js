(() => {
  "use strict";

  /* ========================================================================
     1. Constants, DOM References & Utilities
     ======================================================================== */
  const WALLPAPERS = [
    { id: "teal", color: "#008080" },
    { id: "teal-dither", color: "#008080" },
    { id: "grid", color: "#008080" },
    { id: "rivets", color: "#3a6ea5" },
    { id: "midnight", color: "#1b2838" },
    { id: "slate", color: "#3a6ea5" },
    { id: "black", color: "#121212" },
  ];
  const WP_KEY = "bardsen_wallpaper";
  const CRT_KEY = "bardsen_crt";
  const SOUND_KEY = "bardsen_sound";
  const BINDER_KEY = "bardsen_packripper_v1";
  const CORNER_KEY = "bardsen_ss_corners";
  const SS_MODE_KEY = "bardsen_ss_mode";
  const GH_CACHE_KEY = "bardsen_gh_cache_v1";
  const DEFAULT_ORDER = [
    "notepad-window",
    "explorer-window",
    "dialup-window",
    "cmd-window",
    "packripper-window",
  ];
  const SESSION_START = Date.now();
  const MOBILE_MQ = window.matchMedia("(max-width: 960px)");
  const REDUCED_MOTION_MQ = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  );

  const $ = (id) => document.getElementById(id);
  const desktopEl = document.querySelector(".desktop");
  const leftColumn = document.querySelector(".col-left");
  const rightColumn = document.querySelector(".col-right");
  const shortcutsEl = $("desktop-shortcuts");
  const taskbarApps = Array.from(document.querySelectorAll(".taskbar-app"));
  const desktopWindows = Array.from(
    document.querySelectorAll(".desktop .window"),
  );
  const startBtn = $("start-btn");
  const startMenu = $("start-menu");
  const contextMenu = $("context-menu");
  const wpToggle = $("wallpaper-toggle");
  const wpSubmenu = $("wallpaper-submenu");
  const wpSwatch = $("wallpaper-current-swatch");
  const wpArrow = $("wallpaper-arrow");
  const wpOptions = Array.from(document.querySelectorAll(".wp-option"));
  const socialToggle = $("social-toggle");
  const socialSubmenu = $("social-submenu");
  const socialArrow = $("social-arrow");
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  const aboutModal = $("about-modal");
  const aboutOkBtn = $("about-ok-btn");
  const bsodOverlay = $("bsod-overlay");
  const bsodMessageEl = $("bsod-message");
  const screensaverOverlay = $("screensaver-overlay");
  const screensaverCanvas = $("screensaver-canvas");
  const screensaverHint = $("screensaver-hint");
  const modemPopover = $("modem-popover");
  const clockPopover = $("clock-popover");
  const trayModemBtn = $("tray-modem-btn");
  const traySoundBtn = $("tray-sound-btn");
  const traySoundIcon = $("tray-sound-icon");
  const trayCrtBtn = $("tray-crt-btn");
  const clockBtn = $("clock");
  const searchInput = $("social-search");
  const countEl = $("object-count");
  const emptyEl = $("explorer-empty");
  const emptyQueryEl = $("explorer-empty-query");

  function storageGet(key, fallback = null) {
    try {
      const v = localStorage.getItem(key);
      return v === null ? fallback : v;
    } catch (_) {
      return fallback;
    }
  }
  function storageSet(key, val) {
    try {
      localStorage.setItem(key, val);
    } catch (_) {}
  }
  function sessionGet(key) {
    try {
      const raw = sessionStorage.getItem(key);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (Date.now() > parsed.exp) return null;
      return parsed.data;
    } catch (_) {
      return null;
    }
  }
  function sessionSet(key, data, ttlMs) {
    try {
      sessionStorage.setItem(
        key,
        JSON.stringify({ exp: Date.now() + ttlMs, data }),
      );
    } catch (_) {}
  }

  /* ========================================================================
     2. Sound Blaster 16 Web Audio Synth (0 KB Audio Files, Muted by Default)
     ======================================================================== */
  let audioCtx = null;
  let soundEnabled = storageGet(SOUND_KEY, "0") === "1";

  function ensureAudio() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playTone(freq, duration, type = "square", gain = 0.04, delay = 0) {
    if (!soundEnabled) return;
    const ctx = ensureAudio();
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  function playNoise(duration, gain = 0.03, delay = 0, bandFreq = 1800) {
    if (!soundEnabled) return;
    const ctx = ensureAudio();
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buf = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(bandFreq, t0);
    filter.Q.setValueAtTime(2.4, t0);
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    src.connect(filter);
    filter.connect(g);
    g.connect(ctx.destination);
    src.start(t0);
    src.stop(t0 + duration + 0.02);
  }

  const sfx = {
    click() {
      playTone(980, 0.028, "triangle", 0.032);
    },
    open() {
      playTone(523.25, 0.06, "triangle", 0.035, 0);
      playTone(659.25, 0.08, "triangle", 0.035, 0.045);
    },
    close() {
      playTone(440, 0.06, "triangle", 0.03, 0);
      playTone(329.6, 0.07, "triangle", 0.028, 0.045);
    },
    copy() {
      playTone(880, 0.055, "sine", 0.04, 0);
      playTone(1318.5, 0.09, "sine", 0.04, 0.055);
    },
    startup() {
      // Classic lush Win98-inspired major-9th chord
      [261.63, 329.63, 392.0, 493.88, 587.33].forEach((f, idx) => {
        playTone(f, 0.65, "triangle", 0.032, idx * 0.06);
      });
    },
    tear() {
      playNoise(0.22, 0.065, 0, 2600);
      playTone(320, 0.08, "sawtooth", 0.02, 0.05);
    },
    holo() {
      [587.33, 739.99, 880, 1174.66].forEach((f, i) => {
        playTone(f, 0.22, "triangle", 0.045, i * 0.055);
      });
    },
    bsod() {
      playTone(150, 0.35, "sawtooth", 0.05, 0);
      playTone(110, 0.45, "square", 0.045, 0.12);
    },
    modemHandshake() {
      // Compact synthesized V.90 56k dialup handshake (~1.9s)
      if (!soundEnabled) return;
      // 1. Dial tone (350 + 440 Hz)
      playTone(350, 0.22, "sine", 0.028, 0);
      playTone(440, 0.22, "sine", 0.028, 0);
      // 2. Quick DTMF burst
      const dtmf = [
        [697, 1209],
        [770, 1336],
        [852, 1477],
        [941, 1336],
      ];
      dtmf.forEach(([f1, f2], i) => {
        const d = 0.25 + i * 0.085;
        playTone(f1, 0.06, "sine", 0.025, d);
        playTone(f2, 0.06, "sine", 0.025, d);
      });
      // 3. 2100 Hz CED answer tone
      playTone(2100, 0.32, "sine", 0.032, 0.64);
      // 4. V.8bis dual-tone "bong-bong"
      playTone(1375, 0.14, "triangle", 0.035, 1.0);
      playTone(2002, 0.14, "triangle", 0.035, 1.0);
      playTone(1529, 0.14, "triangle", 0.035, 1.18);
      // 5. Bandpass carrier negotiation hiss
      playNoise(0.55, 0.055, 1.35, 1650);
      playTone(1800, 0.48, "sawtooth", 0.015, 1.38);
    },
  };

  function syncSoundUI() {
    traySoundBtn.setAttribute("aria-pressed", String(soundEnabled));
    traySoundBtn.classList.toggle("is-active", soundEnabled);
    traySoundIcon.setAttribute(
      "href",
      soundEnabled ? "#px-speaker-on" : "#px-speaker-off",
    );
    traySoundBtn.title = soundEnabled
      ? "Sound Blaster 16 SFX: ON (click to mute)"
      : "Sound Blaster 16 SFX: Muted (click to enable)";
  }

  function toggleSound(force) {
    soundEnabled = typeof force === "boolean" ? force : !soundEnabled;
    storageSet(SOUND_KEY, soundEnabled ? "1" : "0");
    syncSoundUI();
    if (soundEnabled) sfx.startup();
  }
  traySoundBtn.addEventListener("click", () => toggleSound());
  syncSoundUI();

  /* ========================================================================
     3. Dynamic Age, Click-to-Cycle Profile Photo & Clipboard Helper
     ======================================================================== */
  (function initAge() {
    const bday = new Date("2001-10-15");
    const now = new Date();
    let age = now.getFullYear() - bday.getFullYear();
    const m = now.getMonth() - bday.getMonth();
    if (m < 0 || (m === 0 && now.getDate() < bday.getDate())) age--;
    const el = $("dynamic-age");
    if (el) el.textContent = String(age);
  })();

  const pfpEl = $("profile-pic");
  const totalImages = 2;
  let currentPfp = 1;
  if (pfpEl) {
    pfpEl.addEventListener("click", () => {
      currentPfp = (currentPfp % totalImages) + 1;
      pfpEl.src = `pfp/${currentPfp}.webp`;
      sfx.click();
    });
  }

  async function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (_) {}
    }
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.left = "-9999px";
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch (_) {
      ok = false;
    }
    document.body.removeChild(ta);
    return ok;
  }

  const copyTimers = new WeakMap();
  function wireCopyButton(btn, value, closeMenuAfter = false) {
    btn.addEventListener("click", () => {
      copyText(value).then(() => {
        sfx.copy();
        const labelEl = btn.querySelector(".btn-label") || btn;
        const orig = btn.dataset.defaultLabel || labelEl.textContent;
        labelEl.textContent = "Copied!";
        clearTimeout(copyTimers.get(btn));
        const t = setTimeout(
          () => {
            labelEl.textContent = orig;
            if (closeMenuAfter) closeStartMenu();
          },
          closeMenuAfter ? 650 : 1600,
        );
        copyTimers.set(btn, t);
      });
    });
  }

  document.querySelectorAll("[data-copy-btn]").forEach((btn) => {
    wireCopyButton(btn, btn.dataset.copyBtn, false);
  });
  document.querySelectorAll("[data-start-copy]").forEach((btn) => {
    wireCopyButton(btn, btn.dataset.startCopy, true);
  });

  /* ========================================================================
     4. Wallpaper & CRT Mode Manager
     ======================================================================== */
  let currentWallpaper =
    document.body.dataset.wallpaper || storageGet(WP_KEY, "teal");

  function applyWallpaper(id, persist = true) {
    const found = WALLPAPERS.find((w) => w.id === id) || WALLPAPERS[0];
    currentWallpaper = found.id;
    document.body.dataset.wallpaper = found.id;
    if (themeMeta) themeMeta.setAttribute("content", found.color);
    if (wpSwatch) wpSwatch.style.backgroundColor = found.color;
    wpOptions.forEach((btn) => {
      const check = btn.querySelector(".wp-check");
      if (check) {
        check.textContent = btn.dataset.wallpaper === found.id ? "✓" : "";
      }
    });
    if (persist) storageSet(WP_KEY, found.id);
  }

  function cycleWallpaper() {
    const idx = WALLPAPERS.findIndex((w) => w.id === currentWallpaper);
    const next = WALLPAPERS[(idx + 1) % WALLPAPERS.length];
    applyWallpaper(next.id, true);
    sfx.click();
  }
  applyWallpaper(currentWallpaper, false);

  function syncCrtUI() {
    const on = document.body.classList.contains("crt-mode");
    trayCrtBtn.setAttribute("aria-pressed", String(on));
    trayCrtBtn.classList.toggle("is-active", on);
    trayCrtBtn.title = on
      ? "CRT Mode: ON (click to disable)"
      : "Toggle CRT Display Mode";
  }

  function toggleCrt(force) {
    const next =
      typeof force === "boolean"
        ? force
        : !document.body.classList.contains("crt-mode");
    document.body.classList.toggle("crt-mode", next);
    storageSet(CRT_KEY, next ? "1" : "0");
    syncCrtUI();
    if (next && !REDUCED_MOTION_MQ.matches) {
      document.body.classList.remove("crt-flash");
      void document.body.offsetWidth;
      document.body.classList.add("crt-flash");
      setTimeout(() => document.body.classList.remove("crt-flash"), 260);
    }
    sfx.click();
  }
  trayCrtBtn.addEventListener("click", () => toggleCrt());
  syncCrtUI();

  /* ========================================================================
     5. Tabbed ReadMe.txt + URL Hash Deep-Linking (#overview/#homelab/#rig/#gaming)
     ======================================================================== */
  const VALID_TABS = ["overview", "homelab", "rig", "gaming"];
  const readmeTabItems = Array.from(
    document.querySelectorAll('#readme-tabs menu[role="tablist"] > li'),
  );

  function selectReadmeTab(tabId, updateHash = true) {
    const target = VALID_TABS.includes(tabId) ? tabId : "overview";
    readmeTabItems.forEach((li) => {
      const isSelected = li.dataset.tab === target;
      li.setAttribute("aria-selected", String(isSelected));
      const panel = $(`panel-${li.dataset.tab}`);
      if (panel) panel.hidden = !isSelected;
    });
    if (updateHash && history.replaceState) {
      const newHash = target === "overview" ? "" : `#${target}`;
      if (location.hash !== newHash) {
        history.replaceState(null, "", newHash || location.pathname);
      }
    }
  }

  readmeTabItems.forEach((li, idx) => {
    const btn = li.querySelector("button");
    if (!btn) return;
    btn.addEventListener("click", () => {
      selectReadmeTab(li.dataset.tab, true);
      sfx.click();
    });
    btn.addEventListener("keydown", (e) => {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      e.preventDefault();
      const dir = e.key === "ArrowRight" ? 1 : -1;
      const next =
        readmeTabItems[(idx + dir + readmeTabItems.length) % readmeTabItems.length];
      selectReadmeTab(next.dataset.tab, true);
      const nb = next.querySelector("button");
      if (nb) nb.focus();
    });
  });

  function applyHashTab() {
    const h = location.hash.replace("#", "").toLowerCase();
    if (VALID_TABS.includes(h)) {
      selectReadmeTab(h, false);
      openWindow("notepad-window");
    }
  }
  window.addEventListener("hashchange", applyHashTab);

  /* ========================================================================
     6. Window Manager State Machine (Desktop Tiled + Mobile Single-Window Shell)
     ======================================================================== */
  const winState = {
    status: {
      "notepad-window": "open",
      "explorer-window": "open",
      "dialup-window": "open",
      "cmd-window": "closed",
      "packripper-window": "closed",
    },
    order: [...DEFAULT_ORDER],
    activeId: "notepad-window",
    maximizedId: null,
  };
  const savedScroll = {};

  function getScrollNode(win) {
    return win.querySelector(
      ".explorer-view, .tabpanel-body, .dialup-panel, .cmd-screen",
    );
  }

  function captureVisibleScrolls() {
    desktopWindows.forEach((win) => {
      if (
        !win.classList.contains("is-hidden") &&
        !win.classList.contains("is-mobile-inactive")
      ) {
        const view = getScrollNode(win);
        if (view) savedScroll[win.id] = view.scrollTop;
      }
    });
  }

  function restoreVisibleScrolls() {
    desktopWindows.forEach((win) => {
      if (
        !win.classList.contains("is-hidden") &&
        !win.classList.contains("is-mobile-inactive") &&
        win.id in savedScroll
      ) {
        const view = getScrollNode(win);
        if (view) view.scrollTop = savedScroll[win.id];
      }
    });
  }

  function updateActiveChromeOnly() {
    desktopWindows.forEach((win) => {
      const bar = win.querySelector(".title-bar");
      if (bar) bar.classList.toggle("inactive", win.id !== winState.activeId);
    });
    taskbarApps.forEach((app) => {
      const id = app.dataset.window;
      const isActive =
        id === winState.activeId && winState.status[id] === "open";
      app.classList.toggle("active", isActive);
      app.setAttribute("aria-pressed", String(isActive));
    });
  }

  function animateAppear(el) {
    if (REDUCED_MOTION_MQ.matches) return;
    el.classList.remove("is-appearing");
    void el.offsetWidth;
    el.classList.add("is-appearing");
    setTimeout(() => el.classList.remove("is-appearing"), 140);
  }

  function renderDesktop(newlyOpenedId = null) {
    captureVisibleScrolls();
    const isMobile = MOBILE_MQ.matches;
    const openIds = winState.order.filter(
      (id) => winState.status[id] === "open",
    );
    if (
      winState.maximizedId &&
      winState.status[winState.maximizedId] !== "open"
    ) {
      winState.maximizedId = null;
    }

    const visibleIds = winState.maximizedId ? [winState.maximizedId] : openIds;
    if (!visibleIds.includes(winState.activeId)) {
      winState.activeId = visibleIds[0] || null;
    }

    // Mobile Single-Window Focus Shell: keep activeId as sole visible window in col-left
    const renderedIds =
      isMobile && winState.activeId ? [winState.activeId] : visibleIds;

    desktopWindows.forEach((win) => {
      const isOpenVisible = visibleIds.includes(win.id);
      win.classList.toggle("is-hidden", !isOpenVisible);
      win.classList.toggle(
        "is-mobile-inactive",
        isMobile && isOpenVisible && win.id !== winState.activeId,
      );
      const maxBtn = win.querySelector(
        '.title-bar-controls button[aria-label="Maximize"], .title-bar-controls button[aria-label="Restore"]',
      );
      if (maxBtn) {
        maxBtn.setAttribute(
          "aria-label",
          winState.maximizedId === win.id ? "Restore" : "Maximize",
        );
      }
    });

    if (renderedIds[0]) {
      const leftEl = $(renderedIds[0]);
      if (
        leftEl.parentElement !== leftColumn ||
        leftColumn.firstElementChild !== leftEl
      ) {
        leftColumn.appendChild(leftEl);
      }
    }
    const rightIds = isMobile
      ? visibleIds.filter((id) => id !== renderedIds[0])
      : visibleIds.slice(1);

    rightIds.forEach((id, idx) => {
      const el = $(id);
      if (
        el.parentElement !== rightColumn ||
        rightColumn.children[idx] !== el
      ) {
        rightColumn.appendChild(el);
      }
    });

    leftColumn.classList.toggle("is-empty", renderedIds.length === 0);
    rightColumn.classList.toggle(
      "is-empty",
      isMobile || visibleIds.length <= 1,
    );
    desktopEl.classList.toggle("is-single", renderedIds.length === 1);
    rightColumn.dataset.count = String(
      Math.max(0, isMobile ? 0 : visibleIds.length - 1),
    );
    shortcutsEl.hidden = openIds.length > 0;

    taskbarApps.forEach((app) => {
      const id = app.dataset.window;
      app.classList.toggle("is-minimized", winState.status[id] === "minimized");
      app.classList.toggle("is-closed", winState.status[id] === "closed");
    });

    updateActiveChromeOnly();
    restoreVisibleScrolls();

    if (newlyOpenedId) {
      const el = $(newlyOpenedId);
      if (el) animateAppear(el);
    }
  }

  function openWindow(id, { promote = true, silent = false } = {}) {
    if (!(id in winState.status)) return;
    const wasHidden = winState.status[id] !== "open";
    winState.status[id] = "open";
    if (winState.maximizedId && winState.maximizedId !== id) {
      winState.maximizedId = null;
    }
    if (promote) {
      winState.order = [id, ...winState.order.filter((item) => item !== id)];
    }
    winState.activeId = id;
    renderDesktop(wasHidden ? id : null);
    if (!silent) sfx.open();
    if (id === "cmd-window") {
      setTimeout(() => {
        const ci = $("cmd-input");
        if (ci) ci.focus();
      }, 30);
    }
  }

  function minimizeWindow(id) {
    if (!(id in winState.status)) return;
    captureVisibleScrolls();
    winState.status[id] = "minimized";
    if (winState.maximizedId === id) winState.maximizedId = null;
    renderDesktop();
    sfx.close();
  }

  function closeWindow(id) {
    if (!(id in winState.status)) return;
    captureVisibleScrolls();
    if (id === "cmd-window") stopMatrix();
    winState.status[id] = "closed";
    if (winState.maximizedId === id) winState.maximizedId = null;
    renderDesktop();
    sfx.close();
  }

  function toggleMaximize(id) {
    if (!(id in winState.status)) return;
    winState.status[id] = "open";
    winState.maximizedId = winState.maximizedId === id ? null : id;
    winState.order = [id, ...winState.order.filter((item) => item !== id)];
    winState.activeId = id;
    renderDesktop();
    sfx.click();
  }

  function resetLayout() {
    winState.status["notepad-window"] = "open";
    winState.status["explorer-window"] = "open";
    winState.status["dialup-window"] = "open";
    winState.status["cmd-window"] = "closed";
    winState.status["packripper-window"] = "closed";
    winState.order = [...DEFAULT_ORDER];
    winState.activeId = "notepad-window";
    winState.maximizedId = null;
    renderDesktop();
    sfx.open();
  }

  if (MOBILE_MQ.addEventListener) {
    MOBILE_MQ.addEventListener("change", () => renderDesktop());
  }

  desktopWindows.forEach((win) => {
    const id = win.id;
    win.addEventListener("mousedown", (e) => {
      if (e.target.closest(".title-bar-controls")) return;
      if (winState.activeId !== id) {
        winState.activeId = id;
        updateActiveChromeOnly();
      }
    });
    const titleBar = win.querySelector(".title-bar");
    if (titleBar) {
      titleBar.addEventListener("dblclick", (e) => {
        if (e.target.closest(".title-bar-controls")) return;
        toggleMaximize(id);
      });
    }
    const minBtn = win.querySelector(
      '.title-bar-controls button[aria-label="Minimize"]',
    );
    const maxBtn = win.querySelector(
      '.title-bar-controls button[aria-label="Maximize"]',
    );
    const closeBtn = win.querySelector(
      '.title-bar-controls button[aria-label="Close"]',
    );
    if (minBtn) minBtn.addEventListener("click", () => minimizeWindow(id));
    if (maxBtn) maxBtn.addEventListener("click", () => toggleMaximize(id));
    if (closeBtn) closeBtn.addEventListener("click", () => closeWindow(id));
  });

  taskbarApps.forEach((app) => {
    app.addEventListener("click", () => {
      closeAllPopups();
      const id = app.dataset.window;
      const openIds = winState.order.filter(
        (w) => winState.status[w] === "open",
      );
      if (winState.status[id] !== "open") {
        openWindow(id);
      } else if (
        !MOBILE_MQ.matches &&
        (winState.maximizedId === id ||
          (winState.activeId === id && openIds[0] === id))
      ) {
        minimizeWindow(id);
      } else {
        openWindow(id);
      }
    });
  });

  document.querySelectorAll("[data-open-window]").forEach((btn) => {
    btn.addEventListener("click", () => {
      closeAllPopups();
      openWindow(btn.dataset.openWindow);
    });
  });

  /* ========================================================================
     7. Menus, Right-Click Context Menu, Tray Popovers & About Modal
     ======================================================================== */
  let openMenuWrap = null;
  let lastFocusedEl = null;

  function closeMenuBar() {
    if (!openMenuWrap) return;
    const trig = openMenuWrap.querySelector(".menu-trigger");
    const drop = openMenuWrap.querySelector(".menu-dropdown");
    if (trig) trig.setAttribute("aria-expanded", "false");
    if (drop) drop.hidden = true;
    openMenuWrap = null;
  }

  function openMenuBar(wrap) {
    closeStartMenu();
    closeContextMenu();
    closeTrayPopovers();
    if (openMenuWrap && openMenuWrap !== wrap) closeMenuBar();
    const trig = wrap.querySelector(".menu-trigger");
    const drop = wrap.querySelector(".menu-dropdown");
    if (!trig || !drop) return;
    trig.setAttribute("aria-expanded", "true");
    drop.hidden = false;
    openMenuWrap = wrap;
  }

  function closeStartMenu() {
    if (startMenu.hidden) return;
    startMenu.hidden = true;
    startBtn.classList.remove("open");
    startBtn.setAttribute("aria-expanded", "false");
    wpSubmenu.hidden = true;
    wpToggle.setAttribute("aria-expanded", "false");
    wpArrow.textContent = "▸";
    if (socialSubmenu && socialToggle && socialArrow) {
      socialSubmenu.hidden = true;
      socialToggle.setAttribute("aria-expanded", "false");
      socialArrow.textContent = "▸";
    }
  }

  function openStartMenu() {
    closeMenuBar();
    closeContextMenu();
    closeTrayPopovers();
    startMenu.hidden = false;
    startBtn.classList.add("open");
    startBtn.setAttribute("aria-expanded", "true");
    sfx.click();
    const firstItem = startMenu.querySelector('[role="menuitem"]');
    if (firstItem) firstItem.focus();
  }

  function closeContextMenu() {
    contextMenu.hidden = true;
  }

  function openContextMenu(x, y) {
    closeStartMenu();
    closeMenuBar();
    closeTrayPopovers();
    contextMenu.hidden = false;
    const w = contextMenu.offsetWidth || 180;
    const h = contextMenu.offsetHeight || 220;
    const px = Math.min(x, window.innerWidth - w - 6);
    const py = Math.min(y, window.innerHeight - h - 38);
    contextMenu.style.left = `${Math.max(4, px)}px`;
    contextMenu.style.top = `${Math.max(4, py)}px`;
  }

  function closeTrayPopovers() {
    modemPopover.hidden = true;
    clockPopover.hidden = true;
    trayModemBtn.setAttribute("aria-expanded", "false");
    clockBtn.setAttribute("aria-expanded", "false");
  }

  function closeAllPopups() {
    closeStartMenu();
    closeMenuBar();
    closeContextMenu();
    closeTrayPopovers();
  }

  startBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    if (startMenu.hidden) openStartMenu();
    else closeStartMenu();
  });

  wpToggle.addEventListener("click", () => {
    const nextOpen = wpSubmenu.hidden;
    wpSubmenu.hidden = !nextOpen;
    wpToggle.setAttribute("aria-expanded", String(nextOpen));
    wpArrow.textContent = nextOpen ? "▾" : "▸";
    if (nextOpen && socialSubmenu && socialToggle && socialArrow) {
      socialSubmenu.hidden = true;
      socialToggle.setAttribute("aria-expanded", "false");
      socialArrow.textContent = "▸";
    }
    sfx.click();
  });

  if (socialToggle && socialSubmenu && socialArrow) {
    socialToggle.addEventListener("click", () => {
      const nextOpen = socialSubmenu.hidden;
      socialSubmenu.hidden = !nextOpen;
      socialToggle.setAttribute("aria-expanded", String(nextOpen));
      socialArrow.textContent = nextOpen ? "▾" : "▸";
      if (nextOpen) {
        wpSubmenu.hidden = true;
        wpToggle.setAttribute("aria-expanded", "false");
        wpArrow.textContent = "▸";
      }
      sfx.click();
    });
  }

  wpOptions.forEach((btn) => {
    btn.addEventListener("click", () => {
      applyWallpaper(btn.dataset.wallpaper, true);
      sfx.click();
    });
  });

  startMenu.querySelectorAll("[data-start-action]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const act = btn.dataset.startAction;
      closeStartMenu();
      if (act === "reload") location.reload();
      else if (act === "toggle-crt") toggleCrt();
      else if (act === "screensaver") startScreensaver();
    });
  });

  startMenu.querySelectorAll("a.start-menu-item").forEach((link) => {
    link.addEventListener("click", () => closeStartMenu());
  });

  startMenu.addEventListener("keydown", (e) => {
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) return;
    const items = Array.from(
      startMenu.querySelectorAll('[role="menuitem"]'),
    ).filter((el) => !el.closest("[hidden]"));
    if (!items.length) return;
    e.preventDefault();
    const cur = items.indexOf(document.activeElement);
    let next = 0;
    if (e.key === "ArrowDown") next = (cur + 1) % items.length;
    else if (e.key === "ArrowUp")
      next = (cur - 1 + items.length) % items.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = items.length - 1;
    items[next].focus();
  });

  // Desktop right-click context menu (only on desktop background / empty area)
  document.addEventListener("contextmenu", (e) => {
    if (
      e.target.closest(
        ".window, .taskbar, input, textarea, select, a, button",
      ) &&
      !e.target.closest("#desktop-shortcuts")
    ) {
      return;
    }
    e.preventDefault();
    openContextMenu(e.clientX, e.clientY);
  });

  function desktopRefreshFlicker() {
    sfx.click();
    if (REDUCED_MOTION_MQ.matches) return;
    desktopEl.style.opacity = "0.25";
    setTimeout(() => {
      desktopEl.style.opacity = "";
    }, 150);
  }

  contextMenu.querySelectorAll("[data-ctx-action]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const act = btn.dataset.ctxAction;
      closeContextMenu();
      if (act === "refresh") desktopRefreshFlicker();
      else if (act === "reset-layout") resetLayout();
      else if (act === "open-cmd") openWindow("cmd-window");
      else if (act === "open-packripper") openWindow("packripper-window");
      else if (act === "cycle-wallpaper") cycleWallpaper();
      else if (act === "toggle-crt") toggleCrt();
      else if (act === "launch-screensaver") startScreensaver();
      else if (act === "open-rig") {
        selectReadmeTab("rig", true);
        openWindow("notepad-window");
      }
    });
  });

  // Menu Bars + Arrow Key Navigation
  document.querySelectorAll(".menu-item-wrap").forEach((wrap) => {
    const trig = wrap.querySelector(".menu-trigger");
    trig.addEventListener("click", (e) => {
      e.stopPropagation();
      if (openMenuWrap === wrap) closeMenuBar();
      else openMenuBar(wrap);
    });
    trig.addEventListener("mouseenter", () => {
      if (
        openMenuWrap &&
        openMenuWrap !== wrap &&
        openMenuWrap.parentElement === wrap.parentElement
      ) {
        openMenuBar(wrap);
      }
    });
    wrap.addEventListener("keydown", (e) => {
      if (!openMenuWrap || openMenuWrap !== wrap) return;
      const bar = wrap.parentElement;
      const wraps = Array.from(bar.querySelectorAll(".menu-item-wrap"));
      const idx = wraps.indexOf(wrap);
      const items = Array.from(wrap.querySelectorAll(".menu-dropdown-item"));
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        const dir = e.key === "ArrowRight" ? 1 : -1;
        const nextWrap = wraps[(idx + dir + wraps.length) % wraps.length];
        openMenuBar(nextWrap);
        const nt = nextWrap.querySelector(".menu-trigger");
        if (nt) nt.focus();
      } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        if (!items.length) return;
        e.preventDefault();
        const cur = items.indexOf(document.activeElement);
        const dir = e.key === "ArrowDown" ? 1 : -1;
        const next =
          cur === -1
            ? dir === 1
              ? 0
              : items.length - 1
            : (cur + dir + items.length) % items.length;
        items[next].focus();
      }
    });
  });

  function focusExplorerSearch() {
    openWindow("explorer-window");
    searchInput.focus();
    searchInput.select();
    searchInput.scrollIntoView({ block: "nearest" });
  }

  document.querySelectorAll("[data-menu-action]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const action = btn.dataset.menuAction;
      closeMenuBar();
      if (action === "reset-layout") resetLayout();
      else if (action === "reload") location.reload();
      else if (action === "focus-search") focusExplorerSearch();
      else if (action === "cycle-wallpaper") cycleWallpaper();
      else if (action === "toggle-crt") toggleCrt();
      else if (action === "launch-screensaver") startScreensaver();
      else if (action === "open-about") openAboutModal();
      else if (action === "open-cmd") openWindow("cmd-window");
      else if (action === "open-packripper") openWindow("packripper-window");
      else if (action === "close-notepad") closeWindow("notepad-window");
      else if (action === "copy-discord") {
        copyText("dunl").then(() => sfx.copy());
      } else if (action === "copy-email") {
        copyText("daniel@bardsen.gg").then(() => sfx.copy());
      } else if (action === "copy-smp") {
        copyText("connect.bardsen.org").then(() => sfx.copy());
      }
    });
  });

  // Tray Popovers
  trayModemBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    const opening = modemPopover.hidden;
    closeAllPopups();
    if (opening) {
      modemPopover.hidden = false;
      trayModemBtn.setAttribute("aria-expanded", "true");
      updateModemUptime();
      loadGithubTelemetry();
      sfx.click();
    }
  });

  clockBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    const opening = clockPopover.hidden;
    closeAllPopups();
    if (opening) {
      clockPopover.hidden = false;
      clockBtn.setAttribute("aria-expanded", "true");
      renderClockPopover();
      loadRegionalWeather();
      sfx.click();
    }
  });

  document.querySelectorAll("[data-close-popover]").forEach((btn) => {
    btn.addEventListener("click", closeTrayPopovers);
  });

  $("modem-refresh-btn").addEventListener("click", () => {
    sfx.click();
    refreshAllTelemetry(true);
  });

  // About Modal
  function openAboutModal() {
    closeAllPopups();
    lastFocusedEl = document.activeElement;
    aboutModal.hidden = false;
    aboutOkBtn.focus();
    loadGithubTelemetry();
    sfx.open();
  }
  function closeAboutModal() {
    if (aboutModal.hidden) return;
    aboutModal.hidden = true;
    if (lastFocusedEl && typeof lastFocusedEl.focus === "function") {
      lastFocusedEl.focus();
    }
  }
  document.querySelectorAll("[data-close-about]").forEach((btn) => {
    btn.addEventListener("click", closeAboutModal);
  });
  aboutModal.addEventListener("click", (e) => {
    if (e.target === aboutModal) closeAboutModal();
  });
  aboutModal.addEventListener("keydown", (e) => {
    if (e.key !== "Tab") return;
    const focusables = Array.from(
      aboutModal.querySelectorAll("button:not(:disabled)"),
    );
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  });

  document.addEventListener("click", (e) => {
    if (
      !startMenu.hidden &&
      !startMenu.contains(e.target) &&
      !startBtn.contains(e.target)
    ) {
      closeStartMenu();
    }
    if (openMenuWrap && !openMenuWrap.contains(e.target)) closeMenuBar();
    if (!contextMenu.hidden && !contextMenu.contains(e.target)) {
      closeContextMenu();
    }
    if (
      !modemPopover.hidden &&
      !modemPopover.contains(e.target) &&
      !trayModemBtn.contains(e.target)
    ) {
      modemPopover.hidden = true;
      trayModemBtn.setAttribute("aria-expanded", "false");
    }
    if (
      !clockPopover.hidden &&
      !clockPopover.contains(e.target) &&
      !clockBtn.contains(e.target)
    ) {
      clockPopover.hidden = true;
      clockBtn.setAttribute("aria-expanded", "false");
    }
  });

  /* ========================================================================
     8. Explorer Search + 1-Tap Category Filter
     ======================================================================== */
  let activeCategory = "all";
  const filterBtns = Array.from(document.querySelectorAll(".filter-btn"));
  const spotlightEl = $("explorer-spotlight");

  function runSearchFilter() {
    const raw = searchInput.value;
    const filter = raw.trim().toLowerCase();
    const fieldsets = document.querySelectorAll(
      "#explorer-window .explorer-view fieldset[data-category]",
    );
    let visibleCount = 0;

    if (spotlightEl) {
      spotlightEl.hidden = filter.length > 0 || activeCategory !== "all";
    }

    fieldsets.forEach((fieldset) => {
      const cat = fieldset.dataset.category || "all";
      const catMatch = activeCategory === "all" || cat === activeCategory;
      let hasVisible = false;
      const apps = fieldset.querySelectorAll(".app-icon");
      apps.forEach((app) => {
        const text = (
          app.textContent +
          " " +
          (app.dataset.tooltip || "")
        ).toLowerCase();
        if (catMatch && (!filter || text.includes(filter))) {
          app.style.display = "";
          hasVisible = true;
          visibleCount++;
        } else {
          app.style.display = "none";
        }
      });
      fieldset.style.display = hasVisible ? "" : "none";
    });

    countEl.textContent = `${visibleCount} Object(s)`;
    const isEmpty = visibleCount === 0 && filter.length > 0;
    emptyEl.hidden = !isEmpty;
    if (isEmpty) emptyQueryEl.textContent = raw.trim();
  }

  filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      activeCategory = btn.dataset.filter || "all";
      filterBtns.forEach((b) => {
        const on = b === btn;
        b.classList.toggle("active", on);
        b.setAttribute("aria-pressed", String(on));
      });
      runSearchFilter();
      sfx.click();
    });
  });

  searchInput.addEventListener("input", runSearchFilter);
  searchInput.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && searchInput.value !== "") {
      e.preventDefault();
      e.stopPropagation();
      searchInput.value = "";
      runSearchFilter();
    }
  });
  runSearchFilter();

  /* ========================================================================
     9. Clock, Dual Timezone Popover & Optional Regional Weather
     ======================================================================== */
  let lastClockStr = "";
  let weatherCache = null;

  function formatTz(date, tz) {
    try {
      return new Intl.DateTimeFormat([], {
        timeZone: tz,
        hour: "2-digit",
        minute: "2-digit",
      }).format(date);
    } catch (_) {
      return "--:--";
    }
  }

  function updateClock() {
    const d = new Date();
    const next = d.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
    if (next !== lastClockStr) {
      lastClockStr = next;
      clockBtn.textContent = next;
      const fullDate = d.toLocaleDateString([], {
        weekday: "long",
        month: "short",
        day: "numeric",
        year: "numeric",
      });
      clockBtn.title = `${fullDate} • Norway: ${formatTz(d, "Europe/Oslo")} • US East: ${formatTz(d, "America/New_York")}`;
    }
    if (!clockPopover.hidden) renderClockTimes(d);
    if (!modemPopover.hidden) updateModemUptime();
  }

  function renderClockTimes(d = new Date()) {
    $("tz-no-time").textContent = formatTz(d, "Europe/Oslo");
    $("tz-us-time").textContent = formatTz(d, "America/New_York");
    $("tz-local-time").textContent = d.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
    if (weatherCache) {
      $("tz-no-label").textContent = `Norway (${weatherCache.no})`;
      $("tz-us-label").textContent = `US East (${weatherCache.us})`;
    }
  }

  function renderMiniCalendar(d = new Date()) {
    const y = d.getFullYear();
    const m = d.getMonth();
    const today = d.getDate();
    $("mini-cal-title").textContent = d.toLocaleDateString([], {
      month: "long",
      year: "numeric",
    });
    const grid = $("mini-cal-grid");
    grid.textContent = "";
    ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].forEach((h) => {
      const el = document.createElement("span");
      el.className = "mini-cal-head";
      el.textContent = h;
      grid.appendChild(el);
    });
    const firstDay = new Date(y, m, 1).getDay();
    const daysInMonth = new Date(y, m + 1, 0).getDate();
    for (let i = 0; i < firstDay; i++) {
      const pad = document.createElement("span");
      pad.className = "mini-cal-day is-muted";
      pad.textContent = "";
      grid.appendChild(pad);
    }
    for (let day = 1; day <= daysInMonth; day++) {
      const cell = document.createElement("span");
      cell.className = "mini-cal-day" + (day === today ? " is-today" : "");
      cell.textContent = String(day);
      grid.appendChild(cell);
    }
  }

  function renderClockPopover() {
    const d = new Date();
    renderClockTimes(d);
    renderMiniCalendar(d);
  }

  setInterval(updateClock, 1000);
  updateClock();

  /* ========================================================================
     10. Empirically CORS-Verified Live Telemetry Engine + 56K Modem Blink
     ======================================================================== */
  let totalBytes = 0;
  let txActive = 0;
  let latestSmp = null;

  function formatBytes(n) {
    if (n < 1024) return `${n} B`;
    return `${(n / 1024).toFixed(1)} KB`;
  }

  function updateModemUptime() {
    const sec = Math.floor((Date.now() - SESSION_START) / 1000);
    const h = String(Math.floor(sec / 3600)).padStart(2, "0");
    const m = String(Math.floor((sec % 3600) / 60)).padStart(2, "0");
    const s = String(sec % 60).padStart(2, "0");
    $("modem-uptime").textContent = `${h}:${m}:${s}`;
    $("modem-bytes").textContent = formatBytes(totalBytes);
  }

  function blinkModem(which, ms = 420) {
    const cls = which === "tx" ? "modem-led-tx" : "modem-led-rx";
    trayModemBtn.classList.add(cls);
    setTimeout(() => {
      if (which === "tx" && txActive > 0) return;
      trayModemBtn.classList.remove(cls);
    }, ms);
  }

  async function telemetryFetch(url, { cacheKey, ttlMs = 60000, force = false } = {}) {
    if (!force && cacheKey) {
      const cached = sessionGet(cacheKey);
      if (cached) return { data: cached, headers: null, fromCache: true };
    }
    txActive++;
    trayModemBtn.classList.add("modem-led-tx");
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 4000);
    try {
      const res = await fetch(url, { signal: ctrl.signal });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const text = await res.text();
      totalBytes += text.length;
      blinkModem("rx", 480);
      const data = JSON.parse(text);
      if (cacheKey) sessionSet(cacheKey, data, ttlMs);
      return { data, headers: res.headers, fromCache: false };
    } finally {
      clearTimeout(timer);
      txActive = Math.max(0, txActive - 1);
      if (txActive === 0) trayModemBtn.classList.remove("modem-led-tx");
      if (!modemPopover.hidden) updateModemUptime();
    }
  }

  // Feed 1: Bardsen SMP (api.mcstatus.io -> api.mcsrvstat.us automatic failover)
  async function loadSmpTelemetry(force = false) {
    const pills = document.querySelectorAll("[data-smp-pill]");
    const iconSmp = $("icon-smp");
    const modemCell = $("modem-feed-smp");
    let info = null;
    try {
      const r = await telemetryFetch(
        "https://api.mcstatus.io/v2/status/java/connect.bardsen.org",
        { cacheKey: "bds_smp_v1", ttlMs: 60000, force },
      );
      info = {
        online: !!r.data.online,
        onlinePlayers: r.data.players ? r.data.players.online : 0,
        maxPlayers: r.data.players ? r.data.players.max : 20,
        version: r.data.version ? r.data.version.name_clean : "Paper",
      };
    } catch (_) {
      try {
        const r2 = await telemetryFetch(
          "https://api.mcsrvstat.us/3/connect.bardsen.org",
          { cacheKey: "bds_smp_v1", ttlMs: 120000, force },
        );
        info = {
          online: !!r2.data.online,
          onlinePlayers: r2.data.players ? r2.data.players.online : 0,
          maxPlayers: r2.data.players ? r2.data.players.max : 20,
          version: r2.data.version || "Paper",
        };
      } catch (_) {
        info = null;
      }
    }

    latestSmp = info;
    if (!info) {
      pills.forEach((p) => {
        p.hidden = true;
      });
      modemCell.textContent = "Unavailable";
      return;
    }

    pills.forEach((p) => {
      p.hidden = false;
      p.className =
        "live-pill " + (info.online ? "live-pill--online" : "live-pill--offline");
      p.textContent = info.online
        ? `${info.onlinePlayers}/${info.maxPlayers} online`
        : "Offline";
    });
    if (iconSmp) {
      iconSmp.dataset.tooltip = info.online
        ? `connect.bardsen.org • ${info.onlinePlayers}/${info.maxPlayers} (${info.version})`
        : "connect.bardsen.org • Offline";
    }
    modemCell.textContent = info.online
      ? `Online (${info.onlinePlayers}/${info.maxPlayers})`
      : "Offline";
  }

  // Feed 2: Discord Community Invite v10
  async function loadDiscordTelemetry(force = false) {
    const pill = $("discord-live-pill");
    const icon = $("icon-discord");
    const modemCell = $("modem-feed-discord");
    try {
      const r = await telemetryFetch(
        "https://discord.com/api/v10/invites/d3qaDWXzMu?with_counts=true",
        { cacheKey: "bds_discord_v1", ttlMs: 300000, force },
      );
      const online = r.data.approximate_presence_count;
      const total = r.data.approximate_member_count;
      if (typeof online === "number") {
        pill.hidden = false;
        pill.className = "live-pill live-pill--online";
        pill.textContent = `${online} online`;
        if (icon) {
          icon.dataset.tooltip = `Bardsen Hosting • ${online} online / ${total} members`;
        }
        modemCell.textContent = `${online} online / ${total}`;
      }
    } catch (_) {
      pill.hidden = true;
      modemCell.textContent = "Unavailable";
    }
  }

  // Feed 3: Twitch ON AIR Detector via api.ivr.fi
  async function loadTwitchTelemetry(force = false) {
    const badge = $("twitch-live-badge");
    const icon = $("icon-twitch");
    const modemCell = $("modem-feed-twitch");
    try {
      const r = await telemetryFetch(
        "https://api.ivr.fi/v2/twitch/user?login=bardtini",
        { cacheKey: "bds_twitch_v1", ttlMs: 120000, force },
      );
      const user = Array.isArray(r.data) ? r.data[0] : null;
      if (!user) throw new Error("Empty");
      if (user.stream) {
        badge.hidden = false;
        const game = user.stream.game ? user.stream.game.displayName : "Live";
        const viewers = user.stream.viewersCount || 0;
        if (icon) {
          icon.dataset.tooltip = `LIVE NOW: ${game} (${viewers} watching)`;
        }
        modemCell.textContent = `LIVE (${viewers})`;
      } else {
        badge.hidden = true;
        if (icon) {
          icon.dataset.tooltip = `twitch.tv/BARDTINI • Offline (${user.followers || 0} followers)`;
        }
        modemCell.textContent = "Offline";
      }
    } catch (_) {
      badge.hidden = true;
      modemCell.textContent = "Unavailable";
    }
  }

  // Feed 4: GitHub Build Telemetry (lazy-fetched + 15-min localStorage cache)
  let ghLoaded = false;
  async function loadGithubTelemetry(force = false) {
    if (ghLoaded && !force) return;
    const aboutMeta = $("about-build-meta");
    const ghIcon = $("icon-github");
    const modemCell = $("modem-feed-github");

    if (!force) {
      try {
        const raw = storageGet(GH_CACHE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Date.now() < parsed.exp) {
            ghLoaded = true;
            aboutMeta.textContent = parsed.summary;
            if (ghIcon) ghIcon.dataset.tooltip = parsed.repoTip;
            modemCell.textContent = parsed.short;
            return;
          }
        }
      } catch (_) {}
    }

    try {
      modemCell.textContent = "Checking...";
      const [cRes, rRes] = await Promise.all([
        telemetryFetch(
          "https://api.github.com/repos/bardtini/bardsen.gg/commits?per_page=1",
          { force: true },
        ),
        telemetryFetch(
          "https://api.github.com/users/BARDTINI/repos?sort=updated&per_page=4",
          { force: true },
        ),
      ]);
      const commit = Array.isArray(cRes.data) ? cRes.data[0] : null;
      const sha = commit ? commit.sha.slice(0, 7) : "main";
      const dateStr = commit
        ? new Date(commit.commit.author.date).toLocaleDateString([], {
            month: "short",
            day: "numeric",
            year: "numeric",
          })
        : "";
      let buildNum = "";
      const linkHdr = cRes.headers ? cRes.headers.get("link") : "";
      const m = linkHdr && linkHdr.match(/page=(\d+)>;\s*rel="last"/);
      if (m) buildNum = `Build ${m[1]} · `;
      const repos = Array.isArray(rRes.data) ? rRes.data : [];
      const latestName = repos[0] ? repos[0].name : "bardsen.gg";
      const summary = `${buildNum}${sha}${dateStr ? ` · Updated ${dateStr}` : ""}`;
      const repoTip = `${repos.length} public repos • Latest: ${latestName}`;
      const short = `${buildNum}${sha}`;

      ghLoaded = true;
      aboutMeta.textContent = summary;
      if (ghIcon) ghIcon.dataset.tooltip = repoTip;
      modemCell.textContent = short;
      storageSet(
        GH_CACHE_KEY,
        JSON.stringify({ exp: Date.now() + 900000, summary, repoTip, short }),
      );
    } catch (_) {
      modemCell.textContent = "Rate-limited";
    }
  }

  // Feed 5: Optional Regional Weather (Bergen & Raleigh) lazy-loaded on Clock Popover
  let weatherRequested = false;
  async function loadRegionalWeather() {
    if (weatherRequested) return;
    weatherRequested = true;
    try {
      const r = await telemetryFetch(
        "https://api.open-meteo.com/v1/forecast?latitude=60.391,35.779&longitude=5.322,-78.638&current=temperature_2m",
        { cacheKey: "bds_weather_v1", ttlMs: 900000 },
      );
      if (Array.isArray(r.data) && r.data.length >= 2) {
        const noT = Math.round(r.data[0].current.temperature_2m);
        const usT = Math.round(r.data[1].current.temperature_2m);
        weatherCache = { no: `${noT}°C`, us: `${usT}°C` };
        renderClockTimes();
      }
    } catch (_) {}
  }

  function refreshAllTelemetry(force = false) {
    loadSmpTelemetry(force);
    loadDiscordTelemetry(force);
    loadTwitchTelemetry(force);
    if (force) loadGithubTelemetry(true);
  }

  refreshAllTelemetry(false);
  setInterval(() => {
    if (document.visibilityState === "visible") loadSmpTelemetry(false);
  }, 90000);
  setInterval(() => {
    if (document.visibilityState === "visible") loadTwitchTelemetry(false);
  }, 180000);

  /* ========================================================================
     11. Dialup Me v2.1 Form + Segmented Progress + V.90 56K Modem Audio
     ======================================================================== */
  const form = $("dialup-form");
  const statusLog = $("status");
  const topicSelect = $("dialup-topic");
  const msgInput = $("msg");
  const submitBtn = form.querySelector('button[type="submit"]');
  const dialProgressWrap = $("dialup-progress-wrap");
  const dialProgressBar = $("dialup-progress-bar");
  const defaultSubmitHtml = submitBtn.innerHTML;
  let isDialing = false;

  const TOPIC_PLACEHOLDERS = {
    "General / Say Hi": "Say hi, ask a question, or drop a message...",
    "Bardsen Hosting Inquiry":
      "Tell me what you're hosting (game server, bot, website) and rough player count...",
    "Software Architecture / Consulting":
      "Share project scope, stack, and timeline...",
    "Bardsen SMP / Collab":
      "Drop your Minecraft username, Discord tag, or collab idea...",
  };

  topicSelect.addEventListener("change", () => {
    msgInput.placeholder =
      TOPIC_PLACEHOLDERS[topicSelect.value] ||
      TOPIC_PLACEHOLDERS["General / Say Hi"];
  });

  function setDialProgress(pct) {
    dialProgressWrap.hidden = pct <= 0;
    dialProgressBar.style.setProperty("--progress", `${pct}%`);
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (isDialing) return;
    isDialing = true;
    submitBtn.disabled = true;
    submitBtn.textContent = "DIALING 56K...";
    statusLog.textContent = "STATUS: DIALING 1-800-CONNECT...";
    setDialProgress(22);
    trayModemBtn.classList.add("modem-led-tx", "is-blinking");
    sfx.modemHandshake();

    const data = new FormData(form);
    const stepTimer1 = setTimeout(() => {
      if (isDialing) {
        statusLog.textContent =
          "STATUS: HANDSHAKE ESTABLISHED (56.0 Kbps V.90)...";
        setDialProgress(64);
      }
    }, 550);

    try {
      const response = await fetch(form.action, {
        method: form.method,
        body: data,
        headers: { Accept: "application/json" },
      });
      clearTimeout(stepTimer1);
      if (response.ok) {
        setDialProgress(100);
        statusLog.textContent = "STATUS: PACKET DELIVERED! (200 OK)";
        sfx.copy();
        form.reset();
        msgInput.placeholder = TOPIC_PLACEHOLDERS["General / Say Hi"];
      } else {
        setDialProgress(0);
        statusLog.textContent = "STATUS: ERROR - TRANSMISSION REJECTED";
      }
    } catch (_) {
      clearTimeout(stepTimer1);
      setDialProgress(0);
      statusLog.textContent = "STATUS: ERROR - CONNECTION DROPPED";
    } finally {
      isDialing = false;
      submitBtn.disabled = false;
      submitBtn.innerHTML = defaultSubmitHtml;
      trayModemBtn.classList.remove("modem-led-tx", "is-blinking");
      setTimeout(() => setDialProgress(0), 2200);
    }
  });

  // Ctrl+Enter or Cmd+Enter submits (normal Enter inserts newline cleanly)
  msgInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      if (!isDialing) form.requestSubmit();
    }
  });

  /* ========================================================================
     12. Bardsen-DOS Console (#cmd-window) + Matrix Mode + Recoverable BSOD
     ======================================================================== */
  const cmdScreen = $("cmd-screen");
  const cmdOutput = $("cmd-output");
  const cmdInput = $("cmd-input");
  const matrixCanvas = $("cmd-matrix-canvas");
  const matrixHint = $("cmd-matrix-hint");
  const cmdHistory = [];
  let cmdHistIdx = -1;
  let matrixRaf = null;

  const CMD_NAMES = [
    "help",
    "whoami",
    "neofetch",
    "specs",
    "idrac",
    "docker",
    "ping",
    "games",
    "links",
    "dir",
    "color",
    "matrix",
    "wallpaper",
    "crt",
    "sound",
    "open",
    "screensaver",
    "cls",
    "bsod",
    "exit",
  ];

  function cmdPrint(text, cls = "") {
    const div = document.createElement("div");
    div.className = "cmd-line" + (cls ? ` ${cls}` : "");
    div.textContent = text;
    cmdOutput.appendChild(div);
    cmdScreen.scrollTop = cmdScreen.scrollHeight;
  }

  function cmdBanner() {
    cmdPrint("Bardsen-DOS Version 98.2 [Build 2026]", "cmd-line--cyan");
    cmdPrint("(C) Copyright Daniel Baardsen // bardsen.gg", "cmd-line--muted");
    cmdPrint('Type "help" for commands, or try "neofetch", "idrac", "ping smp", "matrix", "bsod".');
    cmdPrint("");
  }
  cmdBanner();

  function startMatrix() {
    if (REDUCED_MOTION_MQ.matches) {
      cmdPrint("Matrix animation skipped (prefers-reduced-motion active).", "cmd-line--warn");
      return;
    }
    matrixCanvas.hidden = false;
    matrixHint.hidden = false;
    const ctx = matrixCanvas.getContext("2d");
    const rect = cmdScreen.getBoundingClientRect();
    matrixCanvas.width = Math.max(240, Math.floor(rect.width - 4));
    matrixCanvas.height = Math.max(160, Math.floor(rect.height - 4));
    const cols = Math.floor(matrixCanvas.width / 12);
    const drops = Array(cols).fill(1);
    const chars = "01BARDSEN98R730TESLAP40$#%";
    let lastT = 0;

    function tick(t) {
      if (matrixCanvas.hidden) return;
      if (t - lastT > 48) {
        lastT = t;
        ctx.fillStyle = "rgba(0, 0, 0, 0.08)";
        ctx.fillRect(0, 0, matrixCanvas.width, matrixCanvas.height);
        ctx.fillStyle = "#00ff00";
        ctx.font = "12px monospace";
        for (let i = 0; i < drops.length; i++) {
          const ch = chars[Math.floor(Math.random() * chars.length)];
          ctx.fillText(ch, i * 12, drops[i] * 12);
          if (drops[i] * 12 > matrixCanvas.height && Math.random() > 0.96) {
            drops[i] = 0;
          }
          drops[i]++;
        }
      }
      matrixRaf = requestAnimationFrame(tick);
    }
    matrixRaf = requestAnimationFrame(tick);
  }

  function stopMatrix() {
    if (matrixRaf) cancelAnimationFrame(matrixRaf);
    matrixRaf = null;
    matrixCanvas.hidden = true;
    matrixHint.hidden = true;
  }

  matrixCanvas.addEventListener("click", () => {
    stopMatrix();
    cmdInput.focus();
  });

  function triggerBsod(reason) {
    closeAllPopups();
    stopMatrix();
    bsodMessageEl.textContent =
      reason ||
      "A fatal exception 0E has occurred at 0028:C0011E36 in VXD BARDTINI(01) + 00010E36. Tesla P40 overcurrent tripped PSU1.";
    bsodOverlay.hidden = false;
    sfx.bsod();
  }

  function recoverBsod() {
    if (bsodOverlay.hidden) return;
    bsodOverlay.hidden = true;
    desktopRefreshFlicker();
  }
  bsodOverlay.addEventListener("click", recoverBsod);

  function runCommand(raw) {
    const trimmed = raw.trim();
    cmdPrint(`C:\\BARDSEN>${trimmed}`, "cmd-line--accent");
    if (!trimmed) return;
    cmdHistory.unshift(trimmed);
    if (cmdHistory.length > 40) cmdHistory.pop();
    cmdHistIdx = -1;

    const parts = trimmed.split(/\s+/);
    const cmd = parts[0].toLowerCase();
    const arg = parts.slice(1).join(" ").toLowerCase();

    if (cmd === "help" || cmd === "?") {
      cmdPrint("Commands:", "cmd-line--cyan");
      cmdPrint("  neofetch / specs   Show workstation & homelab overview");
      cmdPrint("  idrac              Dell PowerEdge R730 simulated telemetry");
      cmdPrint("  docker ps          List running homelab containers");
      cmdPrint("  ping smp           Ping Bardsen SMP (connect.bardsen.org)");
      cmdPrint("  games / links      List active games or site links");
      cmdPrint("  dir                List virtual C:\\BARDSEN files");
      cmdPrint("  open <app>         Open explorer, notepad, dialup, packs");
      cmdPrint("  wallpaper <theme>  teal | teal-dither | grid | rivets | midnight | slate | black");
      cmdPrint("  crt / sound        Toggle CRT scanlines or Sound Blaster SFX");
      cmdPrint("  color 0a..0f       Change terminal text color");
      cmdPrint("  matrix             Launch green matrix rain");
      cmdPrint("  screensaver [mode] Start Win98 screensaver (pipes | windows | mystify | starfield | bounce)");
      cmdPrint("  bsod               Trigger classic Win98 BSOD");
      cmdPrint("  cls / exit         Clear screen or close prompt");
    } else if (cmd === "whoami") {
      cmdPrint("BARDSEN\\daniel — Software Architect, Bardsen Hosting founder, Norway <-> US.");
    } else if (cmd === "neofetch" || cmd === "specs") {
      cmdPrint("   _____  ___   ", "cmd-line--cyan");
      cmdPrint("  | __  |( _ )  daniel@bardsen.gg", "cmd-line--cyan");
      cmdPrint("  | __ -|/ _ \\  ------------------------");
      cmdPrint("  |_____|\\___/  OS:      Bardsen 98 SE (Static Web)");
      cmdPrint("                Host:    Dell PowerEdge R730 (Unraid)");
      cmdPrint("                Homelab: 2x Xeon E5-2680 v3 | 128 GB ECC | 2x Tesla P40");
      cmdPrint("                Rig:     RX 9070 XT + OLED G6 360Hz | Blade 14 RTX 3070");
      cmdPrint("                Audio:   MOTU M2 + Shure SM7B + FiiO FH3");
      cmdPrint("                Input:   Razer Viper V3 Pro + Keychron K2 HE");
    } else if (cmd === "idrac") {
      cmdPrint("[iDRAC8] Dell PowerEdge R730 — System Health: OK", "cmd-line--accent");
      cmdPrint("  CPU1/CPU2 Temp : 44 C / 46 C   | Fans: 3,120 RPM (Quiet)");
      cmdPrint("  Tesla P40 #0   : 39 C | 24 GB  | llama.cpp Ready");
      cmdPrint("  Tesla P40 #1   : 41 C | 24 GB  | Hermes Sandbox");
      cmdPrint("  Array Storage  : 8x4 TB (32 TB) + 2 TB NVMe Cache");
      cmdPrint("  PSU1 / PSU2    : Wall AC / UPS Protected — Nominal");
    } else if (cmd === "docker" && arg.startsWith("ps")) {
      cmdPrint("CONTAINER        IMAGE                     STATUS", "cmd-line--cyan");
      cmdPrint("plex             lscr.io/plex:latest       Up 42 days");
      cmdPrint("immich-server    ghcr.io/immich:release    Up 42 days");
      cmdPrint("wireguard        lscr.io/wireguard         Up 42 days");
      cmdPrint("rustdesk-hbbs    rustdesk/rustdesk-server  Up 42 days");
      cmdPrint("bardsen-smp      paper:26.3                Up 19 days (connect.bardsen.org)");
      cmdPrint("llama-cpp        local/qwen3.8             Up 7 days (48 GB VRAM)");
    } else if (cmd === "ping") {
      const target = arg === "smp" || !arg ? "connect.bardsen.org" : arg;
      cmdPrint(`Pinging ${target} with 32 bytes of data:`);
      [1, 2, 3, 4].forEach((n) => {
        setTimeout(() => {
          const ms = 11 + Math.floor(Math.random() * 8);
          cmdPrint(`Reply from ${target}: bytes=32 time=${ms}ms TTL=56`);
          if (n === 4 && target === "connect.bardsen.org" && latestSmp) {
            cmdPrint(
              `[LIVE] Bardsen SMP: ${latestSmp.online ? `ONLINE (${latestSmp.onlinePlayers}/${latestSmp.maxPlayers})` : "OFFLINE"}`,
              "cmd-line--accent",
            );
          }
        }, n * 220);
      });
    } else if (cmd === "games") {
      cmdPrint("Active: Fortnite Zero Build, Overwatch 2, League of Legends (NA1), Minecraft (Bardsen SMP), Roblox, Pokemon GO.");
    } else if (cmd === "links") {
      cmdPrint("Projects : bardsen.org | bardsen.org/smp | dan.bardsen.org | github.com/BARDTINI | modrinth.com/user/bardtini");
      cmdPrint("Social   : twitch.tv/BARDTINI | youtube.com/@dunl | tiktok.com/@BARDTINI | snapchat.com/add/bardtini | discord.gg/d3qaDWXzMu");
    } else if (cmd === "dir" || cmd === "ls") {
      cmdPrint(" Volume in drive C is BARDSEN98");
      cmdPrint("  README      TXT      4,096  12-14-26");
      cmdPrint("  EXPLORER    EXE     16,384  12-14-26");
      cmdPrint("  DIALUP      EXE     56,000  12-14-26");
      cmdPrint("  PACKRIP     EXE     98,304  12-14-26");
      cmdPrint("  4 File(s)   174,784 bytes");
    } else if (cmd === "color") {
      const palette = {
        "0a": "#00ff00",
        "0b": "#00ffff",
        "0c": "#ff5555",
        "0d": "#ff55ff",
        "0e": "#ffff55",
        "0f": "#ffffff",
        "07": "#c0c0c0",
      };
      if (palette[arg]) {
        cmdScreen.style.color = palette[arg];
        cmdPrint(`Terminal foreground set to ${arg.toUpperCase()}.`);
      } else {
        cmdPrint("Usage: color 07 | 0a | 0b | 0c | 0d | 0e | 0f", "cmd-line--warn");
      }
    } else if (cmd === "matrix") {
      startMatrix();
    } else if (cmd === "wallpaper" || cmd === "wp") {
      if (WALLPAPERS.some((w) => w.id === arg)) {
        applyWallpaper(arg, true);
        cmdPrint(`Wallpaper switched to "${arg}".`, "cmd-line--accent");
      } else {
        cmdPrint(`Available: ${WALLPAPERS.map((w) => w.id).join(", ")}`, "cmd-line--warn");
      }
    } else if (cmd === "crt") {
      toggleCrt();
      cmdPrint(
        `CRT Mode is now ${document.body.classList.contains("crt-mode") ? "ON" : "OFF"}.`,
      );
    } else if (cmd === "sound") {
      toggleSound();
      cmdPrint(`Sound Blaster 16 SFX is now ${soundEnabled ? "ON" : "MUTED"}.`);
    } else if (cmd === "open") {
      const map = {
        explorer: "explorer-window",
        notepad: "notepad-window",
        readme: "notepad-window",
        dialup: "dialup-window",
        packs: "packripper-window",
        packripper: "packripper-window",
      };
      if (map[arg]) {
        openWindow(map[arg]);
        cmdPrint(`Opened ${arg}.`);
      } else {
        cmdPrint("Usage: open explorer | notepad | dialup | packs", "cmd-line--warn");
      }
    } else if (cmd === "screensaver" || cmd === "ss") {
      if (arg && SS_MODES.some((m) => m.id === arg)) {
        ssMode = arg;
        storageSet(SS_MODE_KEY, ssMode);
      }
      startScreensaver();
    } else if (cmd === "cls" || cmd === "clear") {
      cmdOutput.textContent = "";
    } else if (cmd === "bsod" || (cmd === "rm" && arg.includes("-rf"))) {
      triggerBsod(
        cmd === "rm"
          ? "A fatal exception 0E has occurred in VXD BARDSEN(98). Nice try deleting C:\\ — access denied."
          : null,
      );
    } else if (cmd === "exit") {
      closeWindow("cmd-window");
    } else {
      cmdPrint(`Bad command or file name: "${cmd}". Type "help".`, "cmd-line--error");
    }
  }

  cmdScreen.addEventListener("click", () => {
    if (!matrixCanvas.hidden) return;
    cmdInput.focus();
  });

  cmdInput.addEventListener("keydown", (e) => {
    if (!matrixCanvas.hidden) {
      e.preventDefault();
      stopMatrix();
      return;
    }
    if (e.key === "Enter") {
      e.preventDefault();
      const val = cmdInput.value;
      cmdInput.value = "";
      runCommand(val);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (cmdHistory.length && cmdHistIdx < cmdHistory.length - 1) {
        cmdHistIdx++;
        cmdInput.value = cmdHistory[cmdHistIdx];
      }
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      if (cmdHistIdx > 0) {
        cmdHistIdx--;
        cmdInput.value = cmdHistory[cmdHistIdx];
      } else {
        cmdHistIdx = -1;
        cmdInput.value = "";
      }
    } else if (e.key === "Tab") {
      e.preventDefault();
      const v = cmdInput.value.trim().toLowerCase();
      if (!v) return;
      const hit = CMD_NAMES.find((c) => c.startsWith(v));
      if (hit) cmdInput.value = hit + " ";
    }
  });

  /* ========================================================================
     13. PackRipper98.exe — Foil Booster Pack Simulator + 3D Holo Binder
     ======================================================================== */
  const CARD_POOL = [
    { id: 1, num: "01/16", name: "3.5\" Floppy Disk", icon: "px-floppy", rarity: "common", usd: 2, desc: "1.44 MB of pure 1998 power." },
    { id: 2, num: "02/16", name: "56K Dialup Modem", icon: "px-modem", rarity: "common", usd: 3, desc: "Plays the song of its people." },
    { id: 3, num: "03/16", name: "Windows 98 Folder", icon: "px-folder", rarity: "common", usd: 2, desc: "Packed with Daniel's verified links." },
    { id: 4, num: "04/16", name: "Blue Compass Arm", icon: "px-speaker-on", rarity: "common", usd: 4, desc: "Zero desk wobble, maximum reach." },
    { id: 5, num: "05/16", name: "Balanced Silicone Tip", icon: "px-crt", rarity: "common", usd: 3, desc: "Locked-in acoustic seal." },
    { id: 6, num: "06/16", name: "Unraid Parity Check", icon: "px-status", rarity: "uncommon", usd: 8, desc: "32 TB verified, 0 sync errors." },
    { id: 7, num: "07/16", name: "Keychron K2 HE", icon: "px-cmd", rarity: "uncommon", usd: 11, desc: "Hall-effect actuation precision." },
    { id: 8, num: "08/16", name: "Viper V3 Pro", icon: "px-steam", rarity: "uncommon", usd: 14, desc: "1257 DPI, 0% ballistic overshoot." },
    { id: 9, num: "09/16", name: "Bardsen SMP Pickaxe", icon: "px-smp", rarity: "uncommon", usd: 12, desc: "100% No P2W survival grind." },
    { id: 10, num: "10/16", name: "MOTU M2 DAC", icon: "px-speaker-on", rarity: "rare", usd: 26, desc: "Clean 24-bit/48kHz studio signal." },
    { id: 11, num: "11/16", name: "Zero Build Crown", icon: "px-fortnite", rarity: "rare", usd: 30, desc: "No builds, pure aim tracking." },
    { id: 12, num: "12/16", name: "RX 9070 XT Rig", icon: "px-computer", rarity: "rare", usd: 42, desc: "Paired with OLED G6 360 Hz." },
    { id: 13, num: "13/16", name: "Shure SM7B Holo", icon: "px-discord", rarity: "holo", usd: 85, desc: "Warm FM-radio broadcast tone." },
    { id: 14, num: "14/16", name: "R730 Jet Engine EX", icon: "px-hosting", rarity: "holo", usd: 110, desc: "Dual Xeon E5-2680 v3 roar." },
    { id: 15, num: "15/16", name: "Tesla P40 24GB EX", icon: "px-pack", rarity: "holo", usd: 145, desc: "Local llama.cpp inference beast." },
    { id: 16, num: "16/16", name: "Gold Rayquaza 98", icon: "px-star", rarity: "secret", usd: 390, desc: "Ultra-rare golden chase card." },
  ];

  const RARITY_LABELS = {
    common: "Common",
    uncommon: "Uncommon",
    rare: "Rare",
    holo: "Holo EX",
    secret: "Secret Gold",
  };
  const USD_TO_NOK = 10.9;

  function loadBinder() {
    try {
      const raw = storageGet(BINDER_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed.counts === "object") return parsed;
      }
    } catch (_) {}
    return { packs: 0, counts: {} };
  }

  let binder = loadBinder();
  function saveBinder() {
    storageSet(BINDER_KEY, JSON.stringify(binder));
  }

  function updateBinderStats() {
    const owned = Object.keys(binder.counts).filter(
      (k) => binder.counts[k] > 0,
    );
    let totalUsd = 0;
    CARD_POOL.forEach((c) => {
      const qty = binder.counts[c.id] || 0;
      totalUsd += qty * c.usd;
    });
    const totalNok = Math.round(totalUsd * USD_TO_NOK);
    $("pr-collected").textContent = `${owned.length}/${CARD_POOL.length}`;
    $("pr-packs").textContent = String(binder.packs);
    $("pr-value").textContent = `${totalNok.toLocaleString()} kr ($${totalUsd.toLocaleString()})`;
    $("pr-binder-summary").textContent =
      owned.length === CARD_POOL.length
        ? "MASTER SET COMPLETE! All 16/16 Bardsen '98 cards pulled!"
        : `Collected ${owned.length}/16 unique cards across ${binder.packs} pack(s).`;
  }

  function pickByRarity(rarities) {
    const pool = CARD_POOL.filter((c) => rarities.includes(c.rarity));
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function generatePack() {
    const cards = [];
    cards.push(pickByRarity(["common"]));
    cards.push(pickByRarity(["common"]));
    cards.push(pickByRarity(["common", "uncommon"]));
    cards.push(pickByRarity(["uncommon", "rare"]));
    // Slot 5 guaranteed Rare+ hit slot!
    const roll = Math.random();
    if (roll < 0.08) cards.push(pickByRarity(["secret"]));
    else if (roll < 0.36) cards.push(pickByRarity(["holo"]));
    else cards.push(pickByRarity(["rare"]));
    return cards;
  }

  function attachHoloTilt(cardEl) {
    cardEl.addEventListener("pointermove", (e) => {
      if (REDUCED_MOTION_MQ.matches) return;
      const r = cardEl.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width;
      const y = (e.clientY - r.top) / r.height;
      const rx = ((0.5 - y) * 18).toFixed(1);
      const ry = ((x - 0.5) * 20).toFixed(1);
      cardEl.style.setProperty("--rx", `${rx}deg`);
      cardEl.style.setProperty("--ry", `${ry}deg`);
      cardEl.style.setProperty("--mx", `${Math.round(x * 100)}%`);
      cardEl.style.setProperty("--my", `${Math.round(y * 100)}%`);
    });
    cardEl.addEventListener("pointerleave", () => {
      cardEl.style.setProperty("--rx", "0deg");
      cardEl.style.setProperty("--ry", "0deg");
    });
  }

  function buildCardElement(card, { facedown = false, isNew = false, qty = 0 } = {}) {
    const el = document.createElement("div");
    el.className = `holo-card rarity-${card.rarity}${facedown ? " is-facedown" : ""}`;
    el.setAttribute("role", "button");
    el.setAttribute("tabindex", "0");
    el.setAttribute(
      "aria-label",
      facedown ? "Face-down card — click to flip" : `${card.name} (${RARITY_LABELS[card.rarity]})`,
    );

    const nok = Math.round(card.usd * USD_TO_NOK);
    el.innerHTML =
      (isNew ? '<span class="card-new-badge">NEW!</span>' : "") +
      `<div class="holo-card-header"><span class="holo-card-name"></span><span class="holo-card-num">${card.num}</span></div>` +
      `<div class="holo-card-art"><svg class="px-icon-xl" aria-hidden="true"><use href="#${card.icon}"></use></svg></div>` +
      `<div class="holo-card-meta">` +
      `<span class="rarity-badge rarity-badge--${card.rarity}">${RARITY_LABELS[card.rarity]}</span>` +
      `<div class="holo-card-footer"><span class="holo-card-value">${nok} kr / $${card.usd}</span></div>` +
      `</div>` +
      (qty > 1 ? `<span class="binder-count-badge">x${qty}</span>` : "");

    el.querySelector(".holo-card-name").textContent = card.name;
    el.title = card.desc;
    attachHoloTilt(el);
    return el;
  }

  function renderBinderGrid() {
    const grid = $("pr-binder-grid");
    grid.textContent = "";
    CARD_POOL.forEach((card) => {
      const qty = binder.counts[card.id] || 0;
      if (qty > 0) {
        grid.appendChild(buildCardElement(card, { qty }));
      } else {
        const empty = document.createElement("div");
        empty.className = "binder-slot--empty";
        empty.innerHTML = `<strong>#${card.num}</strong><span>???</span><span class="rarity-badge rarity-badge--${card.rarity}">${RARITY_LABELS[card.rarity]}</span>`;
        grid.appendChild(empty);
      }
    });
  }

  const prSealed = $("pr-sealed");
  const prRipStrip = $("pr-rip-strip");
  const prCardsGrid = $("pr-cards-grid");
  const prFlipAll = $("pr-flip-all");
  const prNewPack = $("pr-new-pack");
  let packBusy = false;

  function ripOpenPack() {
    if (packBusy) return;
    packBusy = true;
    sfx.tear();
    prSealed.classList.add("is-ripping");
    setTimeout(() => prSealed.classList.add("is-ripped"), 200);
    setTimeout(() => {
      prSealed.hidden = true;
      prSealed.classList.remove("is-ripping", "is-ripped");
      prSealed.style.setProperty("--rip-progress", "0");

      const pulled = generatePack();
      binder.packs += 1;
      prCardsGrid.textContent = "";
      prCardsGrid.hidden = false;
      prFlipAll.hidden = false;
      prNewPack.hidden = false;

      pulled.forEach((card) => {
        const isNew = !(binder.counts[card.id] > 0);
        binder.counts[card.id] = (binder.counts[card.id] || 0) + 1;
        const cardEl = buildCardElement(card, { facedown: true, isNew });
        const flip = () => {
          if (!cardEl.classList.contains("is-facedown")) return;
          cardEl.classList.remove("is-facedown");
          cardEl.setAttribute(
            "aria-label",
            `${card.name} (${RARITY_LABELS[card.rarity]})`,
          );
          if (card.rarity === "holo" || card.rarity === "secret") sfx.holo();
          else sfx.click();
        };
        cardEl.addEventListener("click", flip);
        cardEl.addEventListener("keydown", (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            flip();
          }
        });
        prCardsGrid.appendChild(cardEl);
      });

      saveBinder();
      updateBinderStats();
      renderBinderGrid();
      packBusy = false;
    }, 440);
  }

  // Click OR drag right across the yellow foil rip strip!
  let ripDragStart = null;
  prRipStrip.addEventListener("pointerdown", (e) => {
    ripDragStart = e.clientX;
    prRipStrip.setPointerCapture(e.pointerId);
  });
  prRipStrip.addEventListener("pointermove", (e) => {
    if (ripDragStart === null) return;
    const dx = Math.max(0, e.clientX - ripDragStart);
    const prog = Math.min(1, dx / 90);
    prSealed.style.setProperty("--rip-progress", prog.toFixed(2));
    if (prog >= 0.85) {
      ripDragStart = null;
      ripOpenPack();
    }
  });
  prRipStrip.addEventListener("pointerup", () => {
    if (ripDragStart !== null) {
      ripDragStart = null;
      ripOpenPack();
    }
  });
  prSealed.addEventListener("click", (e) => {
    if (e.target.closest("#pr-rip-strip")) return;
    ripOpenPack();
  });

  prFlipAll.addEventListener("click", () => {
    const down = Array.from(
      prCardsGrid.querySelectorAll(".holo-card.is-facedown"),
    );
    down.forEach((c, i) => {
      setTimeout(() => c.click(), i * 90);
    });
  });

  prNewPack.addEventListener("click", () => {
    prCardsGrid.hidden = true;
    prFlipAll.hidden = true;
    prNewPack.hidden = true;
    prSealed.hidden = false;
    sfx.click();
  });

  $("pr-reset-binder").addEventListener("click", () => {
    binder = { packs: 0, counts: {} };
    saveBinder();
    updateBinderStats();
    renderBinderGrid();
    sfx.close();
  });

  // PackRipper tabs
  const prTabItems = Array.from(
    document.querySelectorAll('#packripper-tabs menu[role="tablist"] > li'),
  );
  prTabItems.forEach((li) => {
    li.querySelector("button").addEventListener("click", () => {
      const target = li.dataset.prTab;
      prTabItems.forEach((item) => {
        const on = item.dataset.prTab === target;
        item.setAttribute("aria-selected", String(on));
        $(`panel-pr-${item.dataset.prTab}`).hidden = !on;
      });
      if (target === "binder") renderBinderGrid();
      sfx.click();
    });
  });

  updateBinderStats();
  renderBinderGrid();

  /* ========================================================================
     14. Classic Windows 98 5-Mode Nostalgic Screensaver
         Modes: 3D Pipes | Flying Windows | Mystify | 3D Starfield | Bounce
     ======================================================================== */
  const SS_MODES = [
    { id: "pipes", label: "3D Pipes" },
    { id: "windows", label: "Flying Windows" },
    { id: "mystify", label: "Mystify Your Mind" },
    { id: "starfield", label: "3D Starfield" },
    { id: "bounce", label: "Bardsen 98 Bounce" },
  ];
  let ssRaf = null;
  let ssResizeHandler = null;
  const savedSsMode = storageGet(SS_MODE_KEY, "pipes");
  let ssMode = SS_MODES.some((m) => m.id === savedSsMode)
    ? savedSsMode
    : "pipes";
  let cornerHits = parseInt(storageGet(CORNER_KEY, "0"), 10) || 0;
  let idleTimer = null;
  let ssActivatedAt = 0;
  let ssLastMouse = null;
  let ssHintTimer = null;

  function updateScreensaverHint() {
    const idx = SS_MODES.findIndex((m) => m.id === ssMode);
    const meta = SS_MODES[idx] || SS_MODES[0];
    screensaverHint.textContent = `[${idx + 1}/5] ${meta.label.toUpperCase()} · Space or 1-5 to switch · Move mouse or Esc to wake`;
    screensaverHint.style.opacity = "1";
    clearTimeout(ssHintTimer);
    ssHintTimer = setTimeout(() => {
      if (!screensaverOverlay.hidden) screensaverHint.style.opacity = "0.28";
    }, 3500);
  }

  function resetIdleTimer() {
    clearTimeout(idleTimer);
    if (REDUCED_MOTION_MQ.matches) return;
    idleTimer = setTimeout(() => {
      if (
        document.visibilityState === "visible" &&
        screensaverOverlay.hidden &&
        bsodOverlay.hidden
      ) {
        startScreensaver();
      }
    }, 60000);
  }

  ["mousemove", "mousedown", "keydown", "touchstart", "wheel"].forEach((ev) => {
    document.addEventListener(ev, resetIdleTimer, { passive: true });
  });
  resetIdleTimer();

  function startScreensaver() {
    closeAllPopups();
    if (ssRaf) cancelAnimationFrame(ssRaf);
    screensaverOverlay.hidden = false;
    ssActivatedAt = Date.now();
    ssLastMouse = null;
    updateScreensaverHint();

    const ctx = screensaverCanvas.getContext("2d");
    let w = 0;
    let h = 0;

    // --- State for Mode 1: Iconic Win98 OpenGL 3D Pipes ---
    const PIPE_COLORS = [
      { hi: "#99ffff", mid: "#00b8b8", lo: "#004d4d" },
      { hi: "#99ccff", mid: "#1e6eff", lo: "#001f7a" },
      { hi: "#ff99aa", mid: "#e0243c", lo: "#5c0010" },
      { hi: "#fff299", mid: "#e6b800", lo: "#664d00" },
      { hi: "#99ffbb", mid: "#00b84c", lo: "#00471c" },
      { hi: "#f0a3ff", mid: "#b829e6", lo: "#4a0066" },
      { hi: "#ffffff", mid: "#b8c0c8", lo: "#485058" },
    ];
    const GX = 13;
    const GY = 9;
    const GZ = 9;
    const DIRS = [
      [1, 0, 0],
      [-1, 0, 0],
      [0, 1, 0],
      [0, -1, 0],
      [0, 0, 1],
      [0, 0, -1],
    ];
    let pipeGrid = new Uint8Array(GX * GY * GZ);
    let pipeUsed = 0;
    let pipeHead = null;
    let pipeDir = 0;
    let pipeCol = PIPE_COLORS[0];
    let pipeStepT = 0;
    let pipeNext = null;
    let pipeClearCountdown = 0;
    let pipeRot = 0.58;

    function pIdx(x, y, z) {
      return x + y * GX + z * GX * GY;
    }
    function pIn(x, y, z) {
      return x >= 0 && x < GX && y >= 0 && y < GY && z >= 0 && z < GZ;
    }
    function pProj(x, y, z) {
      const cx = x - (GX - 1) / 2;
      const cy = y - (GY - 1) / 2;
      const cz = z - (GZ - 1) / 2;
      const cosY = Math.cos(pipeRot);
      const sinY = Math.sin(pipeRot);
      const rx = cx * cosY - cz * sinY;
      const rz = cx * sinY + cz * cosY;
      const tilt = 0.36;
      const ry = cy * Math.cos(tilt) - rz * Math.sin(tilt);
      const rz2 = cy * Math.sin(tilt) + rz * Math.cos(tilt);
      const dist = 16.5;
      const fov = Math.min(w, h) * 0.92;
      const scale = fov / (dist + rz2);
      return {
        x: w * 0.5 + rx * scale,
        y: h * 0.5 - ry * scale,
        r: Math.max(4, scale * 0.24),
      };
    }

    function drawPipeJoint(px, py, r, col, isValve = false) {
      const rad = isValve ? r * 1.45 : r * 1.18;
      const g = ctx.createRadialGradient(
        px - rad * 0.35,
        py - rad * 0.35,
        rad * 0.08,
        px,
        py,
        rad,
      );
      g.addColorStop(0, "#ffffff");
      g.addColorStop(0.28, col.hi);
      g.addColorStop(0.68, col.mid);
      g.addColorStop(1, col.lo);
      ctx.beginPath();
      ctx.arc(px, py, rad, 0, Math.PI * 2);
      ctx.fillStyle = g;
      ctx.fill();
      if (isValve) {
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = Math.max(1.5, r * 0.16);
        ctx.stroke();
      }
    }

    function drawPipeTube(p1, p2, col) {
      const dx = p2.x - p1.x;
      const dy = p2.y - p1.y;
      const len = Math.hypot(dx, dy);
      if (len < 0.5) return;
      const nx = -dy / len;
      const ny = dx / len;
      const r = (p1.r + p2.r) * 0.5;
      const g = ctx.createLinearGradient(
        p1.x - nx * r,
        p1.y - ny * r,
        p1.x + nx * r,
        p1.y + ny * r,
      );
      g.addColorStop(0, col.lo);
      g.addColorStop(0.28, col.mid);
      g.addColorStop(0.48, col.hi);
      g.addColorStop(0.62, "#ffffff");
      g.addColorStop(0.78, col.mid);
      g.addColorStop(1, col.lo);
      ctx.strokeStyle = g;
      ctx.lineWidth = r * 2;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
    }

    function spawnPipe() {
      for (let tries = 0; tries < 80; tries++) {
        const x = Math.floor(Math.random() * GX);
        const y = Math.floor(Math.random() * GY);
        const z = Math.floor(Math.random() * GZ);
        if (!pipeGrid[pIdx(x, y, z)]) {
          pipeGrid[pIdx(x, y, z)] = 1;
          pipeUsed++;
          pipeHead = [x, y, z];
          pipeDir = Math.floor(Math.random() * 6);
          pipeCol = PIPE_COLORS[Math.floor(Math.random() * PIPE_COLORS.length)];
          pipeNext = null;
          pipeStepT = 1;
          const pt = pProj(x, y, z);
          drawPipeJoint(pt.x, pt.y, pt.r, pipeCol, true);
          return true;
        }
      }
      return false;
    }

    function resetPipes() {
      ctx.fillStyle = "#000000";
      ctx.fillRect(0, 0, w, h);
      pipeGrid = new Uint8Array(GX * GY * GZ);
      pipeUsed = 0;
      pipeClearCountdown = 0;
      pipeRot = 0.42 + Math.random() * 0.55;
      spawnPipe();
    }

    // --- State for Mode 2: Classic Win98 Flying Windows ---
    const winFlags = Array.from({ length: 42 }, () => ({
      x: (Math.random() - 0.5) * 1400,
      y: (Math.random() - 0.5) * 900,
      z: Math.random() * 1200 + 80,
      speed: 5.5 + Math.random() * 4.5,
      tint: Math.floor(Math.random() * 4),
    }));

    function drawWin98Flag(cx, cy, size) {
      const s = Math.max(2, size);
      const pane = s * 0.44;
      const gap = Math.max(1, s * 0.08);
      const wave = s * 0.12;
      // Trailing pixel squares (iconic Flying Windows logo tail!)
      const trail = Math.max(1.5, s * 0.14);
      ctx.fillStyle = "#00a4ef";
      ctx.fillRect(cx - s * 0.92, cy - pane * 0.7, trail, trail);
      ctx.fillStyle = "#f25022";
      ctx.fillRect(cx - s * 0.72, cy - pane * 0.4, trail, trail);
      ctx.fillStyle = "#7fba00";
      ctx.fillRect(cx - s * 0.85, cy + pane * 0.25, trail, trail);
      ctx.fillStyle = "#ffb900";
      ctx.fillRect(cx - s * 0.65, cy + pane * 0.55, trail, trail);

      // 4 classic Win98 waving panes
      // Top-left (Red)
      ctx.fillStyle = "#ff2a1a";
      ctx.beginPath();
      ctx.moveTo(cx - pane - gap * 0.5, cy - pane - gap * 0.5 + wave);
      ctx.lineTo(cx - gap * 0.5, cy - pane - gap * 0.5);
      ctx.lineTo(cx - gap * 0.5, cy - gap * 0.5);
      ctx.lineTo(cx - pane - gap * 0.5, cy - gap * 0.5 + wave);
      ctx.closePath();
      ctx.fill();

      // Top-right (Green)
      ctx.fillStyle = "#22dd33";
      ctx.beginPath();
      ctx.moveTo(cx + gap * 0.5, cy - pane - gap * 0.5);
      ctx.lineTo(cx + pane + gap * 0.5, cy - pane - gap * 0.5 - wave);
      ctx.lineTo(cx + pane + gap * 0.5, cy - gap * 0.5 - wave);
      ctx.lineTo(cx + gap * 0.5, cy - gap * 0.5);
      ctx.closePath();
      ctx.fill();

      // Bottom-left (Blue)
      ctx.fillStyle = "#1a88ff";
      ctx.beginPath();
      ctx.moveTo(cx - pane - gap * 0.5, cy + gap * 0.5 + wave);
      ctx.lineTo(cx - gap * 0.5, cy + gap * 0.5);
      ctx.lineTo(cx - gap * 0.5, cy + pane + gap * 0.5);
      ctx.lineTo(cx - pane - gap * 0.5, cy + pane + gap * 0.5 + wave);
      ctx.closePath();
      ctx.fill();

      // Bottom-right (Yellow)
      ctx.fillStyle = "#ffdd00";
      ctx.beginPath();
      ctx.moveTo(cx + gap * 0.5, cy + gap * 0.5);
      ctx.lineTo(cx + pane + gap * 0.5, cy + gap * 0.5 - wave);
      ctx.lineTo(cx + pane + gap * 0.5, cy + pane + gap * 0.5 - wave);
      ctx.lineTo(cx + gap * 0.5, cy + pane + gap * 0.5);
      ctx.closePath();
      ctx.fill();
    }

    // --- State for Mode 3: Classic Win98 Mystify Your Mind ---
    function makeMystifyPoly(hue) {
      return {
        hue,
        trail: [],
        pts: Array.from({ length: 4 }, () => ({
          x: Math.random() * window.innerWidth,
          y: Math.random() * window.innerHeight,
          vx: (Math.random() < 0.5 ? -1 : 1) * (2.4 + Math.random() * 2.8),
          vy: (Math.random() < 0.5 ? -1 : 1) * (2.4 + Math.random() * 2.8),
        })),
      };
    }
    const mystifyPolys = [makeMystifyPoly(185), makeMystifyPoly(315)];

    // --- State for Mode 4: Upgraded 3D Warp Starfield ---
    const stars = Array.from({ length: 240 }, () => ({
      x: (Math.random() - 0.5) * 1800,
      y: (Math.random() - 0.5) * 1200,
      z: Math.random() * 1200 + 40,
      pz: 1200,
      tint: ["#ffffff", "#cceeff", "#fff2cc"][Math.floor(Math.random() * 3)],
    }));

    // --- State for Mode 5: Bardsen 98 Window Bounce ---
    const BOUNCE_COLORS = [
      "#00ffff",
      "#ffff00",
      "#00ff00",
      "#ff66ff",
      "#ff6666",
      "#ffffff",
    ];
    let bx = 120;
    let by = 90;
    let vx = 3.1;
    let vy = 2.4;
    let bColor = 0;
    const bw = 216;
    const bh = 78;

    let activeDrawMode = null;

    function resize() {
      w = screensaverCanvas.width = window.innerWidth;
      h = screensaverCanvas.height = window.innerHeight;
      if (ssMode === "pipes") resetPipes();
    }
    resize();
    if (ssResizeHandler) window.removeEventListener("resize", ssResizeHandler);
    ssResizeHandler = resize;
    window.addEventListener("resize", ssResizeHandler);

    function frame() {
      if (screensaverOverlay.hidden) return;

      if (activeDrawMode !== ssMode) {
        activeDrawMode = ssMode;
        ctx.fillStyle = "#000000";
        ctx.fillRect(0, 0, w, h);
        if (ssMode === "pipes") resetPipes();
      }

      if (ssMode === "pipes") {
        if (pipeClearCountdown > 0) {
          pipeClearCountdown--;
          ctx.fillStyle = "rgba(0, 0, 0, 0.12)";
          ctx.fillRect(0, 0, w, h);
          if (pipeClearCountdown === 0) resetPipes();
        } else {
          pipeStepT += 0.24;
          if (!pipeNext) {
            // Choose next neighboring voxel (prefer straight ~65% of the time!)
            const candidates = [];
            const [hx, hy, hz] = pipeHead;
            DIRS.forEach((d, idx) => {
              const nx = hx + d[0];
              const ny = hy + d[1];
              const nz = hz + d[2];
              if (pIn(nx, ny, nz) && !pipeGrid[pIdx(nx, ny, nz)]) {
                candidates.push({ idx, pos: [nx, ny, nz] });
              }
            });
            if (!candidates.length) {
              const endPt = pProj(hx, hy, hz);
              drawPipeJoint(endPt.x, endPt.y, endPt.r, pipeCol, true);
              if (pipeUsed > GX * GY * GZ * 0.3 || !spawnPipe()) {
                pipeClearCountdown = 36;
              }
            } else {
              const straight = candidates.find((c) => c.idx === pipeDir);
              const pick =
                straight && Math.random() < 0.62
                  ? straight
                  : candidates[Math.floor(Math.random() * candidates.length)];
              const turned = pick.idx !== pipeDir;
              if (turned) {
                const jPt = pProj(hx, hy, hz);
                drawPipeJoint(jPt.x, jPt.y, jPt.r, pipeCol, Math.random() < 0.14);
              }
              pipeDir = pick.idx;
              pipeNext = pick.pos;
              pipeGrid[pIdx(pipeNext[0], pipeNext[1], pipeNext[2])] = 1;
              pipeUsed++;
              pipeStepT = 0;
            }
          }
          if (pipeNext) {
            const tPrev = Math.max(0, pipeStepT - 0.24);
            const tCur = Math.min(1, pipeStepT);
            const x1 = pipeHead[0] + (pipeNext[0] - pipeHead[0]) * tPrev;
            const y1 = pipeHead[1] + (pipeNext[1] - pipeHead[1]) * tPrev;
            const z1 = pipeHead[2] + (pipeNext[2] - pipeHead[2]) * tPrev;
            const x2 = pipeHead[0] + (pipeNext[0] - pipeHead[0]) * tCur;
            const y2 = pipeHead[1] + (pipeNext[1] - pipeHead[1]) * tCur;
            const z2 = pipeHead[2] + (pipeNext[2] - pipeHead[2]) * tCur;
            drawPipeTube(pProj(x1, y1, z1), pProj(x2, y2, z2), pipeCol);
            if (pipeStepT >= 1) {
              pipeHead = pipeNext;
              pipeNext = null;
            }
          }
        }
      } else if (ssMode === "windows") {
        ctx.fillStyle = "rgba(0, 0, 0, 0.34)";
        ctx.fillRect(0, 0, w, h);
        const cx = w / 2;
        const cy = h / 2;
        winFlags.sort((a, b) => b.z - a.z);
        winFlags.forEach((f) => {
          f.z -= f.speed;
          if (f.z <= 28) {
            f.x = (Math.random() - 0.5) * 1400;
            f.y = (Math.random() - 0.5) * 900;
            f.z = 1200;
          }
          const k = 420 / f.z;
          const sx = cx + f.x * k;
          const sy = cy + f.y * k;
          const sz = Math.max(3, (1 - f.z / 1200) * 58);
          if (sx > -80 && sx < w + 80 && sy > -80 && sy < h + 80) {
            drawWin98Flag(sx, sy, sz);
          }
        });
      } else if (ssMode === "mystify") {
        ctx.fillStyle = "#000000";
        ctx.fillRect(0, 0, w, h);
        mystifyPolys.forEach((poly) => {
          poly.hue = (poly.hue + 0.45) % 360;
          poly.pts.forEach((p) => {
            p.x += p.vx;
            p.y += p.vy;
            if (p.x <= 0 || p.x >= w) {
              p.vx = -p.vx;
              p.x = Math.max(0, Math.min(w, p.x));
            }
            if (p.y <= 0 || p.y >= h) {
              p.vy = -p.vy;
              p.y = Math.max(0, Math.min(h, p.y));
            }
          });
          poly.trail.push({
            hue: poly.hue,
            pts: poly.pts.map((p) => [p.x, p.y]),
          });
          if (poly.trail.length > 14) poly.trail.shift();

          poly.trail.forEach((snap, ti) => {
            const alpha = ((ti + 1) / poly.trail.length) * 0.92;
            ctx.strokeStyle = `hsla(${snap.hue}, 100%, 60%, ${alpha.toFixed(2)})`;
            ctx.lineWidth = ti === poly.trail.length - 1 ? 2.2 : 1.3;
            ctx.beginPath();
            snap.pts.forEach(([px, py], i) => {
              if (i === 0) ctx.moveTo(px, py);
              else ctx.lineTo(px, py);
            });
            ctx.closePath();
            ctx.stroke();
          });
        });
      } else if (ssMode === "starfield") {
        ctx.fillStyle = "rgba(0, 0, 8, 0.32)";
        ctx.fillRect(0, 0, w, h);
        const cx = w / 2;
        const cy = h / 2;
        stars.forEach((s) => {
          s.pz = s.z;
          s.z -= 9.5;
          if (s.z <= 12) {
            s.x = (Math.random() - 0.5) * 1800;
            s.y = (Math.random() - 0.5) * 1200;
            s.z = 1200;
            s.pz = 1200;
          }
          const k1 = 440 / s.pz;
          const k2 = 440 / s.z;
          const x1 = cx + s.x * k1;
          const y1 = cy + s.y * k1;
          const x2 = cx + s.x * k2;
          const y2 = cy + s.y * k2;
          const lw = Math.max(1, (1 - s.z / 1200) * 3.2);
          ctx.strokeStyle = s.tint;
          ctx.lineWidth = lw;
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();
        });
      } else {
        ctx.fillStyle = "#000000";
        ctx.fillRect(0, 0, w, h);
        bx += vx;
        by += vy;
        let hitX = false;
        let hitY = false;
        if (bx <= 0 || bx + bw >= w) {
          vx = -vx;
          bx = Math.max(0, Math.min(w - bw, bx));
          hitX = true;
        }
        if (by <= 0 || by + bh >= h) {
          vy = -vy;
          by = Math.max(0, Math.min(h - bh, by));
          hitY = true;
        }
        if (hitX || hitY) {
          bColor = (bColor + 1) % BOUNCE_COLORS.length;
          if (hitX && hitY) {
            cornerHits++;
            storageSet(CORNER_KEY, String(cornerHits));
            sfx.holo();
          }
        }
        // Authentic mini Win98 window bouncing!
        ctx.fillStyle = "#c0c0c0";
        ctx.fillRect(bx, by, bw, bh);
        ctx.fillStyle = "#000080";
        ctx.fillRect(bx + 3, by + 3, bw - 6, 20);
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2;
        ctx.strokeRect(bx + 1, by + 1, bw - 2, bh - 2);
        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 12px Tahoma, sans-serif";
        ctx.fillText("Bardsen 98 SE", bx + 10, by + 17);
        ctx.fillStyle = "#000000";
        ctx.font = "bold 17px Consolas, monospace";
        ctx.fillText("BARDSEN.GG", bx + 56, by + 48);
        ctx.fillStyle = "#404040";
        ctx.font = "11px Tahoma, sans-serif";
        ctx.fillText(`Corner hits: ${cornerHits}`, bx + 68, by + 66);
        drawWin98Flag(bx + 32, by + 48, 22);
        ctx.strokeStyle = BOUNCE_COLORS[bColor];
        ctx.lineWidth = 2;
        ctx.strokeRect(bx, by, bw, bh);
      }

      ssRaf = requestAnimationFrame(frame);
    }
    ssRaf = requestAnimationFrame(frame);
  }

  function setScreensaverMode(modeId) {
    if (!SS_MODES.some((m) => m.id === modeId)) return;
    ssMode = modeId;
    storageSet(SS_MODE_KEY, ssMode);
    updateScreensaverHint();
  }

  function cycleScreensaverMode() {
    const idx = SS_MODES.findIndex((m) => m.id === ssMode);
    const next = SS_MODES[(idx + 1) % SS_MODES.length];
    setScreensaverMode(next.id);
  }

  function stopScreensaver() {
    if (screensaverOverlay.hidden) return;
    screensaverOverlay.hidden = true;
    if (ssRaf) cancelAnimationFrame(ssRaf);
    ssRaf = null;
    if (ssResizeHandler) {
      window.removeEventListener("resize", ssResizeHandler);
      ssResizeHandler = null;
    }
    clearTimeout(ssHintTimer);
    resetIdleTimer();
  }

  screensaverOverlay.addEventListener("mousemove", (e) => {
    if (Date.now() - ssActivatedAt < 650) return;
    if (!ssLastMouse) {
      ssLastMouse = { x: e.clientX, y: e.clientY };
      return;
    }
    if (
      Math.hypot(e.clientX - ssLastMouse.x, e.clientY - ssLastMouse.y) > 14
    ) {
      stopScreensaver();
    }
  });
  screensaverOverlay.addEventListener("mousedown", stopScreensaver);
  screensaverOverlay.addEventListener("touchstart", stopScreensaver, {
    passive: true,
  });

  /* ========================================================================
     15. Global Keyboard Shortcuts & Escape Precedence Stack
     ======================================================================== */
  document.addEventListener("keydown", (e) => {
    if (!bsodOverlay.hidden) {
      e.preventDefault();
      recoverBsod();
      return;
    }
    if (!screensaverOverlay.hidden) {
      e.preventDefault();
      if (e.key === " ") {
        cycleScreensaverMode();
      } else if (/^[1-5]$/.test(e.key)) {
        setScreensaverMode(SS_MODES[parseInt(e.key, 10) - 1].id);
      } else {
        stopScreensaver();
      }
      return;
    }

    if (e.key === "Escape") {
      if (!aboutModal.hidden) {
        e.preventDefault();
        closeAboutModal();
      } else if (!startMenu.hidden) {
        e.preventDefault();
        closeStartMenu();
        startBtn.focus();
      } else if (!contextMenu.hidden) {
        e.preventDefault();
        closeContextMenu();
      } else if (!modemPopover.hidden || !clockPopover.hidden) {
        e.preventDefault();
        closeTrayPopovers();
      } else if (openMenuWrap) {
        e.preventDefault();
        const trig = openMenuWrap.querySelector(".menu-trigger");
        closeMenuBar();
        if (trig) trig.focus();
      }
      return;
    }

    // Secret BSOD shortcut: Ctrl+Alt+B
    if (e.ctrlKey && e.altKey && e.key.toLowerCase() === "b") {
      e.preventDefault();
      triggerBsod();
      return;
    }

    const inInput = ["INPUT", "TEXTAREA", "SELECT"].includes(
      document.activeElement ? document.activeElement.tagName : "",
    );

    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      focusExplorerSearch();
      return;
    }
    if (inInput) return;

    if (e.key === "/") {
      e.preventDefault();
      focusExplorerSearch();
    } else if (e.key === "`") {
      e.preventDefault();
      openWindow("cmd-window");
    } else if (e.altKey && e.key === "1") {
      e.preventDefault();
      openWindow("notepad-window");
    } else if (e.altKey && e.key === "2") {
      e.preventDefault();
      openWindow("explorer-window");
    } else if (e.altKey && e.key === "3") {
      e.preventDefault();
      openWindow("dialup-window");
    }
  });

  /* ========================================================================
     16. Drag-to-Scroll ONLY on Explorer (keeps ReadMe.txt text selectable!)
     ======================================================================== */
  const explorerView = document.querySelector("#explorer-window .explorer-view");
  if (explorerView) {
    let isDown = false;
    let startY = 0;
    let scrollTop = 0;
    explorerView.style.cursor = "grab";
    explorerView.addEventListener("mousedown", (e) => {
      if (e.button !== 0) return;
      if (
        ["A", "INPUT", "TEXTAREA", "BUTTON", "LABEL", "CODE"].includes(
          e.target.tagName,
        ) ||
        e.target.closest("a, button")
      ) {
        return;
      }
      isDown = true;
      explorerView.style.cursor = "grabbing";
      explorerView.style.userSelect = "none";
      startY = e.pageY - explorerView.offsetTop;
      scrollTop = explorerView.scrollTop;
    });
    const stopDrag = () => {
      if (!isDown) return;
      isDown = false;
      explorerView.style.cursor = "grab";
      explorerView.style.removeProperty("user-select");
    };
    explorerView.addEventListener("mouseleave", stopDrag);
    explorerView.addEventListener("mouseup", stopDrag);
    explorerView.addEventListener("mousemove", (e) => {
      if (!isDown) return;
      e.preventDefault();
      const y = e.pageY - explorerView.offsetTop;
      explorerView.scrollTop = scrollTop - (y - startY) * 1.2;
    });
  }

  /* ========================================================================
     17. Initial Render & Deep-Link Hash Activation
     ======================================================================== */
  renderDesktop();
  applyHashTab();
})();

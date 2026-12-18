(() => {
  "use strict";

  /* ========================================================================
     1. Constants, DOM References & Ephemeral Utilities (Settings Reset on F5)
     ======================================================================== */
  // Clean up any legacy persisted setting keys so CRT/sound/wallpaper always reset on refresh
  try {
    [
      "bardsen_wallpaper",
      "bardsen_crt",
      "bardsen_sound",
      "bardsen_ss_mode",
      "bardsen_ss_corners",
      "bardsen_gh_cache_v1",
    ].forEach((k) => localStorage.removeItem(k));
  } catch (_) {}

  const DEFAULT_ORDER = [
    "notepad-window",
    "explorer-window",
    "dialup-window",
    "cmd-window",
    "packripper-window",
    "welcome-window",
  ];
  let sessionStart = Date.now();
  const MOBILE_MQ = window.matchMedia("(max-width: 960px)");
  const WIDE_MQ = window.matchMedia("(min-width: 1680px)");
  const FINE_POINTER_MQ = window.matchMedia(
    "(hover: hover) and (pointer: fine)",
  );
  const REDUCED_MOTION_MQ = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  );

  const $ = (id) => document.getElementById(id);
  const desktopEl = document.querySelector(".desktop");
  const leftColumn = document.querySelector(".col-left");
  const returnHome = $("return-home");
  const rightColumn = document.querySelector(".col-right");
  const farColumn = document.querySelector(".col-far");
  const appShortcuts = document.querySelectorAll("#desktop-shortcuts [data-open-window]");
  const taskbarApps = Array.from(document.querySelectorAll(".taskbar-app"));
  const desktopWindows = DEFAULT_ORDER.map((id) => $(id)).filter(Boolean);
  const startBtn = $("start-btn");
  const startMenu = $("start-menu");
  const contextMenu = $("context-menu");
  const socialToggle = $("social-toggle");
  const socialSubmenu = $("social-submenu");
  const socialArrow = $("social-arrow");
  const aboutModal = $("about-modal");
  const aboutOkBtn = $("about-ok-btn");
  const bsodOverlay = $("bsod-overlay");
  const bsodMessageEl = $("bsod-message");
  const bootOverlay = $("boot-overlay");
  const bootPost = $("boot-post");
  const bootPostLog = $("boot-post-log");
  const bootSplash = $("boot-splash");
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
     2. Sound Blaster 16 Web Audio Synth (0 KB Audio Files, Always Muted on F5)
     ======================================================================== */
  let audioCtx = null;
  let soundEnabled = false;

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
    startup(forcePlay = false) {
      if (!soundEnabled && !forcePlay) return;
      const prev = soundEnabled;
      soundEnabled = true;
      [261.63, 329.63, 392.0, 493.88, 587.33].forEach((f, idx) => {
        playTone(f, 0.65, "triangle", 0.032, idx * 0.06);
      });
      soundEnabled = prev;
    },
    shutdown(forcePlay = false) {
      if (!soundEnabled && !forcePlay) return;
      const prev = soundEnabled;
      soundEnabled = true;
      [587.33, 493.88, 392.0, 293.66].forEach((f, idx) => {
        playTone(f, 0.16, "triangle", 0.028, idx * 0.055);
      });
      soundEnabled = prev;
    },
    postBeep(forcePlay = false) {
      if (!soundEnabled && !forcePlay) return;
      const prev = soundEnabled;
      soundEnabled = true;
      playTone(1000, 0.085, "square", 0.035, 0);
      soundEnabled = prev;
    },
    foilScratch(vel = 0.5) {
      const f = 2200 + Math.min(2600, Math.max(0, vel * 2200));
      playNoise(0.024, 0.026, 0, f);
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
    syncSoundUI();
    if (soundEnabled) sfx.startup();
  }
  traySoundBtn.addEventListener("click", () => toggleSound());
  syncSoundUI();
  window.BardsenSFX = sfx;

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

  const welcomeFact = $("welcome-fact");
  const facts = [
    welcomeFact.textContent,
    "I like designing things in CAD and 3D printing them.",
    "I host my own AI tools, game servers and bots on Debian Linux.",
    "I collect and sell English Pokémon cards. Try a virtual pack in PackRipper98.",
    "You can find me in Fortnite Zero Build, Overwatch 2 and Minecraft.",
    "I’m into psychology and history as well as tech.",
  ];
  let factIndex = 0;
  $("next-fact").addEventListener("click", () => {
    factIndex = (factIndex + 1) % facts.length;
    welcomeFact.textContent = facts[factIndex];
    sfx.click();
  });

  const profileFacts = document.querySelectorAll(".profile-facts p");
  let profileFactIndex = 0;
  function showProfileFact(index) {
    profileFacts[profileFactIndex].hidden = true;
    profileFactIndex = index;
    profileFacts[index].hidden = false;
    $("profile-fact-position").textContent = `${index + 1} of ${profileFacts.length}`;
  }
  showProfileFact(0);
  $("profile-next-fact").addEventListener("click", () => {
    showProfileFact((profileFactIndex + 1) % profileFacts.length);
    sfx.click();
  });

  const pfpEl = $("profile-pic");
  const totalImages = 2;
  let currentPfp = 1;
  if (pfpEl) {
    $("profile-switch").addEventListener("click", () => {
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
     4. CRT Mode (Resets ON on F5)
     ======================================================================== */

  function syncCrtUI() {
    const on = document.body.classList.contains("crt-mode");
    trayCrtBtn.setAttribute("aria-pressed", String(on));
    trayCrtBtn.classList.toggle("is-active", on);
    trayCrtBtn.title = on
      ? "CRT Mode: ON (click to disable)"
      : "Toggle CRT Display Mode";
  }

  function toggleCrt(force, { silent = false } = {}) {
    const next =
      typeof force === "boolean"
        ? force
        : !document.body.classList.contains("crt-mode");
    document.body.classList.toggle("crt-mode", next);
    syncCrtUI();
    if (next && !REDUCED_MOTION_MQ.matches) {
      document.body.classList.remove("crt-flash");
      void document.body.offsetWidth;
      document.body.classList.add("crt-flash");
      setTimeout(() => document.body.classList.remove("crt-flash"), 260);
    }
    if (!silent) sfx.click();
  }
  document.body.classList.add("crt-mode");
  trayCrtBtn.addEventListener("click", () => toggleCrt());
  syncCrtUI();

  /* ========================================================================
     5. App navigation and ReadMe section links
     ======================================================================== */
  const README_SECTION_MAP = {
    overview: "notepad-body",
    homelab: "section-hosting",
    hosting: "section-hosting",
    rig: "section-rig",
    collection: "section-collection",
    gaming: "section-gaming",
    facts: "section-facts",
    history: "section-history",
  };

  const APP_ROUTES = {
    about: "notepad-window",
    links: "explorer-window",
    contact: "dialup-window",
    dos: "cmd-window",
    packs: "packripper-window",
  };

  // Keep one history entry for the desktop, even when several apps are open.
  // Back returns to the same landing page without losing drafts or query parameters.
  function syncAppRoute(fullDesktop = false) {
    const id = winState.activeId;
    if (!id || id === "welcome-window") {
      if (!location.hash) return;
      if (history.state?.fromWelcome) history.back();
      else history.replaceState(null, "", location.pathname + location.search);
      return;
    }
    const route = fullDesktop
      ? "desktop"
      : Object.keys(APP_ROUTES).find((key) => APP_ROUTES[key] === id);
    if (!route || location.hash === "#" + route) return;
    if (!location.hash) history.pushState({ fromWelcome: true }, "", "#" + route);
    else history.replaceState(history.state, "", "#" + route);
  }

  function jumpToReadmeSection(sectionKey, updateHash = false) {
    const body = $("notepad-body");
    if (!body) return;
    const key = String(sectionKey || "overview").toLowerCase();
    if (key === "overview") {
      body.scrollTop = 0;
    } else {
      const targetEl = $(README_SECTION_MAP[key] || "");
      if (targetEl && typeof targetEl.scrollIntoView === "function") {
        targetEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
    }
    if (updateHash && history.replaceState) {
      const newHash = key === "overview" ? "" : `#${key}`;
      if (location.hash !== newHash) {
        history.replaceState(history.state, "", newHash || location.pathname + location.search);
      }
    }
  }

  function applyHashTab() {
    const h = location.hash.replace("#", "").toLowerCase();
    closeAllPopups();
    if (Object.hasOwn(README_SECTION_MAP, h)) {
      openWindow("notepad-window", { fromHistory: true });
      jumpToReadmeSection(h);
    } else if (Object.hasOwn(APP_ROUTES, h)) {
      openWindow(APP_ROUTES[h], { fromHistory: true });
    } else if (h === "desktop") {
      resetLayout(true);
    } else if (!h && winState.activeId && winState.activeId !== "welcome-window") {
      openWindow("welcome-window", { fromHistory: true });
    }
  }
  window.addEventListener("hashchange", applyHashTab);

  /* ========================================================================
     6. Window Manager State Machine (Desktop Tiled + Mobile Single-Window Shell)
     ======================================================================== */
  function defaultWindowState(fullDesktop = false) {
    return {
      fullDesktop,
      status: {
        "welcome-window": fullDesktop ? "minimized" : "open",
        "notepad-window": fullDesktop ? "open" : "closed",
        "explorer-window": fullDesktop ? "open" : "closed",
        "dialup-window": fullDesktop ? "minimized" : "closed",
        "cmd-window": "closed",
        "packripper-window": "closed",
      },
      order: [...DEFAULT_ORDER],
      activeId: fullDesktop ? "notepad-window" : "welcome-window",
      maximizedId: null,
    };
  }

  let winState = defaultWindowState();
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
    appShortcuts.forEach((shortcut) => {
      if (shortcut.dataset.openWindow === winState.activeId) {
        shortcut.setAttribute("aria-current", "page");
      } else {
        shortcut.removeAttribute("aria-current");
      }
    });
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
    const isWide = WIDE_MQ.matches && !isMobile;
    const openIds = winState.order.filter(
      (id) => winState.status[id] === "open",
    );
    const solo = openIds.length === 1 && !winState.maximizedId ? openIds[0] : "";
    document.body.classList.toggle("is-welcome", solo === "welcome-window");
    desktopEl.dataset.solo = solo;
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
        leftColumn.insertBefore(leftEl, returnHome);
      }
    }

    let rightIds = [];
    let farIds = [];
    if (isMobile) {
      rightIds = visibleIds.filter((id) => id !== renderedIds[0]);
    } else if (isWide && visibleIds.length >= 3) {
      // 3-Zone Full-Bleed Widescreen: Col 1 (ReadMe) | Col 2 (Explorer) | Col 3 (Dialup + DOS/Packs)
      rightIds = [visibleIds[1]];
      farIds = visibleIds.slice(2);
    } else {
      rightIds = visibleIds.slice(1);
    }

    rightIds.forEach((id, idx) => {
      const el = $(id);
      if (
        el.parentElement !== rightColumn ||
        rightColumn.children[idx] !== el
      ) {
        rightColumn.appendChild(el);
      }
    });

    if (farColumn) {
      farIds.forEach((id, idx) => {
        const el = $(id);
        if (
          el.parentElement !== farColumn ||
          farColumn.children[idx] !== el
        ) {
          farColumn.appendChild(el);
        }
      });
      farColumn.classList.toggle("is-empty", farIds.length === 0);
      farColumn.dataset.count = String(farIds.length);
    }

    leftColumn.classList.toggle("is-empty", renderedIds.length === 0);
    rightColumn.classList.toggle(
      "is-empty",
      isMobile || rightIds.length === 0,
    );
    desktopEl.classList.toggle("is-single", renderedIds.length === 1);
    returnHome.hidden = renderedIds.length !== 1 || renderedIds[0] === "welcome-window";
    desktopEl.classList.toggle("is-wide-3col", isWide && farIds.length > 0);
    rightColumn.dataset.count = String(isMobile ? 0 : rightIds.length);

    taskbarApps.forEach((app) => {
      const id = app.dataset.window;
      app.classList.toggle("is-minimized", winState.status[id] === "minimized");
      app.classList.toggle("is-closed", id !== "welcome-window" && winState.status[id] === "closed");
    });

    updateActiveChromeOnly();
    restoreVisibleScrolls();

    if (newlyOpenedId) {
      const el = $(newlyOpenedId);
      if (el) animateAppear(el);
    }
  }

  function openWindow(id, { promote = true, silent = false, fromHistory = false } = {}) {
    if (!(id in winState.status)) return;
    const wasHidden = winState.status[id] !== "open";
    // Switch apps without stacking windows or discarding unfinished work.
    // Only Start → Full desktop opts into tiling.
    if (id === "welcome-window") winState.fullDesktop = false;
    if (!winState.fullDesktop) {
      for (const app of winState.order) {
        if (app !== id && winState.status[app] === "open") {
          winState.status[app] = "minimized";
        }
      }
    }
    winState.status[id] = "open";
    if (winState.maximizedId && winState.maximizedId !== id) {
      winState.maximizedId = null;
    }
    if (promote) {
      if (
        WIDE_MQ.matches &&
        !MOBILE_MQ.matches &&
        (id === "cmd-window" || id === "packripper-window") &&
        winState.status["notepad-window"] === "open" &&
        winState.status["explorer-window"] === "open"
      ) {
        // Keep ReadMe (Col 1) and Explorer (Col 2) anchored on widescreen; dock DOS/Packs in Col 3!
        const rest = winState.order.filter(
          (item) =>
            item !== "notepad-window" &&
            item !== "explorer-window" &&
            item !== id,
        );
        winState.order = ["notepad-window", "explorer-window", id, ...rest];
      } else {
        winState.order = [id, ...winState.order.filter((item) => item !== id)];
      }
    }
    winState.activeId = id;
    renderDesktop(wasHidden ? id : null);
    if (!fromHistory) syncAppRoute();
    if (id === "welcome-window") $("welcome-title").focus({ preventScroll: true });
    if (!silent) sfx.open();
    if (id === "cmd-window" && !MOBILE_MQ.matches) {
      setTimeout(() => {
        const ci = $("cmd-input");
        if (ci) ci.focus();
      }, 30);
    }
    if (id === "packripper-window" && window.BardsenPackRipper) {
      window.BardsenPackRipper.refresh();
    }
  }

  function hideWindow(id, status) {
    if (!(id in winState.status)) return;
    captureVisibleScrolls();
    winState.status[id] = status;
    if (winState.maximizedId === id) winState.maximizedId = null;
    if (
      id !== "welcome-window" &&
      winState.status["welcome-window"] === "minimized" &&
      !winState.order.some((app) => winState.status[app] === "open")
    ) {
      winState.status["welcome-window"] = "open";
      winState.fullDesktop = false;
    }
    renderDesktop();
    syncAppRoute();
    sfx.close();
  }

  function minimizeWindow(id) {
    hideWindow(id, "minimized");
  }

  function closeWindow(id) {
    if (id === "cmd-window") stopMatrix();
    hideWindow(id, "closed");
  }

  function toggleMaximize(id) {
    if (!(id in winState.status) || id === "welcome-window") return;
    winState.status[id] = "open";
    winState.maximizedId = winState.maximizedId === id ? null : id;
    winState.order = [id, ...winState.order.filter((item) => item !== id)];
    winState.activeId = id;
    renderDesktop();
    sfx.click();
  }

  function resetLayout(fullDesktop = false) {
    winState = defaultWindowState(fullDesktop);
    renderDesktop();
    syncAppRoute(fullDesktop);
    sfx.open();
  }

  [MOBILE_MQ, WIDE_MQ].forEach((mq) => {
    if (mq.addEventListener) {
      mq.addEventListener("change", () => renderDesktop());
    }
  });

  /* ========================================================================
     6b. Authentic ~2.0s Skippable Windows 98 Reboot Sequence (Restart Desktop)
     ======================================================================== */
  let bootTimers = [];
  let isBooting = false;

  function clearBootTimers() {
    bootTimers.forEach((t) => clearTimeout(t));
    bootTimers = [];
  }

  function restoreDefaultDesktop() {
    // Reset every window, tab, search, scroll, session clock, CRT=ON, Sound=Muted, Pipes default
    stopMatrix();
    winState = defaultWindowState();
    jumpToReadmeSection("overview");
    showProfileFact(0);
    syncAppRoute();
    activeCategory = "all";
    filterBtns.forEach((b) => {
      const on = b.dataset.filter === "all";
      b.classList.toggle("active", on);
      b.setAttribute("aria-pressed", String(on));
    });
    searchInput.value = "";
    runSearchFilter();
    Object.keys(savedScroll).forEach((k) => {
      savedScroll[k] = 0;
    });
    document
      .querySelectorAll(".explorer-view, .tabpanel-body, .dialup-panel, .cmd-screen")
      .forEach((el) => {
        el.scrollTop = 0;
      });
    sessionStart = Date.now();
    toggleCrt(true, { silent: true });
    soundEnabled = false;
    syncSoundUI();
    cmdOutput.textContent = "";
    cmdBanner();
    if (window.BardsenScreensaver) {
      window.BardsenScreensaver.setMode("pipes");
    }
    renderDesktop();
  }

  function finishReboot(hadSound) {
    if (!isBooting) return;
    clearBootTimers();
    isBooting = false;
    restoreDefaultDesktop();
    bootPost.hidden = true;
    bootSplash.hidden = true;
    bootOverlay.hidden = true;
    if (hadSound) sfx.startup(true);
  }

  function rebootDesktop() {
    if (isBooting) return;
    closeAllPopups();
    if (window.BardsenScreensaver) window.BardsenScreensaver.stop();
    const hadSound = soundEnabled;
    isBooting = true;

    if (REDUCED_MOTION_MQ.matches) {
      bootOverlay.hidden = false;
      bootPost.hidden = true;
      bootSplash.hidden = false;
      bootTimers.push(setTimeout(() => finishReboot(hadSound), 380));
      return;
    }

    sfx.shutdown(hadSound);
    bootOverlay.hidden = false;
    bootPost.hidden = false;
    bootSplash.hidden = true;
    bootPostLog.textContent = "";

    const postLines = [
      "Workstation : AMD Ryzen 5 / Radeon RX 9070 XT",
      'Displays    : 27" OLED G6 (360 Hz) + 24" onn. FHD (180 Hz)',
      "Audio Bus   : MOTU M2 Studio DAC + Shure SM7B + FiiO FH3",
      "Memory Test : 32768K OK (Dual-Channel DDR4)",
      "Primary IDE : BARDSEN-OS 98 SE [C:\\BARDSEN] ... OK",
      "Network     : Bardsen Hosting (Debian Linux) / SMP (connect.bardsen.org) ... READY",
      "",
      "Starting Bardsen 98...",
    ];

    bootTimers.push(
      setTimeout(() => {
        sfx.postBeep(hadSound);
      }, 120),
    );
    postLines.forEach((line, idx) => {
      bootTimers.push(
        setTimeout(() => {
          bootPostLog.textContent += (idx ? "\n" : "") + line;
        }, 80 + idx * 85),
      );
    });
    bootTimers.push(
      setTimeout(() => {
        bootPost.hidden = true;
        bootSplash.hidden = false;
      }, 880),
    );
    bootTimers.push(
      setTimeout(() => {
        finishReboot(hadSound);
      }, 1980),
    );
  }

  bootOverlay.addEventListener("click", () => finishReboot(false));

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
      if (id !== "welcome-window") {
        titleBar.querySelector(".title-bar-controls").prepend(
          $("title-home-button").content.cloneNode(true),
        );
      }
      titleBar.addEventListener("dblclick", (e) => {
        if (e.target.closest("button")) return;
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
      if (id === "welcome-window" || winState.status[id] !== "open") {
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
      if (btn.dataset.openWindow === "dialup-window" && !MOBILE_MQ.matches) {
        $("name").focus();
      }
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

  if (socialToggle && socialSubmenu && socialArrow) {
    socialToggle.addEventListener("click", () => {
      const nextOpen = socialSubmenu.hidden;
      socialSubmenu.hidden = !nextOpen;
      socialToggle.setAttribute("aria-expanded", String(nextOpen));
      socialArrow.textContent = nextOpen ? "▾" : "▸";
      sfx.click();
    });
  }

  startMenu.querySelectorAll("[data-start-action]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const act = btn.dataset.startAction;
      closeStartMenu();
      if (act === "reload") rebootDesktop();
      else if (act === "full-desktop") resetLayout(true);
      else if (act === "toggle-crt") toggleCrt();
      else if (act === "screensaver" && window.BardsenScreensaver) {
        window.BardsenScreensaver.start();
      }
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
      else if (act === "toggle-crt") toggleCrt();
      else if (act === "launch-screensaver" && window.BardsenScreensaver) {
        window.BardsenScreensaver.start();
      } else if (act === "open-rig") {
        openWindow("notepad-window");
        jumpToReadmeSection("rig", true);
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
      else if (action === "reload") rebootDesktop();
      else if (action === "focus-search") focusExplorerSearch();
      else if (action === "toggle-crt") toggleCrt();
      else if (action === "launch-screensaver" && window.BardsenScreensaver) {
        window.BardsenScreensaver.start();
      } else if (action === "open-about") openAboutModal();
      else if (action === "open-cmd") openWindow("cmd-window");
      else if (action === "open-packripper") openWindow("packripper-window");
      else if (action === "close-notepad") closeWindow("notepad-window");
      else if (action === "copy-discord") {
        copyText("dunl").then(() => sfx.copy());
      } else if (action === "copy-email") {
        copyText("daniel@bardsen.gg").then(() => sfx.copy());
      } else if (action === "copy-smp" || action === "copy-piffikrydder") {
        copyText(action === "copy-smp" ? "connect.bardsen.org" : "piffikrydder.no").then(() => sfx.copy());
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
    const sec = Math.floor((Date.now() - sessionStart) / 1000);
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
        window.BardsenLive.twitchLive = true;
        badge.hidden = false;
        const game = user.stream.game ? user.stream.game.displayName : "Live";
        const viewers = user.stream.viewersCount || 0;
        if (icon) {
          icon.dataset.tooltip = `LIVE NOW: ${game} (${viewers} watching)`;
        }
        modemCell.textContent = `LIVE (${viewers})`;
      } else {
        window.BardsenLive.twitchLive = false;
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

  // Feed 3b: Live Overwatch 2 Career Telemetry (Danyul#11965 via OverFast CORS *)
  let latestOw = null;
  async function loadOverwatchTelemetry(force = false) {
    const icon = $("icon-overwatch");
    const modemCell = $("modem-feed-ow");
    try {
      const r = await telemetryFetch(
        "https://overfast-api.tekrop.fr/players/Danyul-11965/summary",
        { cacheKey: "bds_ow_v1", ttlMs: 900000, force },
      );
      const d = r.data || {};
      const tank = d.competitive && d.competitive.pc && d.competitive.pc.tank;
      const div = tank && tank.division
        ? `${tank.division[0].toUpperCase()}${tank.division.slice(1)} ${tank.tier}`
        : null;
      const season =
        d.competitive && d.competitive.pc ? d.competitive.pc.season : null;
      const endorse = d.endorsement ? d.endorsement.level : null;
      latestOw = { username: d.username || "Danyul", div, season, endorse, title: d.title || "" };
      if (icon) {
        const parts = ["Danyul#11965"];
        if (div) parts.push(`${season ? `S${season} ` : ""}Tank: ${div}`);
        if (endorse) parts.push(`Endorse Lv.${endorse}`);
        icon.dataset.tooltip = parts.join(" • ");
      }
      if (modemCell) {
        modemCell.textContent = div ? `Tank ${div}` : "Danyul#11965";
      }
    } catch (_) {
      if (modemCell) modemCell.textContent = "Danyul#11965";
    }
  }

  // Feed 4: GitHub Build Telemetry (lazy-fetched + 15-min sessionStorage cache)
  let ghLoaded = false;
  async function loadGithubTelemetry(force = false) {
    if (ghLoaded && !force) return;
    const aboutMeta = $("about-build-meta");
    const ghIcon = $("icon-github");
    const modemCell = $("modem-feed-github");

    if (!force) {
      const cached = sessionGet("bds_gh_v1");
      if (cached) {
        ghLoaded = true;
        aboutMeta.textContent = cached.summary;
        if (ghIcon) ghIcon.dataset.tooltip = cached.repoTip;
        modemCell.textContent = cached.short;
        return;
      }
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
      sessionSet("bds_gh_v1", { summary, repoTip, short }, 900000);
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

  window.BardsenLive = { twitchLive: false };

  function refreshAllTelemetry(force = false) {
    loadSmpTelemetry(force);
    loadDiscordTelemetry(force);
    loadTwitchTelemetry(force);
    loadOverwatchTelemetry(force);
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
    "hosting",
    "docker",
    "ping",
    "ow",
    "games",
    "links",
    "dir",
    "color",
    "matrix",
    "reboot",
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
    cmdPrint('Type "help" for commands, or try "neofetch", "hosting", "ping smp", "ow", "matrix", "bsod".');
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
    const chars = "01BARDSEN98LINUXSMP$#%";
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
      "A fatal exception 0E has occurred at 0028:C0011E36 in VXD BARDTINI(01) + 00010E36. Overclocked 56K dialup modem exceeded 56,000 bps.";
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
      cmdPrint("  neofetch / specs   Show workstation & Linux hosting overview");
      cmdPrint("  hosting            Bardsen Hosting & Debian Linux status");
      cmdPrint("  docker ps          List running Linux services");
      cmdPrint("  ping smp           Ping Bardsen SMP (connect.bardsen.org)");
      cmdPrint("  ow                 Show live Overwatch 2 stats (Danyul#11965)");
      cmdPrint("  games / links      List active games or site links");
      cmdPrint("  dir                List virtual C:\\BARDSEN files");
      cmdPrint("  open <app>         Open explorer, notepad, dialup, packs");
      cmdPrint("  crt / sound        Toggle CRT scanlines or Sound Blaster SFX");
      cmdPrint("  reboot             Run authentic Win98 BIOS POST & reboot");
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
      cmdPrint("                Hosting: Bardsen Hosting (Debian Linux / bardsen.org)");
      cmdPrint('                Rig:     RX 9070 XT | 27" OLED G6 360Hz + 24" onn. 180Hz');
      cmdPrint("                Laptop:  Razer Blade 14 (Ryzen 9 / RTX 3070)");
      cmdPrint("                Audio:   MOTU M2 + Shure SM7B + FiiO FH3");
      cmdPrint("                Input:   Razer Viper V3 Pro + Keychron K2 HE");
    } else if (cmd === "hosting") {
      cmdPrint("[BARDSEN HOSTING] Debian Linux Infrastructure — ONLINE", "cmd-line--accent");
      cmdPrint("  Portal         : https://bardsen.org");
      cmdPrint("  Minecraft SMP  : connect.bardsen.org (Survival / No P2W)");
      cmdPrint("  Piffikrydder   : piffikrydder.no (Java Edition / World Map)");
      cmdPrint("  Core Stack     : Debian Linux · Docker · Caddy · Pelican · Tailscale");
      cmdPrint("  AI & Bots      : Self-hosted AI agents & Discord services");
    } else if (cmd === "docker" && arg.startsWith("ps")) {
      cmdPrint("CONTAINER        IMAGE                     STATUS", "cmd-line--cyan");
      cmdPrint("caddy-edge       caddy:2-alpine            Up 42 days (bardsen.org)");
      cmdPrint("pelican-panel    ghcr.io/pelican-dev/panel Up 42 days");
      cmdPrint("bardsen-smp      paper:26.3                Up 19 days (connect.bardsen.org)");
      cmdPrint("tailscale        tailscale/tailscale       Up 42 days");
      cmdPrint("ai-agent         local/openclaw-agent      Up 12 days");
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
    } else if (cmd === "ow" || cmd === "overwatch") {
      if (latestOw) {
        cmdPrint(`Overwatch 2 — Danyul#11965 (${latestOw.title || "Tank Main"})`, "cmd-line--cyan");
        cmdPrint(`  PC Comp Rank : ${latestOw.div ? `Season ${latestOw.season || ""} Tank ${latestOw.div}` : "Unranked"}`);
        cmdPrint(`  Endorsement  : Level ${latestOw.endorse || "-"}`);
        cmdPrint("  Career URL   : https://overwatch.blizzard.com/en-us/career/Danyul-11965/");
      } else {
        cmdPrint("Overwatch 2 — Danyul#11965 | https://overwatch.blizzard.com/en-us/career/Danyul-11965/");
      }
    } else if (cmd === "games") {
      cmdPrint("Active: Fortnite Zero Build, Overwatch 2 (Danyul#11965), League of Legends (NA1), Minecraft (Bardsen SMP and Piffikrydder), Roblox, Pokemon GO.");
    } else if (cmd === "links") {
      cmdPrint("Projects : bardsen.org | bardsen.org/smp | piffikrydder.no | dan.bardsen.org | github.com/BARDTINI");
      cmdPrint("Social   : twitch.tv/BARDTINI | youtube.com/@dunl | tiktok.com/@BARDTINI | instagram.com/ivarsoey | discord.gg/d3qaDWXzMu");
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
      cmdPrint("Classic Windows 98 teal (#008080)");
    } else if (cmd === "reboot" || cmd === "restart") {
      rebootDesktop();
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
      if (window.BardsenScreensaver) {
        window.BardsenScreensaver.start(arg || undefined);
      }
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
     13 & 14. External Module Wiring (PackRipper98 v2 + WebGL 3D Pipes)
     ======================================================================== */
  window.BardsenUI = {
    closeAllPopups,
    openWindow,
    openDialupWith({ topic, prefill } = {}) {
      openWindow("dialup-window");
      if (topic && topicSelect) {
        topicSelect.value = topic;
        msgInput.placeholder =
          TOPIC_PLACEHOLDERS[topic] || TOPIC_PLACEHOLDERS["General / Say Hi"];
      }
      if (prefill && msgInput) msgInput.value = prefill;
    },
  };

  if (window.BardsenPackRipper) {
    window.BardsenPackRipper.init();
  }

  /* ========================================================================
     15. Global Keyboard Shortcuts & Escape Precedence Stack
     ======================================================================== */
  document.addEventListener("keydown", (e) => {
    if (isBooting) {
      e.preventDefault();
      finishReboot(false);
      return;
    }
    if (!bsodOverlay.hidden) {
      e.preventDefault();
      recoverBsod();
      return;
    }
    if (window.BardsenScreensaver && window.BardsenScreensaver.isActive()) {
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
     16. Zero-Highlight Pointer Drag-to-Scroll Across All Scrollable Windows
         (Mouse-only; 6px threshold; keeps clicks & scrollbars intact;
          double-click or Shift/Alt+drag still selects text normally!)
     ======================================================================== */
  const DRAG_SCROLL_SELECTOR =
    ".explorer-view, .notepad-body, .tabpanel-body, .dialup-panel, .cmd-screen, .pr-panel";
  let dragPane = null;
  let dragPointerId = null;
  let dragStartY = 0;
  let dragStartScroll = 0;
  let dragMoved = false;
  let suppressNextClick = false;

  document.addEventListener(
    "mousedown",
    (e) => {
      if (!FINE_POINTER_MQ.matches || e.button !== 0) return;
      if (e.detail >= 2 || e.shiftKey || e.altKey) return;
      const pane = e.target.closest(DRAG_SCROLL_SELECTOR);
      if (!pane || pane.scrollHeight <= pane.clientHeight + 1) return;
      if (
        e.target.closest(
          "input, textarea, select, option, [contenteditable], .pack-rip-strip, .pr-hit-sleeve, summary",
        )
      ) {
        return;
      }
      const rect = pane.getBoundingClientRect();
      const sbW = Math.max(18, pane.offsetWidth - pane.clientWidth);
      if (e.clientX >= rect.right - sbW) return;
      // Block Chromium's native text-selection anchor BEFORE mousemove starts!
      e.preventDefault();
    },
    true,
  );

  document.addEventListener("dragstart", (e) => {
    if (e.target.closest && e.target.closest(DRAG_SCROLL_SELECTOR)) {
      e.preventDefault();
    }
  });

  document.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    if (e.detail >= 2 || e.shiftKey || e.altKey) return;
    const pane = e.target.closest(DRAG_SCROLL_SELECTOR);
    if (!pane || pane.scrollHeight <= pane.clientHeight + 1) return;
    if (
      e.target.closest(
        "input, textarea, select, option, [contenteditable], .pack-rip-strip, .pr-hit-sleeve, summary",
      )
    ) {
      return;
    }
    const rect = pane.getBoundingClientRect();
    const sbW = Math.max(18, pane.offsetWidth - pane.clientWidth);
    if (e.clientX >= rect.right - sbW) return;

    dragPane = pane;
    dragPointerId = e.pointerId;
    dragStartY = e.clientY;
    dragStartScroll = pane.scrollTop;
    dragMoved = false;
  });

  window.addEventListener("pointermove", (e) => {
    if (!dragPane || e.pointerId !== dragPointerId) return;
    const dy = e.clientY - dragStartY;
    if (!dragMoved && Math.abs(dy) >= 6) {
      dragMoved = true;
      document.documentElement.classList.add("is-drag-scrolling");
      const sel = window.getSelection();
      if (sel && sel.rangeCount) sel.removeAllRanges();
    }
    if (dragMoved) {
      dragPane.scrollTop = dragStartScroll - dy * 1.15;
    }
  });

  function endDragScroll(e) {
    if (!dragPane) return;
    if (e && e.pointerId !== undefined && e.pointerId !== dragPointerId) return;
    if (dragMoved) {
      suppressNextClick = true;
      setTimeout(() => {
        suppressNextClick = false;
      }, 60);
    }
    document.documentElement.classList.remove("is-drag-scrolling");
    dragPane = null;
    dragPointerId = null;
    dragMoved = false;
  }

  window.addEventListener("pointerup", endDragScroll);
  window.addEventListener("pointercancel", endDragScroll);
  window.addEventListener("blur", () => endDragScroll());
  window.addEventListener(
    "click",
    (e) => {
      if (suppressNextClick) {
        suppressNextClick = false;
        e.preventDefault();
        e.stopPropagation();
      }
    },
    true,
  );

  /* ========================================================================
     17. Initial Render & Deep-Link Hash Activation
     ======================================================================== */
  renderDesktop();
  applyHashTab();
})();

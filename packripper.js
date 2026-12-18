/* ==========================================================================
   PackRipper98 v4 — packripper.js
   Daily packs, collection and optional coin rewards for bardsen.gg
   Zero dependencies | Win98 UI | Real bardsen.org/api/packs verification
   ========================================================================== */
(function () {
  "use strict";

  const STORAGE_KEY = "bardsen_packripper_v3";
  const V2_KEY = "bardsen_packripper_v2";
  const V1_KEY = "bardsen_packripper_v1";
  const TOKEN_KEY = "bardsen_packs_token";
  const REF_STORAGE_KEY = "bardsen_packs_ref";
  const REF_SENT_KEY = "bardsen_packs_ref_sent";

  const DEFAULT_API_BASE = "https://bardsen.org/api/packs";
  const DISCORD_INVITE_URL = "https://discord.gg/d3qaDWXzMu";
  const HOSTING_URL = "https://bardsen.org";
  const SITE_URL = "https://bardsen.gg";
  const SMP_IP = "connect.bardsen.org";
  const USD_TO_NOK = 10.6;
  const DIALUP_MIN_CHARS = 25;
  const DIALUP_REWARD_BC = 200;
  const REFERRAL_DWELL_MS = 6500;
  const REF_CODE_RE = /^[A-Za-z0-9]{4,12}$/;
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  const RARITY_META = {
    common:   { label: "Common",      dust: 10,  border: "#787878", bgTop: "#f8f8f2", bgBot: "#e5e5dc", artTop: "#007a7a", artBot: "#003366", badgeBg: "#c8c8c8", badgeFg: "#000000" },
    uncommon: { label: "Uncommon",    dust: 25,  border: "#007a24", bgTop: "#eef9ee", bgBot: "#d2edd2", artTop: "#007a4d", artBot: "#003d33", badgeBg: "#00802b", badgeFg: "#ffffff" },
    rare:     { label: "Rare",        dust: 50,  border: "#1050d8", bgTop: "#ebf2ff", bgBot: "#cddfff", artTop: "#002880", artBot: "#0066aa", badgeBg: "#1050d8", badgeFg: "#ffffff" },
    holo:     { label: "Holo",        dust: 100, border: "#9018c8", bgTop: "#f5e6ff", bgBot: "#dafaff", artTop: "#330066", artBot: "#006680", badgeBg: "#8000b0", badgeFg: "#ffff80" },
    secret:   { label: "Secret Gold", dust: 200, border: "#c48c00", bgTop: "#fff7c2", bgBot: "#ffd23f", artTop: "#5c3b00", artBot: "#996800", badgeBg: "#ffd700", badgeFg: "#000000" },
  };

  // 16 verified English Daniel cards
  const CARDS = [
    { id: "floppy",        num: "01/16", name: '3.5" Floppy Disk',       icon: "px-floppy",     rarity: "common",   usd: 2 },
    { id: "modem",         num: "02/16", name: "56K Dialup Modem",       icon: "px-modem",      rarity: "common",   usd: 3 },
    { id: "setup-grid",    num: "03/16", name: "98 Setup Grid",          icon: "px-crt",        rarity: "common",   usd: 2 },
    { id: "bardsen-dos",   num: "04/16", name: "Bardsen-DOS Prompt",     icon: "px-cmd",        rarity: "common",   usd: 3 },
    { id: "fh3-tip",       num: "05/16", name: "FiiO FH3 Silicone Tip",  icon: "px-speaker-on", rarity: "common",   usd: 4 },
    { id: "onn-180",       num: "06/16", name: '24" onn. 180 Hz',        icon: "px-computer",   rarity: "common",   usd: 5 },
    { id: "keychron-k2",   num: "07/16", name: "Keychron K2 HE",         icon: "px-cmd",        rarity: "uncommon", usd: 12 },
    { id: "viper-v3",      num: "08/16", name: "Viper V3 Pro",           icon: "px-steam",      rarity: "uncommon", usd: 14 },
    { id: "smp-pickaxe",   num: "09/16", name: "Bardsen SMP Pickaxe",    icon: "px-smp",        rarity: "uncommon", usd: 13 },
    { id: "danyul-tank",   num: "10/16", name: "Danyul#11965 Tank",      icon: "px-overwatch",  rarity: "uncommon", usd: 15 },
    { id: "motu-m2",       num: "11/16", name: "MOTU M2 Studio DAC",     icon: "px-speaker-on", rarity: "rare",     usd: 28 },
    { id: "fh3-iem",       num: "12/16", name: "FiiO FH3 Studio IEM",    icon: "px-speaker-on", rarity: "rare",     usd: 34 },
    { id: "zero-build",    num: "13/16", name: "Zero Build Crown",       icon: "px-fortnite",   rarity: "rare",     usd: 32 },
    { id: "rx-9070-xt",    num: "14/16", name: "RX 9070 XT + OLED G6",   icon: "px-computer",   rarity: "holo",     usd: 95 },
    { id: "sm7b-holo",     num: "15/16", name: "Shure SM7B Holo",        icon: "px-discord",    rarity: "holo",     usd: 115 },
    { id: "gold-rayquaza", num: "16/16", name: "Gold Mega Rayquaza '98", icon: "px-star",       rarity: "secret",   usd: 390 },
  ];

  const CARD_BY_ID = Object.create(null);
  const CARDS_BY_RARITY = { common: [], uncommon: [], rare: [], holo: [], secret: [] };
  CARDS.forEach((c) => {
    CARD_BY_ID[c.id] = c;
    CARDS_BY_RARITY[c.rarity].push(c);
  });

  const V1_ID_MAP = {
    1: "floppy", 2: "modem", 3: "setup-grid", 5: "fh3-tip", 7: "keychron-k2",
    8: "viper-v3", 9: "smp-pickaxe", 10: "motu-m2", 11: "zero-build",
    12: "rx-9070-xt", 13: "sm7b-holo", 16: "gold-rayquaza",
  };

  const PACKS = [
    { id: "base98", name: "Base Set ’98", cost: 100, dailyEligible: true, themeClass: "pr-pack-card--base", odds: "5 cards, including a Rare or better." },
    { id: "first-holo", name: "1st Edition Holo", cost: 200, dailyEligible: false, themeClass: "pr-pack-card--holo", odds: "5 cards, including a Holo or Secret Gold." },
  ];
  const PACK_BY_ID = Object.create(null);
  PACKS.forEach((p) => { PACK_BY_ID[p.id] = p; });

  // =========================================================================
  // 1. Utilities — Storage, API Base, Dates, Formatting, Safe SFX, Clipboard
  // =========================================================================
  const memStore = Object.create(null);
  const sessMem = Object.create(null);

  function storageGet(k) {
    try {
      const v = window.localStorage.getItem(k);
      if (v !== null) return v;
    } catch (_) {}
    return k in memStore ? memStore[k] : null;
  }
  function storageSet(k, v) {
    memStore[k] = v;
    try { window.localStorage.setItem(k, v); } catch (_) {}
  }
  function storageRemove(k) {
    delete memStore[k];
    try { window.localStorage.removeItem(k); } catch (_) {}
  }
  function sessionGet(k) {
    try {
      const v = window.sessionStorage.getItem(k);
      if (v !== null) return v;
    } catch (_) {}
    return k in sessMem ? sessMem[k] : null;
  }
  function sessionSet(k, v) {
    sessMem[k] = v;
    try { window.sessionStorage.setItem(k, v); } catch (_) {}
  }

  function getApiBase() {
    const raw = (typeof window.BARDSEN_PACKS_API === "string" && window.BARDSEN_PACKS_API.trim())
      ? window.BARDSEN_PACKS_API.trim()
      : DEFAULT_API_BASE;
    return raw.replace(/\/+$/, "");
  }

  function getApiOrigin() {
    try {
      return new URL(getApiBase(), window.location.href).origin;
    } catch (_) {
      return "https://bardsen.org";
    }
  }

  function isLocalDevOrigin(origin) {
    return /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/i.test(String(origin || ""));
  }

  function isAllowedAuthOrigin(origin) {
    if (origin === "https://bardsen.org") return true;
    const apiOrigin = getApiOrigin();
    if (origin === apiOrigin && isLocalDevOrigin(apiOrigin)) return true;
    return false;
  }

  function getLocalDateKey(d) {
    const dt = d || new Date();
    return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
  }

  function formatDuration(totalSec) {
    const mins = Math.max(1, Math.ceil(totalSec / 60));
    const hours = Math.floor(mins / 60);
    return hours ? `${hours}h ${mins % 60}m` : `${mins} min`;
  }

  function getCountdownToMidnight() {
    const now = new Date();
    const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    return formatDuration((next.getTime() - now.getTime()) / 1000);
  }

  const ESC_MAP = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  const esc = (str) => String(str == null ? "" : str).replace(/[&<>"']/g, (ch) => ESC_MAP[ch]);
  const toNok = (usd) => Math.round(usd * USD_TO_NOK);
  const fmtUsdNok = (usd) => `$${Math.round(usd).toLocaleString("en-US")} (~${toNok(Math.round(usd)).toLocaleString("en-US")} NOK)`;
  const fmtCardPrice = (usd) => `$${Math.round(usd).toLocaleString("en-US")} · ${toNok(Math.round(usd)).toLocaleString("en-US")} NOK`;

  const SFX_FALLBACK = {
    foilTear: ["foilTear", "tear", "open"],
    cardFlip: ["cardFlip", "click"],
    rareChime: ["rareChime", "copy"],
    holoFanfare: ["holoFanfare", "holo"],
    coinClink: ["coinClink", "copy"],
    click: ["click"],
    open: ["open"],
    copy: ["copy"],
  };
  function playSfx(name) {
    try {
      const sfx = window.BardsenSFX;
      if (!sfx) return;
      for (const fn of (SFX_FALLBACK[name] || [name])) {
        if (typeof sfx[fn] === "function") { sfx[fn](); return; }
      }
    } catch (_) {}
  }

  async function copyTextSafe(text) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (_) {}
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.cssText = "position:fixed;opacity:0;pointer-events:none";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return Boolean(ok);
    } catch (_) {
      return false;
    }
  }

  // =========================================================================
  // 2. Local Fallback State + Authoritative Server Session State
  // =========================================================================
  const defaultLocalState = () => ({
    v: 3,
    coins: 0,
    packsOpened: 0,
    lastDailyDate: null,
    quests: {},
    cards: {},
  });

  function sanitizeCardsMap(rawMap) {
    const out = {};
    if (!rawMap || typeof rawMap !== "object" || Array.isArray(rawMap)) return out;
    Object.keys(rawMap).forEach((id) => {
      if (!CARD_BY_ID[id]) return;
      const val = rawMap[id];
      const qty = typeof val === "number" ? Math.floor(val) : Math.floor(Number(val && val.qty) || 0);
      if (qty > 0) out[id] = qty;
    });
    return out;
  }

  function sanitizeLocalState(raw) {
    const out = defaultLocalState();
    if (!raw || typeof raw !== "object") return out;
    out.coins = Math.max(0, Math.floor(Number(raw.coins) || 0));
    out.packsOpened = Math.max(0, Math.floor(Number(raw.packsOpened ?? raw.packsRipped) || 0));
    out.lastDailyDate = typeof raw.lastDailyDate === "string" ? raw.lastDailyDate : null;
    if (raw.quests && typeof raw.quests === "object" && raw.quests.dialup) {
      out.quests.dialup = Number(raw.quests.dialup) || Date.now();
    }
    const src = (raw.cards && typeof raw.cards === "object") ? raw.cards
      : (raw.binder && typeof raw.binder === "object") ? raw.binder : null;
    out.cards = sanitizeCardsMap(src);
    return out;
  }

  function loadLocalState() {
    try {
      const s3 = storageGet(STORAGE_KEY);
      if (s3) return sanitizeLocalState(JSON.parse(s3));
    } catch (_) {}
    try {
      const s2 = storageGet(V2_KEY);
      if (s2) {
        const m = sanitizeLocalState(JSON.parse(s2));
        storageSet(STORAGE_KEY, JSON.stringify(m));
        return m;
      }
    } catch (_) {}
    try {
      const s1 = storageGet(V1_KEY);
      if (s1) {
        const v1 = JSON.parse(s1);
        if (v1 && typeof v1 === "object") {
          const m = defaultLocalState();
          m.packsOpened = Math.max(0, Math.floor(Number(v1.packs) || 0));
          if (v1.counts && typeof v1.counts === "object") {
            Object.keys(v1.counts).forEach((k) => {
              const id = V1_ID_MAP[Number(k)];
              const qty = Math.max(0, Math.floor(Number(v1.counts[k]) || 0));
              if (id && CARD_BY_ID[id] && qty > 0) m.cards[id] = qty;
            });
          }
          storageSet(STORAGE_KEY, JSON.stringify(m));
          return m;
        }
      }
    } catch (_) {}
    return defaultLocalState();
  }

  const state = loadLocalState();
  const saveState = () => storageSet(STORAGE_KEY, JSON.stringify(state));

  let authToken = (storageGet(TOKEN_KEY) || "").trim();

  const server = {
    status: "connecting", // "connecting" | "online" | "offline"
    online: false,
    features: {},
    salePrices: {},
    rewards: null,
    refCode: "",
    dailyAvailable: null, // boolean when provided by server
    nextDailyMs: null,    // UTC ms timestamp when next free daily unlocks
    tasks: {
      discord:  { verified: false, username: "" },
      smp:      { verified: false, username: "" },
      hosting:  { accountVerified: false, activeCustomer: false, email: "" },
      referral: { total: 0, today: 0, dailyCap: 5 },
      dialup:   { verified: false },
    },
  };

  // Interactive inline task UI states (preserved across re-renders)
  const smpUi = { code: "", command: "", expiresAt: null };
  const hostingUi = { email: "", sentEmail: "", code: "", codeSent: false };
  const busy = {
    open: false,
    sell: false,
    reward: false,
    discord: false,
    smpChallenge: false,
    smpVerify: false,
    hostingSend: false,
    hostingVerify: false,
    retry: false,
  };

  let sessionPromise = null;
  let discordPopup = null;
  let discordPollTimer = null;

  function setAuthToken(tok) {
    if (typeof tok !== "string" || !tok.trim()) return;
    authToken = tok.trim();
    storageSet(TOKEN_KEY, authToken);
  }

  function clearAuthToken() {
    authToken = "";
    storageRemove(TOKEN_KEY);
  }

  function parseIsoMs(val) {
    if (typeof val === "number" && Number.isFinite(val) && val > 0) return val;
    if (typeof val === "string" && val.trim()) {
      const ms = Date.parse(val);
      if (Number.isFinite(ms)) return ms;
    }
    return null;
  }

  function applyServerPayload(payload) {
    if (!payload || typeof payload !== "object") return;
    const s = (payload.session && typeof payload.session === "object") ? payload.session
      : (payload.user && typeof payload.user === "object") ? payload.user
      : (payload.state && typeof payload.state === "object") ? payload.state
      : payload;

    const tok = payload.token || s.token;
    if (typeof tok === "string" && tok.trim()) setAuthToken(tok);

    const coinsVal = s.coins ?? payload.coins ?? s.balance ?? payload.balance;
    if (coinsVal !== undefined && coinsVal !== null && Number.isFinite(Number(coinsVal))) {
      state.coins = Math.max(0, Math.floor(Number(coinsVal)));
    }

    const packsVal = s.packsOpened ?? payload.packsOpened ?? s.packs_opened;
    if (packsVal !== undefined && packsVal !== null && Number.isFinite(Number(packsVal))) {
      state.packsOpened = Math.max(0, Math.floor(Number(packsVal)));
    }

    const cardsSrc = (s.cards && !Array.isArray(s.cards)) ? s.cards
      : (payload.cards && !Array.isArray(payload.cards)) ? payload.cards
      : (s.collection && !Array.isArray(s.collection)) ? s.collection
      : (payload.collection && !Array.isArray(payload.collection)) ? payload.collection
      : null;
    if (cardsSrc) state.cards = sanitizeCardsMap(cardsSrc);
    if (s.salePrices) server.salePrices = s.salePrices;
    if (s.rewards) server.rewards = s.rewards;

    const dailyRaw = s.dailyAvailable ?? payload.dailyAvailable ?? s.dailyReady ?? payload.dailyReady ?? s.canClaimDaily;
    if (typeof dailyRaw === "boolean") {
      server.dailyAvailable = dailyRaw;
      if (!dailyRaw) state.lastDailyDate = getLocalDateKey();
    }

    const nextDailyRaw = s.nextDailyUtc ?? payload.nextDailyUtc ?? s.nextDailyAt ?? payload.nextDailyAt ?? s.dailyResetAt;
    if (nextDailyRaw === null) {
      server.nextDailyMs = null;
    } else if (nextDailyRaw !== undefined) {
      const ms = parseIsoMs(nextDailyRaw);
      if (ms !== null) server.nextDailyMs = ms;
    } else if (dailyRaw === false && server.nextDailyMs !== null && server.nextDailyMs <= Date.now()) {
      server.nextDailyMs = null;
    }

    const refCodeRaw = s.refCode ?? payload.refCode ?? s.referralCode ?? payload.referralCode;
    if (typeof refCodeRaw === "string" && REF_CODE_RE.test(refCodeRaw.trim())) {
      server.refCode = refCodeRaw.trim();
    }

    const tasks = s.tasks || payload.tasks || s.verifications || payload.verifications || s;
    if (tasks && typeof tasks === "object") {
      if (tasks.discord && typeof tasks.discord === "object") {
        const d = tasks.discord;
        if (typeof (d.verified ?? d.done ?? d.claimed) === "boolean") {
          server.tasks.discord.verified = Boolean(d.verified ?? d.done ?? d.claimed);
        }
        if (d.username || d.tag || d.handle) {
          server.tasks.discord.username = String(d.username || d.tag || d.handle).replace(/^@/, "");
        }
      }
      if (tasks.smp && typeof tasks.smp === "object") {
        const m = tasks.smp;
        if (typeof (m.verified ?? m.done ?? m.claimed) === "boolean") {
          server.tasks.smp.verified = Boolean(m.verified ?? m.done ?? m.claimed);
        }
        if (m.username || m.mcUsername || m.player) {
          server.tasks.smp.username = String(m.username || m.mcUsername || m.player);
        }
        if (!server.tasks.smp.verified && (m.pendingCode || m.code || m.challengeCode)) {
          smpUi.code = String(m.pendingCode || m.code || m.challengeCode);
          smpUi.command = String(m.command || `!pack ${smpUi.code}`);
          smpUi.expiresAt = parseIsoMs(m.expiresAt);
        }
      }
      if (tasks.hosting && typeof tasks.hosting === "object") {
        const h = tasks.hosting;
        if (typeof (h.accountVerified ?? h.verified ?? h.done) === "boolean") {
          server.tasks.hosting.accountVerified = Boolean(h.accountVerified ?? h.verified ?? h.done);
        }
        if (typeof (h.activeCustomer ?? h.paidVerified ?? h.customerVerified) === "boolean") {
          server.tasks.hosting.activeCustomer = Boolean(h.activeCustomer ?? h.paidVerified ?? h.customerVerified);
        }
        if (h.email || h.maskedEmail) {
          server.tasks.hosting.email = String(h.email || h.maskedEmail);
          if (!hostingUi.email && EMAIL_RE.test(server.tasks.hosting.email) && !server.tasks.hosting.email.includes("*")) {
            hostingUi.email = server.tasks.hosting.email;
          }
        }
      }
      const refObj = tasks.referral || tasks.referrals || s.referrals || payload.referrals;
      if (refObj && typeof refObj === "object") {
        if (typeof refObj.refCode === "string" && REF_CODE_RE.test(refObj.refCode.trim())) {
          server.refCode = refObj.refCode.trim();
        }
        const totalVal = refObj.total ?? refObj.count ?? refObj.verifiedTotal;
        const todayVal = refObj.today ?? refObj.todayCount ?? refObj.verifiedToday;
        const capVal = refObj.dailyCap ?? refObj.maxPerDay ?? refObj.limit;
        if (Number.isFinite(Number(totalVal))) server.tasks.referral.total = Math.max(0, Math.floor(Number(totalVal)));
        if (Number.isFinite(Number(todayVal))) server.tasks.referral.today = Math.max(0, Math.floor(Number(todayVal)));
        if (Number.isFinite(Number(capVal)) && Number(capVal) > 0) server.tasks.referral.dailyCap = Math.floor(Number(capVal));
      }
      if (tasks.dialup && typeof tasks.dialup === "object") {
        const dl = tasks.dialup;
        if (typeof (dl.verified ?? dl.done ?? dl.claimed) === "boolean") {
          server.tasks.dialup.verified = Boolean(dl.verified ?? dl.done ?? dl.claimed);
          if (server.tasks.dialup.verified && !state.quests.dialup) state.quests.dialup = Date.now();
        }
      }
    }

    // Flat fallbacks & server.py top-level refCount/refToday/refDailyCap fields
    const refTotalFlat = s.refCount ?? payload.refCount ?? s.referralsTotal ?? payload.referralsTotal;
    const refTodayFlat = s.refToday ?? payload.refToday ?? s.referralsToday ?? payload.referralsToday;
    const refCapFlat = s.refDailyCap ?? payload.refDailyCap;
    if (refTotalFlat !== undefined && Number.isFinite(Number(refTotalFlat))) {
      server.tasks.referral.total = Math.max(0, Math.floor(Number(refTotalFlat)));
    }
    if (refTodayFlat !== undefined && Number.isFinite(Number(refTodayFlat))) {
      server.tasks.referral.today = Math.max(0, Math.floor(Number(refTodayFlat)));
    }
    if (refCapFlat !== undefined && Number.isFinite(Number(refCapFlat)) && Number(refCapFlat) > 0) {
      server.tasks.referral.dailyCap = Math.floor(Number(refCapFlat));
    }
    if (typeof (s.discordVerified ?? payload.discordVerified) === "boolean") {
      server.tasks.discord.verified = Boolean(s.discordVerified ?? payload.discordVerified);
    }
    if (s.discordUsername || payload.discordUsername) {
      server.tasks.discord.username = String(s.discordUsername || payload.discordUsername).replace(/^@/, "");
    }
    if (typeof (s.smpVerified ?? payload.smpVerified) === "boolean") {
      server.tasks.smp.verified = Boolean(s.smpVerified ?? payload.smpVerified);
    }
    if (s.mcUsername || payload.mcUsername || s.smpUsername || payload.smpUsername) {
      server.tasks.smp.username = String(s.mcUsername || payload.mcUsername || s.smpUsername || payload.smpUsername);
    }
    if (typeof (s.hostingAccountVerified ?? payload.hostingAccountVerified) === "boolean") {
      server.tasks.hosting.accountVerified = Boolean(s.hostingAccountVerified ?? payload.hostingAccountVerified);
    }
    if (typeof (s.hostingActiveCustomer ?? payload.hostingActiveCustomer) === "boolean") {
      server.tasks.hosting.activeCustomer = Boolean(s.hostingActiveCustomer ?? payload.hostingActiveCustomer);
    }
    if (typeof (s.dialupVerified ?? payload.dialupVerified ?? s.dialupClaimed ?? payload.dialupClaimed) === "boolean") {
      server.tasks.dialup.verified = Boolean(s.dialupVerified ?? payload.dialupVerified ?? s.dialupClaimed ?? payload.dialupClaimed);
      if (server.tasks.dialup.verified && !state.quests.dialup) state.quests.dialup = Date.now();
    }
    if (Number.isFinite(Number(s.referralsTotal ?? payload.referralsTotal))) {
      server.tasks.referral.total = Math.max(0, Math.floor(Number(s.referralsTotal ?? payload.referralsTotal)));
    }
    if (Number.isFinite(Number(s.referralsToday ?? payload.referralsToday))) {
      server.tasks.referral.today = Math.max(0, Math.floor(Number(s.referralsToday ?? payload.referralsToday)));
    }

    saveState();
    // A complete server collection already includes the result of this action.
    return Boolean(cardsSrc);
  }

  function isDailyAvailable() {
    if (server.online) {
      if (server.dailyAvailable === true) return true;
      if (server.dailyAvailable === false) {
        if (server.nextDailyMs !== null && server.nextDailyMs <= Date.now()) return true;
        return false;
      }
      if (server.nextDailyMs !== null) return server.nextDailyMs <= Date.now();
    }
    return state.lastDailyDate !== getLocalDateKey();
  }

  function getDailyCountdownText() {
    if (server.online && server.nextDailyMs !== null && server.nextDailyMs > Date.now()) {
      return formatDuration((server.nextDailyMs - Date.now()) / 1000);
    }
    return getCountdownToMidnight();
  }

  const getBalance = () => state.coins;
  const isDialupDone = () => (server.online ? server.tasks.dialup.verified : Boolean(state.quests.dialup));

  function computeCollectionStats() {
    let owned = 0, totalUsd = 0, extraCount = 0, extraBc = 0;
    CARDS.forEach((c) => {
      const qty = state.cards[c.id] || 0;
      if (qty <= 0) return;
      owned += 1;
      totalUsd += qty * c.usd;
      if (qty > 1) {
        extraCount += qty - 1;
        extraBc += (qty - 1) * RARITY_META[c.rarity].dust;
      }
    });
    return { owned, total: CARDS.length, totalUsd, totalNok: toNok(totalUsd), extraCount, extraBc };
  }

  // =========================================================================
  // 3. Backend HTTP Client & Session Bootstrap
  // =========================================================================
  async function apiRequest(path, opts) {
    const o = opts || {};
    const method = o.method || "POST";
    const timeoutMs = o.timeoutMs || 8000;
    const url = `${getApiBase()}${path}`;
    const headers = { Accept: "application/json" };
    if (o.body !== undefined) headers["Content-Type"] = "application/json";
    if (o.auth !== false && authToken) headers.Authorization = `Bearer ${authToken}`;

    const ctrl = typeof AbortController === "function" ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : null;

    try {
      const res = await fetch(url, {
        method,
        headers,
        body: o.body !== undefined ? JSON.stringify(o.body) : undefined,
        credentials: "omit",
        mode: "cors",
        signal: ctrl ? ctrl.signal : undefined,
      });
      if (timer) clearTimeout(timer);

      const ct = String(res.headers.get("content-type") || "").toLowerCase();
      const text = await res.text();
      let data = null;
      if (text) {
        try { data = JSON.parse(text); } catch (_) { data = null; }
      }

      // Non-JSON 404/405/5xx (e.g. nginx proxy before backend deploys) = server offline
      const isJson = Boolean(data && typeof data === "object") || ct.includes("application/json");
      if (!isJson && !res.ok) {
        return { ok: false, networkError: true, status: res.status, data: null, error: "Verification server unavailable." };
      }
      if (res.status === 502 || res.status === 503 || res.status === 504) {
        return { ok: false, networkError: true, status: res.status, data, error: "Verification server unavailable." };
      }
      if (!res.ok) {
        const errMsg = (data && (data.error || data.message)) || `Server error (${res.status})`;
        return { ok: false, networkError: false, status: res.status, data, error: String(errMsg) };
      }
      return { ok: true, networkError: false, status: res.status, data: data || {} };
    } catch (_) {
      if (timer) clearTimeout(timer);
      return { ok: false, networkError: true, status: 0, data: null, error: "Cannot reach verification server." };
    }
  }

  function markServerOffline() {
    server.online = false;
    server.status = "offline";
    updateChrome();
    renderViewSafe();
  }

  async function syncSession(opts) {
    const o = opts || {};
    if (sessionPromise) return sessionPromise;

    if (!server.online && !o.silent) {
      server.status = "connecting";
      updateChrome();
      renderViewSafe();
    }

    sessionPromise = (async () => {
      try {
        const hadToken = Boolean(authToken);
        const hasLegacyCards = Object.keys(state.cards).length > 0 || state.packsOpened > 0;
        const body = (!hadToken && hasLegacyCards)
          ? { migrate: { cards: { ...state.cards }, packsOpened: state.packsOpened } }
          : {};

        let res = await apiRequest("/session", { method: "POST", body, timeoutMs: 8000 });

        // If stored token expired/invalid, clear once and request a fresh session
        if (!res.ok && !res.networkError && res.status === 401 && hadToken) {
          clearAuthToken();
          const retryBody = hasLegacyCards
            ? { migrate: { cards: { ...state.cards }, packsOpened: state.packsOpened } }
            : {};
          res = await apiRequest("/session", { method: "POST", body: retryBody, auth: false, timeoutMs: 8000 });
        }

        if (res.ok && res.data?.ok && res.data.state && res.data.token) {
          // The first server session imports local cards and packs, but not local coins.
          if (!hadToken && (hasLegacyCards || state.coins) && !storageGet(STORAGE_KEY + "_offline_backup")) {
            storageSet(STORAGE_KEY + "_offline_backup", JSON.stringify(state));
          }
          server.features = res.data.features || {};
          server.online = true;
          server.status = "online";
          applyServerPayload(res.data);
          updateChrome();
          renderViewSafe();
          return true;
        }

        server.online = false;
        server.status = "offline";
        updateChrome();
        renderViewSafe();
        return false;
      } finally {
        sessionPromise = null;
      }
    })();

    return sessionPromise;
  }

  // =========================================================================
  // 4. Automatic Referral Tracking on Page Load (6,500 ms Visible Tab Dwell)
  // =========================================================================
  let referralTrackerStarted = false;

  async function sendReferralHit(refCode, dwellMs) {
    // Let any in-flight initial session complete briefly so self-referral bearer token is sent
    if (sessionPromise) {
      try {
        await Promise.race([
          sessionPromise,
          new Promise((resolve) => setTimeout(resolve, 1500)),
        ]);
      } catch (_) {}
    }
    const res = await apiRequest("/referral/hit", {
      method: "POST",
      body: { refCode, dwellMs: Math.max(REFERRAL_DWELL_MS, Math.round(dwellMs)) },
      timeoutMs: 8000,
    });
    if (!res.networkError) {
      sessionSet(REF_SENT_KEY, refCode);
    }
  }

  function startReferralTracker() {
    if (referralTrackerStarted) return;
    referralTrackerStarted = true;

    let refCode = "";
    try {
      const urlRef = new URLSearchParams(window.location.search).get("ref");
      if (urlRef && REF_CODE_RE.test(urlRef.trim())) {
        refCode = urlRef.trim();
        sessionSet(REF_STORAGE_KEY, refCode);
      }
    } catch (_) {}

    if (!refCode) {
      const storedRef = sessionGet(REF_STORAGE_KEY);
      if (storedRef && REF_CODE_RE.test(storedRef.trim())) {
        refCode = storedRef.trim();
      }
    }

    if (!refCode || sessionGet(REF_SENT_KEY) === refCode) return;

    let accumulatedMs = 0;
    let visibleSince = document.hidden ? null : Date.now();
    let timerId = null;
    let sent = false;

    function finish() {
      if (sent) return;
      sent = true;
      if (timerId) { clearTimeout(timerId); timerId = null; }
      document.removeEventListener("visibilitychange", onVisibility);
      const totalDwell = accumulatedMs + (visibleSince !== null ? Date.now() - visibleSince : 0);
      sendReferralHit(refCode, totalDwell);
    }

    function schedule() {
      if (sent || document.hidden) return;
      const elapsed = accumulatedMs + (visibleSince !== null ? Date.now() - visibleSince : 0);
      const remaining = REFERRAL_DWELL_MS - elapsed;
      if (remaining <= 0) { finish(); return; }
      if (timerId) clearTimeout(timerId);
      timerId = setTimeout(() => {
        if (!document.hidden) finish();
      }, remaining + 20);
    }

    function onVisibility() {
      if (sent) return;
      if (document.hidden) {
        if (visibleSince !== null) {
          accumulatedMs += Date.now() - visibleSince;
          visibleSince = null;
        }
        if (timerId) { clearTimeout(timerId); timerId = null; }
      } else {
        visibleSince = Date.now();
        schedule();
      }
    }

    document.addEventListener("visibilitychange", onVisibility);
    if (!document.hidden) schedule();
  }

  // =========================================================================
  // 5. Pack Engine (Server-Authoritative Online + Local Daily Fallback Offline)
  // =========================================================================
  function drawLocalPackCards(packId) {
    const picked = new Set();
    const out = [];
    const add = (rarity) => {
      const pool = CARDS_BY_RARITY[rarity];
      const fresh = pool.filter((c) => !picked.has(c.id));
      const list = fresh.length ? fresh : pool;
      const card = list[Math.floor(Math.random() * list.length)];
      picked.add(card.id);
      out.push(card);
    };
    if (packId === "first-holo") {
      add("common");
      add(Math.random() < 0.5 ? "common" : "uncommon");
      add("uncommon");
      add(Math.random() < 0.6 ? "uncommon" : "rare");
      add(Math.random() < 0.2 ? "secret" : "holo");
    } else {
      add("common");
      add("common");
      add(Math.random() < 0.6 ? "common" : "uncommon");
      add(Math.random() < 0.85 ? "uncommon" : "rare");
      const r = Math.random();
      add(r < 0.06 ? "secret" : r < 0.3 ? "holo" : "rare");
    }
    return out;
  }

  function extractPulledSlots(data, prevCards) {
    const rawList = Array.isArray(data.pulls) ? data.pulls
      : Array.isArray(data.pull) ? data.pull
      : Array.isArray(data.pulled) ? data.pulled
      : Array.isArray(data.pulledCards) ? data.pulledCards
      : Array.isArray(data.drawn) ? data.drawn
      : Array.isArray(data.slots) ? data.slots
      : Array.isArray(data.cards) ? data.cards
      : (data.pack && Array.isArray(data.pack.cards)) ? data.pack.cards
      : null;

    if (!rawList || rawList.length === 0) return null;

    const seenNew = new Set();
    const slots = [];
    rawList.slice(0, 5).forEach((entry, index) => {
      const id = typeof entry === "string"
        ? entry
        : (entry && (entry.id || entry.cardId || (entry.card && entry.card.id)));
      const card = id ? CARD_BY_ID[id] : null;
      if (!card) return;
      const explicitNew = entry && typeof entry === "object" && typeof entry.isNew === "boolean" ? entry.isNew : null;
      const isNew = explicitNew !== null ? explicitNew : (!(prevCards[card.id] > 0) && !seenNew.has(card.id));
      seenNew.add(card.id);
      const isHit = (entry && typeof entry === "object" && typeof entry.isHit === "boolean") ? entry.isHit : index === 4;
      slots.push({ card, index, isHit, isNew });
    });

    return slots.length === 5 ? slots : null;
  }

  function showCards(pack, slots) {
    activePull = { pack, slots };
    playSfx("foilTear");
    showView("reveal");
    playFlipSfx(slots.map(slot => slot.card));
  }

  async function openPack(pack, price) {
    if (busy.open || !pack || server.status === "connecting") return;
    if (sessionPromise) await sessionPromise;
    if (busy.open || !["open", "more"].includes(activeView)) return;
    const useDaily = pack.dailyEligible && isDailyAvailable();
    // Never spend coins if the button the visitor chose was labeled free.
    if (price !== (useDaily ? 0 : pack.cost) || price > state.coins) {
      renderView();
      return;
    }

    if (server.online) {
      busy.open = true;
      renderView();
      const prevCards = { ...state.cards };
      const res = await apiRequest("/open", {
        method: "POST",
        body: { packId: pack.id, useDaily },
        timeoutMs: 10000,
      });
      busy.open = false;

      if (res.networkError) {
        markServerOffline();
        showToast("Connection lost. Try again to play offline.", "info");
        return;
      }
      if (!res.ok) {
        if (res.data) applyServerPayload(res.data);
        showToast(res.error || "Could not open pack.", "error");
        await syncSession({ silent: true });
        return;
      }

      const slots = extractPulledSlots(res.data, prevCards);
      const hasCollectionMap = applyServerPayload(res.data);

      if (!slots) {
        showToast("The pack could not be displayed. Check your Binder.", "error");
        updateChrome();
        renderView();
        return;
      }
      if (!hasCollectionMap) {
        slots.forEach((s) => { state.cards[s.card.id] = (state.cards[s.card.id] || 0) + 1; });
        saveState();
      }

      showCards(pack, slots);
      return;
    }

    // Offline local fallback (1 Free Daily Pack + local balance)
    if (useDaily) state.lastDailyDate = getLocalDateKey();
    else state.coins -= pack.cost;
    state.packsOpened += 1;

    const seenNew = new Set();
    const slots = drawLocalPackCards(pack.id).map((card, index) => {
      const isNew = !(state.cards[card.id] > 0) && !seenNew.has(card.id);
      seenNew.add(card.id);
      state.cards[card.id] = (state.cards[card.id] || 0) + 1;
      return { card, index, isHit: index === 4, isNew };
    });

    saveState();
    showCards(pack, slots);
  }

  // =========================================================================
  // 6. Crisp 800x360 <canvas> Pull PNG Exporter (Stamped BARDSEN.GG)
  // =========================================================================
  function drawPixelSymbol(ctx, symbolId, dx, dy, size) {
    const sym = document.getElementById(symbolId);
    const rects = sym ? sym.querySelectorAll("rect") : [];
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    if (rects.length > 0) {
      const s = size / 16;
      rects.forEach((r) => {
        let fill = r.getAttribute("fill") || "#000000";
        if (fill.indexOf("var(") === 0) fill = "#008080";
        ctx.fillStyle = fill;
        ctx.fillRect(
          Math.round(dx + parseFloat(r.getAttribute("x") || "0") * s),
          Math.round(dy + parseFloat(r.getAttribute("y") || "0") * s),
          Math.max(1, Math.round(parseFloat(r.getAttribute("width") || "0") * s)),
          Math.max(1, Math.round(parseFloat(r.getAttribute("height") || "0") * s)),
        );
      });
    } else {
      ctx.fillStyle = "#ffff00";
      ctx.fillRect(dx + 16, dy + 16, size - 32, size - 32);
    }
    ctx.restore();
  }

  function drawWrapped(ctx, text, cx, y, maxW, lineH) {
    const lines = [];
    let line = "";
    String(text).split(/\s+/).forEach((w) => {
      const test = line ? `${line} ${w}` : w;
      if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = w; }
      else line = test;
    });
    if (line) lines.push(line);
    lines.slice(0, 2).forEach((ln, i) => ctx.fillText(ln, cx, y + i * lineH, maxW));
  }

  function fillVGrad(ctx, x, y, w, h, top, bot) {
    const g = ctx.createLinearGradient(x, y, x, y + h);
    g.addColorStop(0, top);
    g.addColorStop(1, bot);
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, h);
  }

  function drawText(ctx, text, x, y, font, color, align, maxW) {
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.textAlign = align || "left";
    if (maxW) ctx.fillText(text, x, y, maxW);
    else ctx.fillText(text, x, y);
  }

  function renderPullCanvas(pull) {
    const W = 800, H = 360, canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");

    ctx.fillStyle = "#c0c0c0";
    ctx.fillRect(0, 0, W, H);
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#ffffff";
    ctx.strokeRect(1, 1, W - 2, H - 2);
    ctx.strokeStyle = "#404040";
    ctx.strokeRect(3, 3, W - 6, H - 6);

    const tg = ctx.createLinearGradient(8, 8, W - 8, 8);
    tg.addColorStop(0, "#000080");
    tg.addColorStop(1, "#1084d0");
    ctx.fillStyle = tg;
    ctx.fillRect(8, 8, W - 16, 28);
    drawText(ctx, `PackRipper98 — ${pull.pack.name}`, 18, 27, "bold 14px Tahoma, Verdana, sans-serif", "#ffffff", "left");
    drawText(ctx, "BARDSEN.GG", W - 18, 27, "bold 14px Tahoma, Verdana, sans-serif", "#ffff00", "right");

    ctx.fillStyle = "#083a44";
    ctx.fillRect(8, 42, W - 16, 272);
    ctx.strokeStyle = "#000000";
    ctx.lineWidth = 1;
    ctx.strokeRect(8.5, 42.5, W - 17, 271);

    const cardW = 142, cardH = 248, gap = 12;
    const startX = Math.round((W - (cardW * 5 + gap * 4)) / 2);
    let totalUsd = 0;

    pull.slots.forEach((slot, i) => {
      const card = slot.card, meta = RARITY_META[card.rarity];
      const x = startX + i * (cardW + gap), y = 54, cx = x + cardW / 2;
      totalUsd += card.usd;

      if (slot.isHit) {
        ctx.save();
        ctx.shadowColor = card.rarity === "secret" ? "#ffd700" : card.rarity === "holo" ? "#d040ff" : "#3888ff";
        ctx.shadowBlur = 14;
        ctx.fillStyle = meta.border;
        ctx.fillRect(x - 2, y - 2, cardW + 4, cardH + 4);
        ctx.restore();
      }

      fillVGrad(ctx, x, y, cardW, cardH, meta.bgTop, meta.bgBot);
      ctx.strokeStyle = meta.border;
      ctx.lineWidth = slot.isHit ? 3 : 2;
      ctx.strokeRect(x + 1, y + 1, cardW - 2, cardH - 2);
      drawText(ctx, `#${card.num}`, x + 8, y + 18, "bold 10px Consolas, monospace", "#333333", "left");

      if (slot.isHit) {
        ctx.fillStyle = meta.badgeBg;
        ctx.fillRect(x + cardW - 42, y + 7, 34, 14);
        drawText(ctx, "HIT", x + cardW - 25, y + 17, "bold 9px Tahoma, Verdana, sans-serif", meta.badgeFg, "center");
      }

      fillVGrad(ctx, x + 10, y + 26, cardW - 20, 104, meta.artTop, meta.artBot);
      ctx.strokeStyle = "#000000";
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 10.5, y + 26.5, cardW - 21, 103);
      drawPixelSymbol(ctx, card.icon, x + 10 + Math.round((cardW - 84) / 2), y + 46, 64);

      ctx.font = "bold 12px Tahoma, Verdana, sans-serif";
      ctx.fillStyle = "#000000";
      ctx.textAlign = "center";
      drawWrapped(ctx, card.name, cx, y + 148, cardW - 14, 15);

      const pillX = x + Math.round((cardW - 96) / 2);
      ctx.fillStyle = meta.badgeBg;
      ctx.fillRect(pillX, y + 186, 96, 18);
      ctx.strokeStyle = "#000000";
      ctx.strokeRect(pillX + 0.5, y + 186.5, 95, 17);
      drawText(ctx, meta.label.toUpperCase(), cx, y + 199, "bold 10px Tahoma, Verdana, sans-serif", meta.badgeFg, "center");
      drawText(ctx, fmtCardPrice(card.usd), cx, y + 228, "bold 11px Tahoma, Verdana, sans-serif", "#005500", "center", cardW - 10);
    });

    const stats = computeCollectionStats();
    ctx.fillStyle = "#dfdfdf";
    ctx.fillRect(8, 322, W - 16, 28);
    ctx.strokeStyle = "#808080";
    ctx.strokeRect(8.5, 322.5, W - 17, 27);
    drawText(ctx, `Pull Value: ${fmtUsdNok(totalUsd)}   |   My Cards: ${stats.owned}/${stats.total}`, 18, 340, "bold 12px Tahoma, Verdana, sans-serif", "#000000", "left");
    drawText(ctx, "BARDSEN.GG", W - 18, 340, "bold 12px Tahoma, Verdana, sans-serif", "#000080", "right");
    return canvas;
  }

  function savePullPng() {
    if (!activePull) return;
    const canvas = renderPullCanvas(activePull);
    const filename = `bardsen-gg-pull-${getLocalDateKey()}.png`;
    const download = (url, revoke) => {
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      if (revoke) setTimeout(() => URL.revokeObjectURL(url), 2000);
      playSfx("copy");
      showToast("Image saved.", "success");
    };
    if (typeof canvas.toBlob === "function") {
      canvas.toBlob((b) => download(b ? URL.createObjectURL(b) : canvas.toDataURL("image/png"), Boolean(b)), "image/png");
    } else {
      download(canvas.toDataURL("image/png"), false);
    }
  }

  // =========================================================================
  // 7. Server-Verified Earn Actions & Duplicate Dusting
  // =========================================================================
  function stopDiscordPoll() {
    if (discordPollTimer) {
      clearInterval(discordPollTimer);
      discordPollTimer = null;
    }
  }

  function startDiscordOAuth() {
    if (!server.online || !authToken || server.tasks.discord.verified) return;
    playSfx("click");

    const w = 520, h = 680;
    const dualLeft = window.screenLeft !== undefined ? window.screenLeft : window.screenX;
    const dualTop = window.screenTop !== undefined ? window.screenTop : window.screenY;
    const winW = window.innerWidth || document.documentElement.clientWidth || screen.width;
    const winH = window.innerHeight || document.documentElement.clientHeight || screen.height;
    const left = Math.max(0, Math.round(dualLeft + (winW - w) / 2));
    const top = Math.max(0, Math.round(dualTop + (winH - h) / 2));
    const url = `${getApiBase()}/auth/discord/start?token=${encodeURIComponent(authToken)}`;

    const popup = window.open(
      url,
      "bardsen_packs_discord_oauth",
      `width=${w},height=${h},left=${left},top=${top},resizable=yes,scrollbars=yes`,
    );

    if (!popup) {
      showToast("Popup blocked — allow popups for bardsen.gg to verify Discord.", "error");
      return;
    }

    discordPopup = popup;
    busy.discord = true;
    renderEarnPanel();

    stopDiscordPoll();
    const startedAt = Date.now();
    discordPollTimer = setInterval(() => {
      if (!discordPopup || discordPopup.closed || Date.now() - startedAt > 300000) {
        stopDiscordPoll();
        discordPopup = null;
        if (busy.discord) {
          busy.discord = false;
          renderEarnPanel();
          syncSession({ silent: true });
        }
      }
    }, 600);
  }

  function handleWindowMessage(e) {
    if (!isAllowedAuthOrigin(e.origin)) return;
    const data = e.data;
    if (!data || typeof data !== "object" || data.type !== "bardsen_packs_discord") return;

    stopDiscordPoll();
    busy.discord = false;
    try {
      if (discordPopup && !discordPopup.closed) discordPopup.close();
    } catch (_) {}
    discordPopup = null;

    const failed = data.ok === false || Boolean(data.error);
    if (failed) {
      const code = String(data.code || "").toLowerCase();
      const rawErr = String(data.error || data.message || "");
      const msg = (code === "not_in_guild" || code === "not_member")
        ? "Join the Bardsen Hosting Discord server first, then click Verify Discord!"
        : (rawErr || "Discord verification failed — make sure you joined the server first.");
      showToast(msg, "error");
      renderEarnPanel();
      return;
    }

    applyServerPayload(data);
    const uname = String(
      data.username || data.discordUsername || (data.discord && data.discord.username) || server.tasks.discord.username || "",
    ).replace(/^@/, "");
    server.tasks.discord.verified = true;
    if (uname) server.tasks.discord.username = uname;

    const awarded = Math.max(0, Math.floor(Number(data.awarded ?? data.coinsAdded ?? data.reward ?? 250) || 0));
    if (awarded > 0) playSfx("coinClink");
    else playSfx("copy");

    const who = uname ? `@${uname}` : "Discord";
    const toastText = data.alreadyVerified
      ? `${who} is already verified!`
      : `Verified ${who}! +${awarded || 250} coins`;
    showToast(toastText, "success");

    updateChrome();
    renderViewSafe();
    syncSession({ silent: true });
  }

  async function requestSmpChallenge() {
    if (!server.online || busy.smpChallenge || server.tasks.smp.verified) return;
    playSfx("click");
    busy.smpChallenge = true;
    renderEarnPanel();

    const res = await apiRequest("/smp/challenge", { method: "POST", body: {}, timeoutMs: 10000 });
    busy.smpChallenge = false;

    if (res.networkError) {
      markServerOffline();
      showToast("Verification server is offline.", "error");
      return;
    }
    if (!res.ok) {
      showToast(res.error || "Could not create SMP code.", "error");
      renderEarnPanel();
      return;
    }

    const code = String(res.data.code || res.data.challengeCode || "").trim();
    const command = String(res.data.command || (code ? `!pack ${code}` : "")).trim();
    if (!command) {
      showToast("Server did not return an SMP code. Try again.", "error");
      renderEarnPanel();
      return;
    }
    smpUi.code = code;
    smpUi.command = command;
    smpUi.expiresAt = parseIsoMs(res.data.expiresAt);
    playSfx("copy");
    showToast(`Type "${command}" in chat on ${SMP_IP}, then click Verify in Game!`, "info");
    renderEarnPanel();
  }

  async function verifySmpChallenge() {
    if (!server.online || busy.smpVerify || server.tasks.smp.verified) return;
    playSfx("click");
    busy.smpVerify = true;
    renderEarnPanel();

    const body = smpUi.code ? { code: smpUi.code } : {};
    const res = await apiRequest("/smp/verify", { method: "POST", body, timeoutMs: 10000 });
    busy.smpVerify = false;

    if (res.networkError) {
      markServerOffline();
      showToast("Verification server is offline.", "error");
      return;
    }
    if (!res.ok || res.data.verified === false) {
      showToast(res.error || (res.data && res.data.message) || `Code not seen in ${SMP_IP} chat yet — type ${smpUi.command || "!pack CODE"} in-game and retry!`, "error");
      renderEarnPanel();
      return;
    }

    applyServerPayload(res.data);
    const mcUser = String(res.data.mcUsername || res.data.username || res.data.player || server.tasks.smp.username || "Player");
    server.tasks.smp.verified = true;
    server.tasks.smp.username = mcUser;
    smpUi.code = "";
    smpUi.command = "";
    smpUi.expiresAt = null;

    const awarded = Math.max(0, Math.floor(Number(res.data.awarded ?? res.data.coinsAdded ?? res.data.reward ?? 250) || 0));
    playSfx("coinClink");
    showToast(`Verified MC: ${mcUser}! +${awarded || 250} coins`, "success");
    updateChrome();
    renderEarnPanel();
  }

  async function requestHostingCode() {
    if (!server.online || busy.hostingSend || server.tasks.hosting.activeCustomer) return;
    const email = String(hostingUi.email || "").trim().toLowerCase();
    if (!EMAIL_RE.test(email)) {
      showToast("Enter your bardsen.org account email first.", "error");
      return;
    }

    playSfx("click");
    busy.hostingSend = true;
    renderEarnPanel();

    const res = await apiRequest("/hosting/request-code", {
      method: "POST",
      body: { email },
      timeoutMs: 12000,
    });
    busy.hostingSend = false;

    if (res.networkError) {
      markServerOffline();
      showToast("Verification server is offline.", "error");
      return;
    }
    if (!res.ok) {
      showToast(res.error || "Could not send code — make sure that email is registered on bardsen.org.", "error");
      renderEarnPanel();
      return;
    }

    hostingUi.email = email;
    hostingUi.sentEmail = email;
    hostingUi.code = "";
    hostingUi.codeSent = true;
    playSfx("copy");
    showToast(`6-digit code sent to ${email}! Check your inbox.`, "info");
    renderEarnPanel();
  }

  async function verifyHostingCode() {
    if (!server.online || busy.hostingVerify || server.tasks.hosting.activeCustomer) return;
    const email = String(hostingUi.sentEmail || hostingUi.email || "").trim().toLowerCase();
    const code = String(hostingUi.code || "").replace(/\s+/g, "");

    if (!EMAIL_RE.test(email)) {
      showToast("Enter your bardsen.org email and request a code first.", "error");
      return;
    }
    if (!/^\d{6}$/.test(code)) {
      showToast("Enter the exact 6-digit code from your email.", "error");
      return;
    }

    playSfx("click");
    busy.hostingVerify = true;
    renderEarnPanel();

    const res = await apiRequest("/hosting/verify-code", {
      method: "POST",
      body: { email, code },
      timeoutMs: 10000,
    });
    busy.hostingVerify = false;

    if (res.networkError) {
      markServerOffline();
      showToast("Verification server is offline.", "error");
      return;
    }
    if (!res.ok) {
      showToast(res.error || "Invalid or expired 6-digit code.", "error");
      renderEarnPanel();
      return;
    }

    applyServerPayload(res.data);
    if (typeof res.data.accountVerified === "boolean") server.tasks.hosting.accountVerified = res.data.accountVerified;
    if (typeof res.data.activeCustomer === "boolean") server.tasks.hosting.activeCustomer = res.data.activeCustomer;
    if (res.data.email) server.tasks.hosting.email = String(res.data.email);

    hostingUi.code = "";
    hostingUi.codeSent = false;

    const awarded = Math.max(0, Math.floor(Number(res.data.awarded ?? res.data.coinsAdded ?? res.data.reward ?? 0) || 0));
    if (awarded > 0) playSfx("coinClink");
    else playSfx("copy");

    if (server.tasks.hosting.activeCustomer) {
      showToast(awarded > 0 ? `Active Bardsen Hosting server verified! +${awarded} coins` : "Active Bardsen Hosting customer verified!", "success");
    } else if (server.tasks.hosting.accountVerified) {
      showToast(
        awarded > 0
          ? `Bardsen Hosting account verified! +${awarded} coins (Activate a paid server for +700 coins more!)`
          : (res.data.message || "Free account already verified — activate a paid server to claim the +700 coins bonus!"),
        awarded > 0 ? "success" : "info",
      );
    } else {
      showToast(res.data.message || "Email verified!", "success");
    }

    updateChrome();
    renderEarnPanel();
  }

  function cardPrice(card) {
    if (server.online) return server.salePrices[card.id];
    const value = RARITY_META[card.rarity].dust;
    return state.cards[card.id] > 1 ? value : Math.floor(value / 2);
  }

  function confirmSale(card) {
    const qty = state.cards[card.id];
    const price = cardPrice(card);
    if (!qty || !price || server.status === "connecting") return;
    const dialog = rootEl.querySelector(".pr-sale-dialog");
    dialog.innerHTML = `
      <div class="title-bar"><div class="title-bar-text" id="pr-sale-title">Sell one card?</div></div>
      <div class="pr-sale-body">
        <svg class="px-icon-lg" aria-hidden="true"><use href="#${card.icon}"></use></svg>
        <strong id="pr-sale-card">${esc(card.name)}</strong>
        <p id="pr-sale-note">${qty === 1
          ? "This is your last copy. Selling removes it from your Binder. Last copies pay half the duplicate price, rounded down."
          : `You have ${qty} copies. You’ll keep ${qty - 1}.`}</p>
        <div class="pr-result-actions">
          <button class="pr-action-btn" type="button" autofocus>Cancel</button>
          <button class="pr-action-btn pr-action-btn--primary" type="button">Sell for ${price} coins</button>
        </div>
      </div>`;
    const [cancel, confirm] = dialog.querySelectorAll("button");
    const online = server.online;
    cancel.onclick = () => dialog.close();
    confirm.onclick = () => {
      if (!dialog.open) return;
      dialog.close();
      sellCard(card, qty, price, online);
    };
    dialog.showModal();
  }

  async function sellCard(card, qty, price, online) {
    if (sessionPromise) await sessionPromise;
    if (activeView !== "binder" || busy.sell || busy.reward || busy.open) return;
    if (state.cards[card.id] !== qty || price !== cardPrice(card) || online !== server.online) {
      showToast("Your Binder changed. Check the card again.", "info");
      return;
    }
    if (online) {
      busy.sell = true;
      renderView();
      const res = await apiRequest("/sell-card", {
        body: { cardId: card.id, expectedQty: qty, expectedPrice: price },
      });
      busy.sell = false;
      if (!res.ok || !res.data?.state) {
        await syncSession({ silent: true });
        showToast(res.networkError ? "Connection lost. Check your Binder before trying again." : res.error, "error");
        return;
      }
      applyServerPayload(res.data);
    } else {
      if (qty === 1) delete state.cards[card.id];
      else state.cards[card.id]--;
      state.coins += price;
      saveState();
    }
    playSfx("coinClink");
    showToast(`Sold ${card.name} for ${price} coins.`, "success");
    updateChrome();
    renderView();
  }

  async function claimReward(button) {
    if (sessionPromise) await sessionPromise;
    if (!server.online || !server.rewards || !button.isConnected || busy.reward) return;
    const kind = button.dataset.prReward;
    const { day, binder, quiz } = server.rewards;
    const body = { kind, day };
    if (kind === "binder") body.goal = binder.goal;
    if (kind === "quiz") {
      body.answer = Number(button.dataset.answer);
      // Players who already collected today's reward can still play the personal quiz.
      if (quiz.claimed) {
        if (body.answer === quiz.answer) showQuizFact(quiz, false);
        else retryQuiz(button);
        return;
      }
    }
    busy.reward = true;
    for (const b of rootEl.querySelectorAll("[data-pr-reward]")) b.disabled = true;
    const res = await apiRequest("/reward", { body });
    busy.reward = false;
    if (!res.ok || !res.data?.state) {
      if (res.data?.code === "wrong_answer") {
        for (const b of rootEl.querySelectorAll("[data-pr-reward]")) b.disabled = b.classList.contains("pr-missed");
        retryQuiz(button);
        return;
      }
      await syncSession({ silent: true });
      showToast(res.networkError ? "Connection lost. Check your balance when you reconnect." : res.error, "error");
      return;
    }
    applyServerPayload(res.data);
    updateChrome();
    renderView();
    playSfx("coinClink");
    if (kind === "quiz") showQuizFact(server.rewards.quiz, true);
    else showToast(`You earned ${res.data.earnedBc} coins.`, "success");
  }

  async function sellExtraDupes() {
    if (busy.sell || server.status === "connecting") return;
    const stats = computeCollectionStats();
    if (stats.extraCount <= 0 || stats.extraBc <= 0) return;

    if (server.online) {
      busy.sell = true;
      renderBinderPanel();

      const res = await apiRequest("/sell-dupes", { method: "POST", body: {}, timeoutMs: 10000 });
      busy.sell = false;

      if (res.networkError) {
        markServerOffline();
        showToast("Verification server offline — click again to sell locally.", "info");
        return;
      }
      if (!res.ok) {
        showToast(res.error || "Could not sell extra dupes.", "error");
        renderBinderPanel();
        return;
      }

      const soldCount = Math.max(0, Math.floor(Number(res.data.soldCount ?? res.data.sold ?? res.data.dupesSold ?? stats.extraCount) || 0));
      const earned = Math.max(0, Math.floor(Number(res.data.earnedBc ?? res.data.earned ?? res.data.awarded ?? res.data.coinsAdded ?? stats.extraBc) || 0));
      const hasCardsMap = applyServerPayload(res.data);
      if (!hasCardsMap) {
        CARDS.forEach((c) => { if ((state.cards[c.id] || 0) > 1) state.cards[c.id] = 1; });
        saveState();
      }

      playSfx("coinClink");
      showToast(`Sold ${soldCount} ${soldCount === 1 ? "duplicate" : "duplicates"} for ${earned} coins.`, "success");
      updateChrome();
      renderBinderPanel();
      return;
    }

    // Offline local fallback
    CARDS.forEach((c) => { if ((state.cards[c.id] || 0) > 1) state.cards[c.id] = 1; });
    state.coins += stats.extraBc;
    saveState();
    playSfx("coinClink");
    showToast(`Sold ${stats.extraCount} ${stats.extraCount === 1 ? "duplicate" : "duplicates"} for ${stats.extraBc} coins.`, "success");
    updateChrome();
    renderBinderPanel();
  }

  async function creditDialup(messageLength) {
    const len = Number(messageLength) || 0;
    if (len < DIALUP_MIN_CHARS) {
      if (!isDialupDone()) {
        showToast(`Message sent! Write ${DIALUP_MIN_CHARS}+ characters next time to earn +${DIALUP_REWARD_BC} coins.`, "info");
      }
      return false;
    }

    // Contact can be used before the visitor ever opens Packs.
    if (!server.online) await syncSession({ silent: true });

    if (isDialupDone()) return false;

    if (server.online) {
      const res = await apiRequest("/dialup/claim", {
        method: "POST",
        body: { messageLength: Math.floor(len) },
        timeoutMs: 8000,
      });

      if (!res.networkError) {
        if (!res.ok) {
          if (res.data) applyServerPayload(res.data);
          return false;
        }
        applyServerPayload(res.data);
        const awarded = Math.max(0, Math.floor(Number(res.data.awarded ?? res.data.coinsAdded ?? res.data.reward ?? DIALUP_REWARD_BC) || 0));
        const credited = res.data.credited !== false && (awarded > 0 || res.data.verified === true);
        if (!credited) return false;

        server.tasks.dialup.verified = true;
        state.quests.dialup = Date.now();
        saveState();
        playSfx("coinClink");
        showToast(`Real Dialup message verified! +${awarded || DIALUP_REWARD_BC} coins`, "success");
        updateChrome();
        renderViewSafe();
        return true;
      }

      markServerOffline();
    }

    // Offline local fallback (only after Formspree 200 OK with >= 25 chars)
    if (state.quests.dialup) return false;
    state.quests.dialup = Date.now();
    state.coins += DIALUP_REWARD_BC;
    saveState();
    playSfx("coinClink");
    showToast(`Real Dialup message delivered! +${DIALUP_REWARD_BC} coins`, "success");
    updateChrome();
    renderViewSafe();
    return true;
  }

  // Only accept real verified "dialup"; ignore all old click-only quest IDs!
  function creditAction(actionId) {
    if (actionId !== "dialup") return false;
    if (isDialupDone()) return false;
    if (server.online) {
      creditDialup(DIALUP_MIN_CHARS);
      return true;
    }
    state.quests.dialup = Date.now();
    state.coins += DIALUP_REWARD_BC;
    saveState();
    playSfx("coinClink");
    showToast(`Real Dialup message delivered! +${DIALUP_REWARD_BC} coins`, "success");
    updateChrome();
    renderViewSafe();
    return true;
  }

  // =========================================================================
  // 8. UI Chrome, Tabs, Toast & Visibility-Gated Countdown Timer
  // =========================================================================
  let rootEl = null;
  let activeView = "open";
  let activePull = null;
  let toastState = null;
  let toastTimer = null;
  let countdownTimer = null;
  let nextRewardRefresh = 0;
  let globalListenersBound = false;

  function isWindowVisible() {
    if (document.hidden) return false;
    const win = document.getElementById("packripper-window");
    if (!win) return Boolean(rootEl && rootEl.offsetParent !== null);
    return !win.classList.contains("is-hidden") && !win.classList.contains("is-mobile-inactive");
  }

  function isEditingHostingInput() {
    const el = document.activeElement;
    if (!el || !rootEl || !rootEl.contains(el)) return false;
    return el.hasAttribute("data-pr-hosting-email") || el.hasAttribute("data-pr-hosting-code");
  }

  const stopCountdownTimer = () => {
    if (countdownTimer) {
      clearInterval(countdownTimer);
      countdownTimer = null;
    }
  };

  function syncCountdownTimer() {
    const watchRewards = () => activeView === "earn" && server.online && server.nextDailyMs;
    if (!isWindowVisible() || (isDailyAvailable() && !watchRewards())) {
      stopCountdownTimer();
      return;
    }
    if (countdownTimer) return;
    countdownTimer = setInterval(() => {
      if (!isWindowVisible()) { stopCountdownTimer(); return; }
      if (watchRewards()) {
        if (Date.now() >= Math.max(server.nextDailyMs, nextRewardRefresh) && !busy.reward) {
          stopCountdownTimer();
          // A device clock ahead of UTC must not cause a session request every second.
          nextRewardRefresh = Date.now() + 60000;
          syncSession({ silent: true });
        }
        return;
      }
      if (isDailyAvailable()) {
        stopCountdownTimer();
        updateChrome();
        if (activeView === "open" || activeView === "more") renderView();
        return;
      }
      const next = rootEl.querySelector("[data-pr-daily]");
      if (next) next.textContent = getDailyCountdownText();
    }, 1000);
  }

  function updateFreePip() {
    const pip = document.getElementById("packs-free-pip");
    if (pip) pip.hidden = !isDailyAvailable();
  }

  function updateChrome() {
    updateFreePip();
    if (!rootEl) return;
    const notice = rootEl.querySelector("[data-pr-offline]");
    notice.hidden = server.status !== "offline";
    syncCountdownTimer();
  }

  function showToast(message, tone) {
    toastState = { message, tone: tone || "info" };
    if (toastTimer) clearTimeout(toastTimer);
    renderToast();
    toastTimer = setTimeout(() => {
      toastState = null;
      renderToast();
    }, 4200);
  }

  function renderToast() {
    const el = rootEl && rootEl.querySelector("[data-pr-toast]");
    if (!el) return;
    el.hidden = !toastState;
    el.className = toastState ? `pr-toast pr-toast--${toastState.tone}` : "pr-toast";
    el.textContent = toastState ? toastState.message : "";
  }

  function showView(view) {
    activeView = view;
    clearTimeout(toastTimer);
    toastState = null;
    renderToast();
    updateChrome();
    renderView();
    const panel = rootEl.querySelector("[data-pr-panel]");
    panel.scrollTop = 0;
    const heading = panel.querySelector("h2");
    if (heading) {
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    }
  }

  function renderView() {
    if (!rootEl) return;
    if (activeView === "open") renderOpenPanel();
    else if (activeView === "reveal") renderRevealPanel();
    else if (activeView === "more") renderMorePanel();
    else if (activeView === "earn") renderEarnPanel();
    else renderBinderPanel();

    const current = activeView === "reveal" ? "open" : activeView;
    for (const button of rootEl.querySelectorAll(".pr-nav button")) {
      button.disabled = busy.open || busy.sell || busy.reward;
      if (button.dataset.prView === current) button.setAttribute("aria-current", "page");
      else button.removeAttribute("aria-current");
    }
  }

  function renderViewSafe() {
    if (activeView === "earn" && isEditingHostingInput()) return;
    renderView();
  }

  function buildShell() {
    rootEl.innerHTML = `<div class="pr-app">
      <nav class="pr-nav" aria-label="PackRipper menus">
        <button type="button" data-pr-view="open"><svg class="px-icon" aria-hidden="true"><use href="#px-pack"></use></svg>Open Packs</button>
        <button type="button" data-pr-view="binder"><svg class="px-icon" aria-hidden="true"><use href="#px-folder"></use></svg>Binder</button>
        <button type="button" data-pr-view="more"><svg class="px-icon" aria-hidden="true"><use href="#px-cart"></use></svg>Buy Packs</button>
        <button type="button" data-pr-view="earn"><svg class="px-icon" aria-hidden="true"><use href="#px-coins"></use></svg>Earn Coins</button>
      </nav>
      <div class="pr-toast" data-pr-toast role="status" hidden></div>
      <div class="pr-offline-banner" data-pr-offline hidden>
        <span>Offline play. Cards save on this device.</span>
        <button type="button" class="pr-quest-btn" data-pr-retry-server>Retry</button>
      </div>
      <section class="pr-panel" data-pr-panel tabindex="-1" aria-label="PackRipper"></section>
      <dialog class="pr-sale-dialog" aria-labelledby="pr-sale-title pr-sale-card" aria-describedby="pr-sale-note"></dialog>
    </div>`;

    const app = rootEl.querySelector(".pr-app");
    app.addEventListener("click", handlePanelClick);
    app.addEventListener("input", handlePanelInput);
    app.addEventListener("keydown", handlePanelKeydown);
  }

  // Pack screens and collection
  function cardFaceHtml(card, opts) {
    const meta = RARITY_META[card.rarity];
    const badge = opts.isNew ? `<span class="pr-card-new">NEW</span>`
      : opts.qty > 1 ? `<span class="pr-card-qty">&times;${opts.qty}</span>` : "";
    return `<div class="pr-card-top"><span class="pr-card-num">#${esc(card.num)}</span>${badge}</div>` +
      `<div class="pr-card-art"><svg class="px-icon-lg" aria-hidden="true"><use href="#${esc(card.icon)}"></use></svg></div>` +
      `<div class="pr-card-name">${esc(card.name)}</div>` +
      `<div class="pr-card-meta"><span class="pr-rarity-pill pr-rarity-pill--${esc(card.rarity)}">${esc(meta.label)}</span>` +
      `${opts.qty ? `<span class="pr-card-val">${esc(fmtCardPrice(card.usd))}</span>` : ""}</div>`;
  }

  function playFlipSfx(cards) {
    if (cards.some((c) => c.rarity === "holo" || c.rarity === "secret")) playSfx("holoFanfare");
    else if (cards.some((c) => c.rarity === "rare")) { playSfx("cardFlip"); playSfx("rareChime"); }
    else playSfx("cardFlip");
  }

  function packArt(pack) {
    return `<span class="pr-wrapper ${pack.themeClass}" aria-hidden="true">
      <span class="pr-pack-crimp"></span>
      <span class="pr-pack-body">
        <span class="pr-logo">BARDSEN <em>98</em></span>
        <svg class="pr-foil-art" viewBox="0 0 64 36" shape-rendering="crispEdges">
          <path d="M2 26h60v2H2zm6 5h48v1H8z" fill="#8eeaff" opacity=".55"/>
          <path fill="#ffed79" d="M10 2h2v4h4v2h-4v4h-2V8H6V6h4zm42 13h2v3h3v2h-3v3h-2v-3h-3v-2h3z"/>
          <path fill="white" d="M17 17h1v2h2v1h-2v2h-1v-2h-2v-1h2zM48 4h1v2h2v1h-2v2h-1V7h-2V6h2zM5 15h2v2H5zM57 3h2v2h-2z"/>
          <use href="#${pack.dailyEligible ? "px-computer" : "px-star"}" x="16" y="2" width="32" height="32"></use>
        </svg>
        <span class="pr-edition">${esc(pack.name)}</span>
      </span>
      <span class="pr-pack-crimp"></span>
    </span>`;
  }

  function renderOpenPanel() {
    const panel = rootEl.querySelector("[data-pr-panel]");
    const daily = PACKS[0];
    if (server.status === "connecting") {
      panel.innerHTML = '<div class="pr-stage" role="status">Checking your daily pack…</div>';
      return;
    }
    if (!isDailyAvailable()) {
      panel.innerHTML = `<div class="pr-stage">
        <svg class="pr-done-art" aria-hidden="true"><use href="#px-folder"></use></svg>
        <h2>Today’s pack is open</h2>
        <p>Next free pack in <strong data-pr-daily>${getDailyCountdownText()}</strong>.</p>
        ${activePull ? '<button type="button" class="pr-action-btn" data-pr-view="reveal">See last pack</button>' : ""}
      </div>`;
      return;
    }
    panel.innerHTML = `<div class="pr-stage">
      <h2>Your daily pack</h2>
      <p>Get 5 free cards a day. Collect all ${CARDS.length}.</p>
      <button type="button" class="pr-open" data-pr-open-pack="${daily.id}" data-price="0"${busy.open ? " disabled" : ""}>
        ${packArt(daily)}
        <span class="pr-open-label">${busy.open ? "Opening…" : "Open free pack"}</span>
      </button>
    </div>`;
  }

  function renderRevealPanel() {
    const { slots } = activePull;
    const fresh = slots.filter(slot => slot.isNew).length;
    const summary = fresh === slots.length ? "All five are new!" :
      fresh === 0 ? "All five are duplicates." : `${fresh} new and ${slots.length - fresh} ${fresh === slots.length - 1 ? "duplicate" : "duplicates"}.`;
    const cards = slots.map(({ card, isNew }) =>
      `<div class="pr-card pr-rarity-${card.rarity}">
        ${cardFaceHtml(card, { isNew: isNew && fresh < slots.length })}
      </div>`).join("");
    rootEl.querySelector("[data-pr-panel]").innerHTML = `<div class="pr-stage pr-result">
      <h2>5 cards saved</h2>
      <p>${summary}</p>
      <div class="pr-pull-grid">${cards}</div>
      <div class="pr-result-actions">
        <button type="button" class="pr-action-btn" data-pr-save-png>
          <svg class="px-icon" aria-hidden="true"><use href="#px-floppy"></use></svg>Save image
        </button>
        <button type="button" class="pr-action-btn pr-action-btn--primary" data-pr-view="open">Done</button>
      </div>
    </div>`;
  }

  function walletHeading(title) {
    return `<div class="pr-wallet">
      <h2>${title}</h2>
      <strong><svg class="px-icon" aria-hidden="true"><use href="#px-coins"></use></svg>${state.coins.toLocaleString("en-US")} coins</strong>
    </div>`;
  }

  function renderMorePanel() {
    const choices = PACKS.map(pack => {
      const cost = pack.dailyEligible && isDailyAvailable() ? 0 : pack.cost;
      const disabled = busy.open || cost > state.coins || server.status === "connecting";
      const label = cost ? `Open for ${cost} coins` : "Open free pack";
      return `<div class="pr-option">
        ${packArt(pack)}
        <div><strong>${esc(pack.name)}</strong><p>${esc(pack.odds)}</p>
          <button type="button" class="pr-action-btn pr-action-btn--primary" aria-label="${label} · ${esc(pack.name)}" data-pr-open-pack="${pack.id}" data-price="${cost}"${disabled ? " disabled" : ""}>${label}</button>
        </div>
      </div>`;
    }).join("");
    rootEl.querySelector("[data-pr-panel]").innerHTML = `<div class="pr-more">
      ${walletHeading("Buy Packs")}
      ${choices}
    </div>`;
  }

  function toggleQuiz(open) {
    const button = rootEl.querySelector("[data-pr-quiz]");
    const panel = rootEl.querySelector("#pr-quiz");
    panel.hidden = !open;
    button.setAttribute("aria-expanded", String(open));
    button.textContent = open ? "Close quiz" : button.dataset.prQuiz;
    if (open) panel.scrollIntoView({ block: "nearest" });
  }

  function retryQuiz(button) {
    const panel = button.closest("#pr-quiz");
    button.classList.add("pr-missed");
    button.disabled = true;
    panel.querySelector("[role=status]").textContent = "Not quite. Try another answer.";
    panel.querySelector("button:enabled")?.focus({ preventScroll: true });
    panel.scrollIntoView({ block: "nearest" });
  }

  function showQuizFact(quiz, paid) {
    const panel = rootEl.querySelector("#pr-quiz");
    if (!panel) return;
    const result = panel.querySelector("[role=status]");
    panel.querySelector(".pr-task-controls").hidden = true;
    panel.querySelector(".pr-question span").textContent = "How well do you know me?";
    result.innerHTML = `<strong>Correct!${paid ? ` +${quiz.coins} coins` : ""}</strong>
      <p>${esc(quiz.fact)}</p>`;
    toggleQuiz(true);
    const close = rootEl.querySelector("[data-pr-quiz]");
    close.focus({ preventScroll: true });
    if (panel.offsetHeight + close.parentElement.offsetHeight <= panel.closest(".pr-panel").clientHeight) {
      close.parentElement.scrollIntoView({ block: "nearest" });
    }
  }

  function rewardList({ checkin, quiz, binder }) {
    const claimed = '<span class="pr-quest-done">Claimed &#10003;</span>';
    const claim = (kind, coins) => `<button type="button" class="pr-quest-btn pr-action-btn--primary"
      data-pr-reward="${kind}">Claim ${coins} coins</button>`;
    const row = (icon, title, action) => `<div class="pr-reward-row">
      <svg class="px-icon-md" aria-hidden="true"><use href="#${icon}"></use></svg>
      <strong>${title}</strong>${action}
    </div>`;
    const play = quiz.claimed ? "Play for fun" : `Play for ${quiz.coins} coins`;
    const answers = quiz.choices.map((choice, index) =>
      `<button type="button" class="pr-quest-btn" data-pr-reward="quiz" data-answer="${index}">${esc(choice)}</button>`
    ).join("");
    return `<div class="pr-rewards">
      ${row("px-coins", "Daily check-in", checkin.claimed ? claimed : claim("checkin", checkin.coins))}
      ${row("px-computer", "Daniel’s daily quiz",
        `<button type="button" class="pr-quest-btn" data-pr-quiz="${play}" aria-expanded="false" aria-controls="pr-quiz">${play}</button>`)}
      <div id="pr-quiz" role="group" aria-labelledby="pr-question" hidden>
        <div class="pr-question">
          <img src="pfp/1.webp" width="50" height="50" alt="">
          <div>
            <span>${quiz.claimed ? "You’ve earned today’s quiz coins" : "How well do you know me?"}</span>
            <h3 id="pr-question">${esc(quiz.question)}</h3>
          </div>
        </div>
        <div class="pr-task-controls">${answers}</div>
        <div role="status"></div>
      </div>
      ${row("px-folder", binder ? `Collect ${binder.goal} different cards` : "Binder complete", !binder ? claimed
        : binder.progress >= binder.goal ? claim("binder", binder.coins)
        : `<button type="button" class="pr-quest-btn" data-pr-view="binder" aria-label="View Binder, best ${binder.progress} of ${binder.goal} cards">${binder.progress}/${binder.goal} · +${binder.coins} coins</button>`)}
    </div>`;
  }

  function renderEarnPanel() {
    if (activeView !== "earn") return;
    const panel = rootEl && rootEl.querySelector("[data-pr-panel]");
    if (!panel) return;

    const online = server.online;
    if (server.status === "connecting") {
      panel.innerHTML = '<div class="pr-stage" role="status">Checking rewards…</div>';
      return;
    }

    // Task 1: Discord OAuth (+250 coins)
    const dTask = server.tasks.discord;
    const discordCard = `<div class="pr-task-card${dTask.verified ? " is-done" : ""}">
      <div class="pr-task-head">
        <div class="pr-quest-left">
          <svg class="px-icon-md" aria-hidden="true"><use href="#px-discord"></use></svg>
          <div class="pr-quest-title"><span>Join Bardsen Hosting Discord</span><span class="pr-quest-reward">+250 coins</span></div>
        </div>
        ${dTask.verified ? `<span class="pr-quest-done">Verified${dTask.username ? ` @${esc(dTask.username)}` : ""} &#10003;</span>` : ""}
      </div>
      <div class="pr-task-desc">${dTask.verified
        ? `Verified${dTask.username ? ` @${esc(dTask.username)}` : ""} &mdash; thanks for joining the community!`
        : "Join the server first, then click Verify Discord (real OAuth check &mdash; 0 coins for just clicking the link)."}</div>
      ${dTask.verified ? "" : `<div class="pr-task-controls">
        <a class="pr-quest-btn" href="${DISCORD_INVITE_URL}" target="_blank" rel="noopener noreferrer">Join Discord</a>
        <button type="button" class="pr-quest-btn pr-action-btn--primary" data-pr-discord-verify${busy.discord ? " disabled" : ""}>${busy.discord ? "Waiting for Discord..." : "Verify Discord"}</button>
      </div>`}
    </div>`;

    // Task 2: Play on Bardsen SMP (+250 coins)
    const sTask = server.tasks.smp;
    const smpControls = sTask.verified
      ? `<div class="pr-task-controls">
          <button type="button" class="pr-quest-btn" data-pr-copy-ip>Copy IP (${SMP_IP})</button>
        </div>`
      : smpUi.command
        ? `<div class="pr-code-box">
            <code class="pr-code-text">${esc(smpUi.command)}</code>
            <button type="button" class="pr-quest-btn" data-pr-copy-smp-cmd>Copy Command</button>
            <button type="button" class="pr-quest-btn" data-pr-copy-ip>Copy IP</button>
          </div>
          <div class="pr-task-controls">
            <button type="button" class="pr-quest-btn pr-action-btn--primary" data-pr-smp-verify${busy.smpVerify ? " disabled" : ""}>${busy.smpVerify ? "Checking Chat..." : "Verify in Game"}</button>
            <button type="button" class="pr-quest-btn" data-pr-smp-challenge${busy.smpChallenge ? " disabled" : ""}>${busy.smpChallenge ? "Getting..." : "New Code"}</button>
          </div>`
        : `<div class="pr-task-controls">
            <button type="button" class="pr-quest-btn pr-action-btn--primary" data-pr-smp-challenge${busy.smpChallenge ? " disabled" : ""}>${busy.smpChallenge ? "Getting Code..." : "Get SMP Code"}</button>
            <button type="button" class="pr-quest-btn" data-pr-copy-ip>Copy IP (${SMP_IP})</button>
          </div>`;

    const smpCard = `<div class="pr-task-card${sTask.verified ? " is-done" : ""}">
      <div class="pr-task-head">
        <div class="pr-quest-left">
          <svg class="px-icon-md" aria-hidden="true"><use href="#px-smp"></use></svg>
          <div class="pr-quest-title"><span>Play on Bardsen SMP</span><span class="pr-quest-reward">+250 coins</span></div>
        </div>
        ${sTask.verified ? `<span class="pr-quest-done">Verified MC: ${esc(sTask.username || "Player")} &#10003;</span>` : ""}
      </div>
      <div class="pr-task-desc">${sTask.verified
        ? `Verified MC: ${esc(sTask.username || "Player")} &#10003; &mdash; see you on ${SMP_IP}!`
        : smpUi.command
          ? `Type this exact command in Minecraft chat on ${SMP_IP}, then click Verify in Game:`
          : `Get your personal code, type it in chat on ${SMP_IP}, and click Verify in Game.`}</div>
      ${smpControls}
    </div>`;

    // Task 3: Bardsen Hosting Account (+300 coins / +1,000 coins)
    const hTask = server.tasks.hosting;
    const hostingBadge = hTask.activeCustomer
      ? `<span class="pr-quest-done">Active Server &#10003; (+1,000 coins)</span>`
      : hTask.accountVerified
        ? `<span class="pr-quest-done">Account Verified &#10003;</span>`
        : "";
    const hostingRewardLabel = hTask.activeCustomer
      ? "+1,000 coins"
      : hTask.accountVerified
        ? "+700 coins Upgrade"
        : "+300 coins / +1,000 coins";
    const hostingDesc = hTask.activeCustomer
      ? "Active Bardsen Hosting customer verified &mdash; full +1,000 coins unlocked!"
      : hTask.accountVerified
        ? "Free account verified (+300 coins &#10003;). Activate any paid server on bardsen.org and re-verify below for +700 coins more!"
        : "Verify your bardsen.org account email for +300 coins &mdash; or +1,000 coins with an active paid server!";

    const hostingBody = hTask.activeCustomer
      ? `<div class="pr-task-controls">
          <a class="pr-quest-btn" href="${HOSTING_URL}" target="_blank" rel="noopener noreferrer">Open bardsen.org</a>
        </div>`
      : `<div class="pr-inline-form">
          <input type="email" class="pr-input" data-pr-hosting-email placeholder="your@email.com (bardsen.org)" value="${esc(hostingUi.email)}" autocomplete="email" aria-label="Bardsen Hosting account email" />
          <button type="button" class="pr-quest-btn pr-action-btn--primary" data-pr-hosting-send${busy.hostingSend ? " disabled" : ""}>${busy.hostingSend ? "Sending..." : hostingUi.codeSent ? "Resend Code" : "Send Code"}</button>
          <a class="pr-quest-btn" href="${HOSTING_URL}" target="_blank" rel="noopener noreferrer">Sign up at bardsen.org</a>
        </div>
        ${hostingUi.codeSent ? `<div class="pr-inline-form">
          <input type="text" inputmode="numeric" maxlength="6" class="pr-input pr-input--code" data-pr-hosting-code placeholder="6-digit email code" value="${esc(hostingUi.code)}" autocomplete="one-time-code" aria-label="6-digit email verification code" />
          <button type="button" class="pr-quest-btn pr-action-btn--primary" data-pr-hosting-verify${busy.hostingVerify ? " disabled" : ""}>${busy.hostingVerify ? "Verifying..." : "Verify Code"}</button>
        </div>` : ""}`;

    const hostingCard = `<div class="pr-task-card${hTask.activeCustomer ? " is-done" : ""}">
      <div class="pr-task-head">
        <div class="pr-quest-left">
          <svg class="px-icon-md" aria-hidden="true"><use href="#px-hosting"></use></svg>
          <div class="pr-quest-title"><span>Bardsen Hosting Account</span><span class="pr-quest-reward">${esc(hostingRewardLabel)}</span></div>
        </div>
        ${hostingBadge}
      </div>
      <div class="pr-task-desc">${hostingDesc}</div>
      ${hostingBody}
    </div>`;

    // Task 4: Real Server-Tracked Referrals (+150 coins each, up to 5/day)
    const rTask = server.tasks.referral;
    const hasRef = online && Boolean(server.refCode);
    const refUrl = hasRef ? `${SITE_URL}/?ref=${server.refCode}` : `${SITE_URL}/?ref=...`;
    const referralCard = `<div class="pr-task-card">
      <div class="pr-task-head">
        <div class="pr-quest-left">
          <svg class="px-icon-md" aria-hidden="true"><use href="#px-globe"></use></svg>
          <div class="pr-quest-title"><span>Invite someone to bardsen.gg</span><span class="pr-quest-reward">+150 coins each (up to ${rTask.dailyCap}/day)</span></div>
        </div>
      </div>
      <div class="pr-task-desc">Share your link to earn coins when a new visitor uses it.</div>
      <div class="pr-ref-box">
        <code class="pr-code-text">${esc(refUrl)}</code>
        <button type="button" class="pr-quest-btn${hasRef ? " pr-action-btn--primary" : ""}" data-pr-copy-ref${hasRef ? "" : ' disabled title="Waiting for bardsen.org verification server"'}>Copy My Referral Link</button>
      </div>
      <div class="pr-task-meta">Verified referrals: <strong>${rTask.total}</strong> (${rTask.today}/${rTask.dailyCap} today)</div>
    </div>`;

    // Task 5: Send a Real Message via Dialup Me (+200 coins)
    const dialDone = isDialupDone();
    const dialupCard = `<div class="pr-task-card${dialDone ? " is-done" : ""}">
      <div class="pr-task-head">
        <div class="pr-quest-left">
          <svg class="px-icon-md" aria-hidden="true"><use href="#px-modem"></use></svg>
          <div class="pr-quest-title"><span>Send Daniel a message</span><span class="pr-quest-reward">+200 coins</span></div>
        </div>
        ${dialDone ? `<span class="pr-quest-done">Verified &#10003;</span>` : ""}
      </div>
      <div class="pr-task-desc">${dialDone
        ? "Message delivered. You earned 200 coins."
        : `Send a message of at least ${DIALUP_MIN_CHARS} characters through Contact. You earn coins once, after delivery.`}</div>
      ${dialDone ? "" : `<div class="pr-task-controls">
        <button type="button" class="pr-quest-btn pr-action-btn--primary" data-pr-open-dialup>Open Contact</button>
      </div>`}
    </div>`;

    const available = online ? server.features : {};
    const tasks = [
      available.rewards && server.rewards && rewardList(server.rewards),
      available.discord && discordCard,
      available.smp && smpCard,
      available.hosting && hostingCard,
      available.referrals && hasRef && referralCard,
      (available.dialup || server.status === "offline") && dialupCard,
    ].filter(Boolean);
    panel.innerHTML = walletHeading("Earn Coins") +
      `<div class="pr-quest-list">${tasks.join("")}</div>`;
  }

  function renderBinderPanel() {
    if (activeView !== "binder") return;
    const panel = rootEl.querySelector("[data-pr-panel]");
    const stats = computeCollectionStats();
    if (!stats.owned) {
      panel.innerHTML = `<div class="pr-stage">
        <svg class="pr-done-art" aria-hidden="true"><use href="#px-folder"></use></svg>
        ${walletHeading("Binder")}
        <p>Open your daily pack to start collecting.</p>
        <button type="button" class="pr-action-btn" data-pr-view="open">Go to Open Packs</button>
      </div>`;
      return;
    }
    const cardsHtml = CARDS.filter(c => state.cards[c.id]).map(c => {
      const price = cardPrice(c);
      return `<div class="pr-binder-card pr-rarity-${c.rarity}">
        ${cardFaceHtml(c, { qty: state.cards[c.id] })}
        ${price ? `<button type="button" class="pr-sell-card" data-pr-sell-card="${c.id}"
          aria-label="Sell one ${esc(c.name)} for ${price} coins" aria-haspopup="dialog"${busy.sell ? " disabled" : ""}>
          Sell · ${price} <svg class="px-icon" aria-hidden="true"><use href="#px-coins"></use></svg>
        </button>` : ""}
      </div>`;
    }).join("");
    panel.innerHTML = `${walletHeading("Binder")}
    <div class="pr-binder-bar">
      <span>${stats.owned} of ${stats.total} collected</span>
      ${stats.extraCount ? `<button type="button" class="pr-sell-dupes-btn" data-pr-sell-dupes${busy.sell ? " disabled" : ""}>
        ${busy.sell ? "Selling…" : `Sell ${stats.extraCount} ${stats.extraCount === 1 ? "duplicate" : "duplicates"} for ${stats.extraBc} coins`}
      </button>` : ""}
    </div>
    <details class="pr-binder-value">
      <summary>Card values</summary>
      Last copies sell for half the duplicate price, rounded down.<br>
      Estimated collection value: ${esc(fmtUsdNok(stats.totalUsd))}
    </details>
    <div class="pr-binder-grid">${cardsHtml}</div>`;
  }

  function openDialupWindow() {
    playSfx("open");
    if (window.BardsenUI && typeof window.BardsenUI.openWindow === "function") {
      window.BardsenUI.openWindow("dialup-window");
    } else {
      const win = document.getElementById("dialup-window");
      if (win) win.classList.remove("is-hidden");
    }
  }

  function handlePanelInput(e) {
    const t = e.target;
    if (t.matches("[data-pr-hosting-email]")) {
      hostingUi.email = t.value;
    } else if (t.matches("[data-pr-hosting-code]")) {
      const cleaned = t.value.replace(/\D/g, "").slice(0, 6);
      if (t.value !== cleaned) t.value = cleaned;
      hostingUi.code = cleaned;
    }
  }

  function handlePanelKeydown(e) {
    const t = e.target;
    if (e.key === "Enter" && t.matches("[data-pr-hosting-email]")) {
      e.preventDefault();
      requestHostingCode();
      return;
    }
    if (e.key === "Enter" && t.matches("[data-pr-hosting-code]")) {
      e.preventDefault();
      verifyHostingCode();
      return;
    }
  }

  async function handlePanelClick(e) {
    const t = e.target;

    if (busy.open || busy.sell || busy.reward) return;
    const sale = t.closest("[data-pr-sell-card]");
    if (sale) {
      confirmSale(CARD_BY_ID[sale.dataset.prSellCard]);
      return;
    }
    const reward = t.closest("[data-pr-reward]");
    if (reward) {
      await claimReward(reward);
      return;
    }
    const quiz = t.closest("[data-pr-quiz]");
    if (quiz) {
      const opening = quiz.getAttribute("aria-expanded") === "false";
      if (!opening && server.rewards.quiz.claimed) {
        renderEarnPanel();
        rootEl.querySelector("[data-pr-quiz]").focus({ preventScroll: true });
      } else toggleQuiz(opening);
      return;
    }
    const view = t.closest("[data-pr-view]");
    if (view) {
      playSfx("click");
      showView(view.dataset.prView);
      return;
    }

    const open = t.closest("[data-pr-open-pack]");
    if (open && !open.disabled) {
      await openPack(PACK_BY_ID[open.dataset.prOpenPack], Number(open.dataset.price));
      return;
    }
    if (t.closest("[data-pr-save-png]")) {
      savePullPng();
      return;
    }

    // Reconnect and rewards
    if (t.closest("[data-pr-retry-server]")) {
      if (busy.retry) return;
      playSfx("click");
      busy.retry = true;
      const ok = await syncSession();
      busy.retry = false;
      if (ok) showToast("Back online.", "success");
      else showToast("Still offline. Try again later.", "info");
      return;
    }
    if (t.closest("[data-pr-discord-verify]")) {
      startDiscordOAuth();
      return;
    }
    if (t.closest("[data-pr-smp-challenge]")) {
      await requestSmpChallenge();
      return;
    }
    if (t.closest("[data-pr-smp-verify]")) {
      await verifySmpChallenge();
      return;
    }
    if (t.closest("[data-pr-copy-smp-cmd]") && smpUi.command) {
      await copyTextSafe(smpUi.command);
      playSfx("copy");
      showToast(`Copied "${smpUi.command}" — paste in ${SMP_IP} chat!`, "info");
      return;
    }
    if (t.closest("[data-pr-copy-ip]")) {
      await copyTextSafe(SMP_IP);
      playSfx("copy");
      showToast(`Copied ${SMP_IP}!`, "info");
      return;
    }
    if (t.closest("[data-pr-hosting-send]")) {
      await requestHostingCode();
      return;
    }
    if (t.closest("[data-pr-hosting-verify]")) {
      await verifyHostingCode();
      return;
    }
    if (t.closest("[data-pr-copy-ref]") && server.online && server.refCode) {
      const refUrl = `${SITE_URL}/?ref=${server.refCode}`;
      await copyTextSafe(refUrl);
      playSfx("copy");
      showToast("Referral link copied.", "info");
      return;
    }
    if (t.closest("[data-pr-open-dialup]")) {
      openDialupWindow();
      return;
    }

    // Collection
    if (t.closest("[data-pr-sell-dupes]")) {
      await sellExtraDupes();
    }
  }

  // =========================================================================
  // 10. Lifecycle & Global Public API
  // =========================================================================
  function bindGlobalListeners() {
    if (globalListenersBound) return;
    globalListenersBound = true;
    window.addEventListener("message", handleWindowMessage);
    document.addEventListener("visibilitychange", syncCountdownTimer);
    const win = document.getElementById("packripper-window");
    if (win && typeof MutationObserver === "function") {
      new MutationObserver(syncCountdownTimer).observe(win, { attributes: true, attributeFilter: ["class"] });
    }
  }

  function refresh() {
    if (busy.open || busy.sell || busy.reward) return;
    showView("open");
    syncSession({ silent: true });
  }

  function init() {
    bindGlobalListeners();
    startReferralTracker();
    updateFreePip();

    const mount = document.getElementById("packripper-root");
    if (mount) {
      if (rootEl !== mount || !mount.querySelector(".pr-app")) {
        rootEl = mount;
        buildShell();
      }
      updateChrome();
      renderToast();
      renderView();
    }

    // Don't provision a player for every visitor to the welcome screen.
    if (authToken || isWindowVisible()) syncSession({ silent: true });
    return Boolean(mount);
  }

  window.BardsenPackRipper = {
    init,
    refresh,
    creditAction,
    creditDialup,
    isDailyAvailable,
    getBalance,
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();

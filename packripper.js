/* ==========================================================================
   PackRipper98 v2 — packripper.js
   Zero-dependency vanilla JS booster pack simulator for bardsen.gg
   Support-to-Rip BC economy, daily packs + streaks, 3 booster sets,
   20 verified lore cards, BGS-98 slab grading & 480x640 PNG exporter,
   physical card-by-card stack reveal & Slot 5 slow-peel.
   ========================================================================== */
(function () {
  "use strict";

  const STORAGE_KEY = "bardsen_packripper_v2";
  const LEGACY_KEY = "bardsen_packripper_v1";
  const USD_TO_NOK = 10.9;
  const SHARE_COPY_TEXT =
    "Check out Daniel's Win98 desktop + pack ripper: https://bardsen.gg/";
  const SMP_IP = "connect.bardsen.org";
  const PITY_MAX = 5; // Guarantees Holo EX+ on the 5th pack (when pityCounter === 4)

  const RARITY_ORDER = ["common", "uncommon", "rare", "holo", "secret"];

  const RARITY_META = {
    common: {
      label: "Common",
      dust: 10,
      color: "#808080",
      bg: "#f5f5ef",
      accent: "#606060",
    },
    uncommon: {
      label: "Uncommon",
      dust: 25,
      color: "#008000",
      bg: "#eef7ee",
      accent: "#006600",
    },
    rare: {
      label: "Rare",
      dust: 50,
      color: "#0000cc",
      bg: "#eaf0ff",
      accent: "#1048d0",
    },
    holo: {
      label: "Holo EX",
      dust: 100,
      color: "#800080",
      bg: "#f3e6ff",
      accent: "#a800d6",
    },
    secret: {
      label: "Secret Gold",
      dust: 200,
      color: "#b8860b",
      bg: "#fff5b8",
      accent: "#d49b00",
    },
  };

  const GRADES = {
    8: { score: 8, label: "NM-MT 8", short: "NM-MT", mult: 1.0 },
    9: { score: 9, label: "MINT 9", short: "MINT", mult: 1.6 },
    10: { score: 10, label: "GEM MT 10", short: "GEM MT", mult: 3.5 },
  };

  // 20 verified public Daniel lore & gear cards
  const CARDS = [
    // Common (6)
    {
      id: "floppy",
      num: "01/20",
      name: '3.5" Floppy Disk',
      icon: "px-floppy",
      rarity: "common",
      usd: 2,
      homelab: false,
      desc: "1.44 MB of pure 1998 portable storage.",
    },
    {
      id: "modem",
      num: "02/20",
      name: "56K Dialup Modem",
      icon: "px-modem",
      rarity: "common",
      usd: 3,
      homelab: true,
      desc: "Handshakes at 56,000 bps to send your note.",
    },
    {
      id: "setup-grid",
      num: "03/20",
      name: "98 Setup Grid",
      icon: "px-crt",
      rarity: "common",
      usd: 2,
      homelab: false,
      desc: "Teal Trinitron grid glowing through classic scanlines.",
    },
    {
      id: "bardsen-dos",
      num: "04/20",
      name: "Bardsen-DOS Prompt",
      icon: "px-cmd",
      rarity: "common",
      usd: 3,
      homelab: true,
      desc: "C:\\BARDSEN> ready for retro terminal tricks.",
    },
    {
      id: "fh3-tip",
      num: "05/20",
      name: "FiiO FH3 Silicone Tip",
      icon: "px-speaker-on",
      rarity: "common",
      usd: 4,
      homelab: false,
      desc: "Balanced acoustic seal for locked-in detail.",
    },
    {
      id: "onn-180",
      num: "06/20",
      name: '24" onn. 180 Hz',
      icon: "px-computer",
      rarity: "common",
      usd: 5,
      homelab: false,
      desc: "Smooth 180 Hz side screen for Discord and chat.",
    },

    // Uncommon (5)
    {
      id: "unraid-parity",
      num: "07/20",
      name: "Unraid 32 TB Parity",
      icon: "px-hosting",
      rarity: "uncommon",
      usd: 9,
      homelab: true,
      desc: "32 TB array verified with zero parity errors.",
    },
    {
      id: "keychron-k2",
      num: "08/20",
      name: "Keychron K2 HE",
      icon: "px-cmd",
      rarity: "uncommon",
      usd: 12,
      homelab: false,
      desc: "Hall-effect magnetic switches with rapid trigger.",
    },
    {
      id: "viper-v3",
      num: "09/20",
      name: "Viper V3 Pro",
      icon: "px-steam",
      rarity: "uncommon",
      usd: 14,
      homelab: false,
      desc: "Featherweight tracking dialed to 38.51 cm/360°.",
    },
    {
      id: "smp-pickaxe",
      num: "10/20",
      name: "Bardsen SMP Pickaxe",
      icon: "px-smp",
      rarity: "uncommon",
      usd: 13,
      homelab: true,
      desc: "100% no pay-to-win survival grind on Bardsen SMP.",
    },
    {
      id: "danyul-tank",
      num: "11/20",
      name: "Danyul#11965 Tank",
      icon: "px-overwatch",
      rarity: "uncommon",
      usd: 15,
      homelab: false,
      desc: "Holding frontline space on Overwatch 2 tank queue.",
    },

    // Rare (4)
    {
      id: "motu-m2",
      num: "12/20",
      name: "MOTU M2 Studio DAC",
      icon: "px-speaker-on",
      rarity: "rare",
      usd: 26,
      homelab: false,
      desc: "Clean 24-bit studio signal with live OLED meters.",
    },
    {
      id: "fh3-iem",
      num: "13/20",
      name: "FiiO FH3 Studio IEM",
      icon: "px-speaker-on",
      rarity: "rare",
      usd: 32,
      homelab: false,
      desc: "Triple-driver beryllium hybrid in-ear monitors.",
    },
    {
      id: "zero-build",
      num: "14/20",
      name: "Zero Build Crown",
      icon: "px-fortnite",
      rarity: "rare",
      usd: 30,
      homelab: false,
      desc: "No builds, pure aim tracking Victory Royale.",
    },
    {
      id: "rx-9070-xt",
      num: "15/20",
      name: "RX 9070 XT + OLED G6",
      icon: "px-computer",
      rarity: "rare",
      usd: 45,
      homelab: true,
      desc: "Radeon RX 9070 XT pushing 1440p at 360 Hz OLED.",
    },

    // Holo EX (3)
    {
      id: "sm7b-holo",
      num: "16/20",
      name: "Shure SM7B Holo EX",
      icon: "px-discord",
      rarity: "holo",
      usd: 90,
      homelab: false,
      desc: "Warm broadcast dynamic presence straight from the desk.",
    },
    {
      id: "r730-ex",
      num: "17/20",
      name: "PowerEdge R730 EX",
      icon: "px-hosting",
      rarity: "holo",
      usd: 120,
      homelab: true,
      desc: "Dual-Xeon enterprise rack roaring inside Hyperion.",
    },
    {
      id: "tesla-p40",
      num: "18/20",
      name: "Tesla P40 48GB Full Art",
      icon: "px-pack",
      rarity: "holo",
      usd: 160,
      homelab: true,
      desc: "48 GB VRAM local inference powerhouse.",
    },

    // Secret Gold (2)
    {
      id: "smp-vault",
      num: "19/20",
      name: "SMP Amethyst Vault Gold",
      icon: "px-smp",
      rarity: "secret",
      usd: 280,
      homelab: true,
      desc: "Mythic crystalline hoard buried deep beneath Bardsen SMP.",
    },
    {
      id: "gold-rayquaza",
      num: "20/20",
      name: "Gold Mega Rayquaza '98",
      icon: "px-star",
      rarity: "secret",
      usd: 420,
      homelab: false,
      desc: "Ultra-rare golden chase grail of PackRipper98.",
    },
  ];

  const CARD_BY_ID = Object.create(null);
  CARDS.forEach((c) => {
    CARD_BY_ID[c.id] = c;
  });

  // Safe numeric mapping from legacy bardsen_packripper_v1 card IDs
  const V1_ID_MAP = {
    1: "floppy",
    2: "modem",
    3: "setup-grid",
    5: "fh3-tip",
    6: "unraid-parity",
    7: "keychron-k2",
    8: "viper-v3",
    9: "smp-pickaxe",
    10: "motu-m2",
    11: "zero-build",
    12: "rx-9070-xt",
    13: "sm7b-holo",
    14: "r730-ex",
    15: "tesla-p40",
    16: "gold-rayquaza",
  };

  const PACK_SETS = [
    {
      id: "base98",
      name: "Base Set '98",
      stamp: "BARDSEN '98",
      subStamp: "ORIGINAL TEAL FOIL",
      cost: 100,
      dailyEligible: true,
      themeClass: "pr-pack--base",
      icon: "px-pack",
      godPackChance: 1 / 40,
      homelabBoost: false,
      guaranteeHolo: false,
      oddsText: "5 Cards · 1 Guaranteed Rare+",
      blurb: "Classic teal & navy foil. Eligible for your Free Daily Pack!",
    },
    {
      id: "hyperion",
      name: "Hyperion R730 EX",
      stamp: "HYPERION EX",
      subStamp: "SERVER RACK EDITION",
      cost: 150,
      dailyEligible: false,
      themeClass: "pr-pack--hyperion",
      icon: "px-hosting",
      godPackChance: 1 / 40,
      homelabBoost: true,
      guaranteeHolo: false,
      oddsText: "5 Cards · Homelab/SMP Boost · 1.5× Holo",
      blurb: "Dark chassis emerald foil with boosted Homelab, Hosting & SMP pulls.",
    },
    {
      id: "tokyo",
      name: "Tokyo Import JP",
      stamp: "バーセン 98",
      subStamp: "TOKYO IMPORT JP",
      cost: 200,
      dailyEligible: false,
      themeClass: "pr-pack--tokyo",
      icon: "px-star",
      godPackChance: 1 / 20,
      homelabBoost: false,
      guaranteeHolo: true,
      oddsText: "5 Cards · Guaranteed Holo EX+ · 2× Gold & God Pack",
      blurb: "Silver & gold Japanese import booster. Slot 5 is always Holo EX or Secret Gold!",
    },
  ];

  const PACK_BY_ID = Object.create(null);
  PACK_SETS.forEach((p) => {
    PACK_BY_ID[p.id] = p;
  });

  const QUESTS = [
    {
      id: "hosting",
      title: "Visit Bardsen Hosting",
      desc: "Check out Daniel's hosting & infrastructure hub at bardsen.org.",
      reward: 150,
      type: "external",
      url: "https://bardsen.org",
      icon: "px-hosting",
      cta: "Visit bardsen.org",
    },
    {
      id: "discord",
      title: "Join Community Discord",
      desc: "Hop into the BARDTINI Discord server and say hi.",
      reward: 150,
      type: "external",
      url: "https://discord.gg/d3qaDWXzMu",
      icon: "px-discord",
      cta: "Open Discord Invite",
    },
    {
      id: "smp",
      title: "Copy Bardsen SMP IP",
      desc: "Copy connect.bardsen.org to join the no-P2W Minecraft SMP.",
      reward: 100,
      type: "copy-smp",
      icon: "px-smp",
      cta: "Copy connect.bardsen.org",
    },
    {
      id: "dialup",
      title: "Send a Dialup Me Message",
      desc: "Send Daniel a real note via Dialup Me (auto-credits on send!).",
      reward: 250,
      type: "dialup",
      icon: "px-modem",
      cta: "Open Dialup Me",
    },
    {
      id: "share",
      title: "Share bardsen.gg",
      desc: "Share bardsen.gg or Flex a Pull PNG (+100 BC first time, +50 BC/day!).",
      reward: 100,
      repeatReward: 50,
      type: "share",
      icon: "px-globe",
      cta: "Share bardsen.gg",
    },
    {
      id: "twitch",
      title: "Visit Twitch",
      desc: "Check out twitch.tv/BARDTINI (+100 BC bonus when LIVE!).",
      reward: 60,
      liveReward: 100,
      type: "external",
      url: "https://twitch.tv/BARDTINI",
      icon: "px-twitch",
      cta: "Open Twitch",
    },
    {
      id: "youtube",
      title: "Visit YouTube",
      desc: "Explore Daniel's videos at youtube.com/@dunl.",
      reward: 60,
      type: "external",
      url: "https://youtube.com/@dunl",
      icon: "px-youtube",
      cta: "Open YouTube",
    },
    {
      id: "tiktok",
      title: "Visit TikTok",
      desc: "Watch pack openings and clips at tiktok.com/@BARDTINI.",
      reward: 60,
      type: "external",
      url: "https://www.tiktok.com/@BARDTINI",
      icon: "px-tiktok",
      cta: "Open TikTok",
    },
    {
      id: "instagram",
      title: "Visit Instagram",
      desc: "Check out instagram.com/ivarsoey.",
      reward: 60,
      type: "external",
      url: "https://www.instagram.com/ivarsoey",
      icon: "px-instagram",
      cta: "Open Instagram",
    },
    {
      id: "github",
      title: "Visit GitHub",
      desc: "Browse projects and code at github.com/BARDTINI.",
      reward: 60,
      type: "external",
      url: "https://github.com/BARDTINI",
      icon: "px-github",
      cta: "Open GitHub",
    },
  ];

  const QUEST_BY_ID = Object.create(null);
  QUESTS.forEach((q) => {
    QUEST_BY_ID[q.id] = q;
  });

  /* ========================================================================
     1. Utilities — Storage, Dates, Formatting, SFX, Clipboard, Motion
     ======================================================================== */
  const memStore = Object.create(null);

  function storageGet(key) {
    try {
      const val = window.localStorage.getItem(key);
      if (val !== null) return val;
    } catch (_) {}
    return key in memStore ? memStore[key] : null;
  }

  function storageSet(key, val) {
    memStore[key] = val;
    try {
      window.localStorage.setItem(key, val);
    } catch (_) {}
  }

  function getLocalDateKey(date) {
    const d = date || new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function getYesterdayDateKey() {
    const now = new Date();
    const prev = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() - 1,
    );
    return getLocalDateKey(prev);
  }

  function getCountdownToMidnight() {
    const now = new Date();
    const next = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + 1,
      0,
      0,
      0,
      0,
    );
    const totalSec = Math.max(0, Math.floor((next.getTime() - now.getTime()) / 1000));
    const hh = String(Math.floor(totalSec / 3600)).padStart(2, "0");
    const mm = String(Math.floor((totalSec % 3600) / 60)).padStart(2, "0");
    const ss = String(totalSec % 60).padStart(2, "0");
    return `${hh}:${mm}:${ss}`;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatUsdToNok(usd) {
    return Math.round(usd * USD_TO_NOK);
  }

  function formatMoney(usd) {
    const cleanUsd = Math.round(usd);
    const nok = formatUsdToNok(cleanUsd);
    return `${nok.toLocaleString("en-US")} kr ($${cleanUsd.toLocaleString("en-US")})`;
  }

  function isTwitchLive() {
    return Boolean(window.BardsenLive && window.BardsenLive.twitchLive);
  }

  function getQuestReward(quest, isRepeat) {
    if (quest.id === "twitch" && isTwitchLive()) {
      return quest.liveReward || quest.reward;
    }
    if (quest.id === "share" && isRepeat) {
      return quest.repeatReward || 50;
    }
    return quest.reward;
  }

  const reducedMotionMq =
    typeof window.matchMedia === "function"
      ? window.matchMedia("(prefers-reduced-motion: reduce)")
      : { matches: false };

  function prefersReducedMotion() {
    return Boolean(reducedMotionMq && reducedMotionMq.matches);
  }

  let lastScratchAt = 0;
  function playSfx(method, arg) {
    try {
      const sfx = window.BardsenSFX;
      if (!sfx) return;
      if (method === "foilScratch") {
        const now = performance.now();
        if (now - lastScratchAt < 75) return;
        lastScratchAt = now;
        if (typeof sfx.foilScratch === "function") {
          sfx.foilScratch(arg);
        }
        return;
      }
      if (typeof sfx[method] === "function") {
        sfx[method](arg);
      }
    } catch (_) {}
  }

  async function copyTextSafe(text) {
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (_) {}
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      ta.style.pointerEvents = "none";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return Boolean(ok);
    } catch (_) {
      return false;
    }
  }

  /* ========================================================================
     2. Persistent State + Legacy v1 Migration
     ======================================================================== */
  function createDefaultState() {
    return {
      v: 2,
      coins: 0,
      packsRipped: 0,
      pityCounter: 0,
      lastDailyDate: null,
      dailyStreak: 0,
      streakBonusDate: null,
      quests: {},
      shareLastDate: null,
      milestones: { m5: false, m10: false },
      binder: {},
      migratedV1: false,
    };
  }

  function sanitizeState(raw) {
    const base = createDefaultState();
    if (!raw || typeof raw !== "object") return base;

    base.coins = Math.max(0, Math.floor(Number(raw.coins) || 0));
    base.packsRipped = Math.max(0, Math.floor(Number(raw.packsRipped) || 0));
    base.pityCounter = Math.min(
      PITY_MAX - 1,
      Math.max(0, Math.floor(Number(raw.pityCounter) || 0)),
    );
    base.lastDailyDate =
      typeof raw.lastDailyDate === "string" ? raw.lastDailyDate : null;
    base.dailyStreak = Math.max(0, Math.floor(Number(raw.dailyStreak) || 0));
    base.streakBonusDate =
      typeof raw.streakBonusDate === "string" ? raw.streakBonusDate : null;
    base.shareLastDate =
      typeof raw.shareLastDate === "string" ? raw.shareLastDate : null;
    base.migratedV1 = Boolean(raw.migratedV1);

    if (raw.quests && typeof raw.quests === "object") {
      QUESTS.forEach((q) => {
        if (raw.quests[q.id]) {
          base.quests[q.id] = Number(raw.quests[q.id]) || Date.now();
        }
      });
    }

    if (raw.milestones && typeof raw.milestones === "object") {
      base.milestones.m5 = Boolean(raw.milestones.m5);
      base.milestones.m10 = Boolean(raw.milestones.m10);
    }

    if (raw.binder && typeof raw.binder === "object") {
      Object.keys(raw.binder).forEach((cardId) => {
        const card = CARD_BY_ID[cardId];
        const entry = raw.binder[cardId];
        if (!card || !entry || typeof entry !== "object") return;
        const qty = Math.max(0, Math.floor(Number(entry.qty) || 0));
        if (qty <= 0) return;
        const isGradable =
          card.rarity === "rare" ||
          card.rarity === "holo" ||
          card.rarity === "secret";
        let bestGrade = null;
        if (isGradable) {
          const g = Number(entry.bestGrade);
          bestGrade = g === 10 || g === 9 || g === 8 ? g : 8;
        }
        base.binder[cardId] = {
          qty,
          bestGrade,
          bestPack: Math.max(1, Math.floor(Number(entry.bestPack) || 1)),
          firstPulledAt: Number(entry.firstPulledAt) || Date.now(),
        };
      });
    }

    return base;
  }

  function loadState() {
    try {
      const saved = storageGet(STORAGE_KEY);
      if (saved) {
        return sanitizeState(JSON.parse(saved));
      }
    } catch (_) {}

    const fresh = createDefaultState();

    // Auto-migrate legacy v1 owned counts & pack count if present
    try {
      const legacyRaw = storageGet(LEGACY_KEY);
      if (legacyRaw) {
        const legacy = JSON.parse(legacyRaw);
        if (legacy && typeof legacy === "object") {
          const legacyPacks = Math.max(0, Math.floor(Number(legacy.packs) || 0));
          fresh.packsRipped = legacyPacks;
          if (legacy.counts && typeof legacy.counts === "object") {
            Object.keys(legacy.counts).forEach((k) => {
              const targetId = V1_ID_MAP[Number(k)];
              const qty = Math.max(0, Math.floor(Number(legacy.counts[k]) || 0));
              if (!targetId || qty <= 0) return;
              const card = CARD_BY_ID[targetId];
              if (!card) return;
              const isGradable =
                card.rarity === "rare" ||
                card.rarity === "holo" ||
                card.rarity === "secret";
              fresh.binder[targetId] = {
                qty,
                bestGrade: isGradable ? 8 : null,
                bestPack: Math.max(1, legacyPacks || 1),
                firstPulledAt: Date.now(),
              };
            });
          }
          fresh.migratedV1 = true;
          storageSet(STORAGE_KEY, JSON.stringify(fresh));
        }
      }
    } catch (_) {}

    return fresh;
  }

  let state = loadState();

  function saveState() {
    storageSet(STORAGE_KEY, JSON.stringify(state));
  }

  function hasFreeDaily() {
    return state.lastDailyDate !== getLocalDateKey();
  }

  function getCoins() {
    return state.coins;
  }

  function getCompletedQuestCount() {
    let count = 0;
    QUESTS.forEach((q) => {
      if (state.quests[q.id]) count += 1;
    });
    return count;
  }

  function computeBinderMetrics() {
    let unique = 0;
    let totalCards = 0;
    let totalUsd = 0;
    let spareCount = 0;
    let spareDustBc = 0;

    CARDS.forEach((card) => {
      const entry = state.binder[card.id];
      if (!entry || entry.qty <= 0) return;
      unique += 1;
      totalCards += entry.qty;
      const gradeMult =
        entry.bestGrade && GRADES[entry.bestGrade]
          ? GRADES[entry.bestGrade].mult
          : 1.0;
      // Best copy uses its BGS-98 grade multiplier; spare duplicates count at raw 1.0x
      totalUsd += Math.round(card.usd * gradeMult);
      if (entry.qty > 1) {
        const spares = entry.qty - 1;
        totalUsd += spares * card.usd;
        spareCount += spares;
        spareDustBc += spares * RARITY_META[card.rarity].dust;
      }
    });

    return {
      unique,
      total: CARDS.length,
      totalCards,
      totalUsd,
      totalNok: formatUsdToNok(totalUsd),
      spareCount,
      spareDustBc,
    };
  }

  /* ========================================================================
     3. Pack Odds, Pity, God Pack & BGS-98 Grading Engine
     ======================================================================== */
  // Per-session lock so users cannot back out of sealed view to cheese God Packs
  const nextPackGodRoll = Object.create(null);

  function isNextPackGod(packId) {
    if (typeof nextPackGodRoll[packId] !== "boolean") {
      const pack = PACK_BY_ID[packId] || PACK_SETS[0];
      nextPackGodRoll[packId] = Math.random() < pack.godPackChance;
    }
    return nextPackGodRoll[packId];
  }

  function consumeGodRoll(packId) {
    const val = isNextPackGod(packId);
    delete nextPackGodRoll[packId];
    return val;
  }

  function pickCard(rarities, homelabBoost, avoidIds) {
    let pool = CARDS.filter((c) => rarities.includes(c.rarity));
    if (avoidIds && avoidIds.size > 0) {
      const filtered = pool.filter((c) => !avoidIds.has(c.id));
      if (filtered.length > 0) pool = filtered;
    }
    if (!homelabBoost) {
      return pool[Math.floor(Math.random() * pool.length)];
    }
    let totalWeight = 0;
    const weights = pool.map((c) => {
      const w = c.homelab ? 2.5 : 1.0;
      totalWeight += w;
      return w;
    });
    let r = Math.random() * totalWeight;
    for (let i = 0; i < pool.length; i++) {
      r -= weights[i];
      if (r <= 0) return pool[i];
    }
    return pool[pool.length - 1];
  }

  function rollBgsGrade(rarity) {
    if (rarity !== "rare" && rarity !== "holo" && rarity !== "secret") {
      return null;
    }
    const r = Math.random();
    if (r < 0.4) return GRADES[8]; // 40% NM-MT 8 (1.0x)
    if (r < 0.85) return GRADES[9]; // 45% MINT 9 (1.6x)
    return GRADES[10]; // 15% GEM MT 10 (3.5x)
  }

  function generatePackPulls(packId) {
    const pack = PACK_BY_ID[packId] || PACK_SETS[0];
    const godPack = consumeGodRoll(pack.id);
    const pityActive = state.pityCounter >= PITY_MAX - 1;
    const picked = [];
    const seen = new Set();

    if (godPack) {
      for (let i = 0; i < 4; i++) {
        const secChance = i === 3 ? 0.35 : 0.2;
        const rarity = Math.random() < secChance ? "secret" : "holo";
        const card = pickCard([rarity], pack.homelabBoost, seen);
        seen.add(card.id);
        picked.push(card);
      }
      // Slot 5 in God Pack: guaranteed Secret Gold!
      const grail = pickCard(["secret"], pack.homelabBoost, seen);
      picked.push(grail);
    } else if (pack.id === "tokyo") {
      // Tokyo Import JP: Guaranteed Holo EX+ in Slot 5 + 2x Secret Gold odds
      const c1 = pickCard(
        [Math.random() < 0.4 ? "common" : "uncommon"],
        false,
        seen,
      );
      seen.add(c1.id);
      const c2 = pickCard(["uncommon"], false, seen);
      seen.add(c2.id);
      const c3 = pickCard(
        [Math.random() < 0.6 ? "uncommon" : "rare"],
        false,
        seen,
      );
      seen.add(c3.id);
      const c4 = pickCard(
        [Math.random() < 0.75 ? "rare" : "holo"],
        false,
        seen,
      );
      seen.add(c4.id);
      const hitRarity = Math.random() < 0.16 ? "secret" : "holo";
      const c5 = pickCard([hitRarity], false, seen);
      picked.push(c1, c2, c3, c4, c5);
    } else if (pack.id === "hyperion") {
      // Hyperion R730 EX: Homelab/SMP boost + 1.5x Holo odds
      const c1 = pickCard(["common"], true, seen);
      seen.add(c1.id);
      const c2 = pickCard(
        [Math.random() < 0.65 ? "common" : "uncommon"],
        true,
        seen,
      );
      seen.add(c2.id);
      const c3 = pickCard(["uncommon"], true, seen);
      seen.add(c3.id);
      const c4 = pickCard(
        [Math.random() < 0.6 ? "uncommon" : "rare"],
        true,
        seen,
      );
      seen.add(c4.id);

      let hitRarity = "rare";
      const r = Math.random();
      if (pityActive) {
        hitRarity = r < 0.22 ? "secret" : "holo";
      } else if (r < 0.08) {
        hitRarity = "secret";
      } else if (r < 0.44) {
        hitRarity = "holo";
      }
      const c5 = pickCard([hitRarity], true, seen);
      picked.push(c1, c2, c3, c4, c5);
    } else {
      // Base Set '98: 5 cards, 1 guaranteed Rare+
      const c1 = pickCard(["common"], false, seen);
      seen.add(c1.id);
      const c2 = pickCard(["common"], false, seen);
      seen.add(c2.id);
      const c3 = pickCard(
        [Math.random() < 0.6 ? "common" : "uncommon"],
        false,
        seen,
      );
      seen.add(c3.id);
      const c4 = pickCard(
        [Math.random() < 0.75 ? "uncommon" : "rare"],
        false,
        seen,
      );
      seen.add(c4.id);

      let hitRarity = "rare";
      const r = Math.random();
      if (pityActive) {
        hitRarity = r < 0.18 ? "secret" : "holo";
      } else if (r < 0.06) {
        hitRarity = "secret";
      } else if (r < 0.3) {
        hitRarity = "holo";
      }
      const c5 = pickCard([hitRarity], false, seen);
      picked.push(c1, c2, c3, c4, c5);
    }

    const packNumber = state.packsRipped + 1;
    let hitHoloOrSecret = false;

    const pulls = picked.map((card, slotIdx) => {
      if (card.rarity === "holo" || card.rarity === "secret") {
        hitHoloOrSecret = true;
      }
      const grade = rollBgsGrade(card.rarity);
      const existing = state.binder[card.id];
      const isNew = !existing || existing.qty <= 0;
      const upgradedGrade = Boolean(
        !isNew &&
          grade &&
          existing &&
          (!existing.bestGrade || grade.score > existing.bestGrade),
      );
      const pullUsd = Math.round(card.usd * (grade ? grade.mult : 1.0));

      return {
        slot: slotIdx + 1,
        card,
        grade,
        isNew,
        upgradedGrade,
        pullUsd,
        packNumber,
      };
    });

    // Commit pulls into state right on pack rip so refreshing never loses cards
    state.packsRipped = packNumber;
    if (hitHoloOrSecret) {
      state.pityCounter = 0;
    } else {
      state.pityCounter = Math.min(PITY_MAX - 1, state.pityCounter + 1);
    }

    pulls.forEach((p) => {
      const prev = state.binder[p.card.id];
      if (!prev) {
        state.binder[p.card.id] = {
          qty: 1,
          bestGrade: p.grade ? p.grade.score : null,
          bestPack: packNumber,
          firstPulledAt: Date.now(),
        };
      } else {
        prev.qty += 1;
        if (p.grade && (!prev.bestGrade || p.grade.score > prev.bestGrade)) {
          prev.bestGrade = p.grade.score;
          prev.bestPack = packNumber;
        }
      }
    });

    return {
      pack,
      packNumber,
      godPack,
      pityTriggered: pityActive && !godPack && !pack.guaranteeHolo,
      pulls,
    };
  }

  /* ========================================================================
     4. Economy Actions — Daily Claim, Quests, Milestones, Dusting
     ======================================================================== */
  let rootEl = null;
  let activeTab = "rip"; // "rip" | "earn" | "binder"
  let ripView = "shelf"; // "shelf" | "sealed" | "reveal"
  let selectedPackId = "base98";
  let currentRipSession = null; // { pack, packNumber, godPack, pityTriggered, pulls, stackIndex, hitPeeled, done }
  let binderFilter = "all";
  let resetConfirmArmed = false;
  let resetConfirmTimer = null;
  let toastState = { text: "", tone: "info", timer: null };
  let lastKnownDateKey = getLocalDateKey();
  let countdownInterval = null;
  let globalListenersBound = false;
  let packBusy = false;

  // External link dwell tracker: questId -> { startedAt, awayMs, leftAt, ready, tickId }
  const pendingVisits = Object.create(null);

  function showToast(text, tone) {
    toastState.text = text;
    toastState.tone = tone || "info";
    if (toastState.timer) clearTimeout(toastState.timer);
    toastState.timer = setTimeout(() => {
      toastState.text = "";
      renderToast();
    }, 5200);
    renderToast();
  }

  function renderToast() {
    if (!rootEl) return;
    const slot = rootEl.querySelector("[data-pr-toast]");
    if (!slot) return;
    if (!toastState.text) {
      slot.hidden = true;
      slot.textContent = "";
      return;
    }
    slot.hidden = false;
    slot.className = `pr-toast pr-toast--${toastState.tone}`;
    slot.innerHTML =
      `<span class="pr-toast-msg">${escapeHtml(toastState.text)}</span>` +
      `<button type="button" class="pr-toast-close" aria-label="Dismiss notice">×</button>`;
    const btn = slot.querySelector(".pr-toast-close");
    if (btn) {
      btn.addEventListener("click", () => {
        toastState.text = "";
        if (toastState.timer) clearTimeout(toastState.timer);
        renderToast();
      });
    }
  }

  function updateFreePip() {
    const unclaimed = hasFreeDaily();
    const pip = document.getElementById("packs-free-pip");
    if (pip) pip.hidden = !unclaimed;
    document.querySelectorAll("[data-packs-free-pip]").forEach((el) => {
      el.hidden = !unclaimed;
    });
  }

  function checkAndAwardMilestones() {
    const done = getCompletedQuestCount();
    let bonus = 0;
    const msgs = [];
    if (done >= 5 && !state.milestones.m5) {
      state.milestones.m5 = true;
      state.coins += 150;
      bonus += 150;
      msgs.push("5/10 Quest Milestone! +150 BC");
    }
    if (done >= 10 && !state.milestones.m10) {
      state.milestones.m10 = true;
      state.coins += 200;
      bonus += 200;
      msgs.push("10/10 ALL Quests Complete! +200 BC");
    }
    return { bonus, msgs };
  }

  function creditAction(questId, opts) {
    const quest = QUEST_BY_ID[questId];
    if (!quest) {
      return {
        credited: false,
        coinsAwarded: 0,
        totalCoins: state.coins,
        reason: "unknown_quest",
      };
    }

    const today = getLocalDateKey();
    const silent = Boolean(opts && opts.silent);
    let coinsAwarded = 0;
    let isRepeatShare = false;

    if (quest.id === "share") {
      if (!state.quests.share) {
        state.quests.share = Date.now();
        state.shareLastDate = today;
        coinsAwarded = quest.reward;
      } else if (state.shareLastDate !== today) {
        state.shareLastDate = today;
        coinsAwarded = quest.repeatReward || 50;
        isRepeatShare = true;
      } else {
        return {
          credited: false,
          coinsAwarded: 0,
          totalCoins: state.coins,
          reason: "already_claimed_today",
        };
      }
    } else {
      if (state.quests[quest.id]) {
        return {
          credited: false,
          coinsAwarded: 0,
          totalCoins: state.coins,
          reason: "already_claimed",
        };
      }
      state.quests[quest.id] = Date.now();
      coinsAwarded = getQuestReward(quest, false);
    }

    // Clear any in-flight dwell check for this quest
    clearPendingVisit(quest.id);

    state.coins += coinsAwarded;
    const ms = checkAndAwardMilestones();
    const totalAwarded = coinsAwarded + ms.bonus;
    saveState();

    if (!silent) {
      const headline = isRepeatShare
        ? `Daily Share Bonus! +${coinsAwarded} BC`
        : `${quest.title} complete! +${coinsAwarded} BC`;
      const extra = ms.msgs.length ? ` · ${ms.msgs.join(" · ")}` : "";
      showToast(headline + extra, ms.bonus > 0 ? "gold" : "success");
      playSfx(ms.bonus > 0 ? "holo" : "copy");
    }

    updateStatsUI();
    if (activeTab === "earn") renderEarnPanel();
    if (activeTab === "rip" && ripView === "shelf") renderRipPanel();

    return {
      credited: true,
      coinsAwarded: totalAwarded,
      totalCoins: state.coins,
      milestoneText: ms.msgs.join(" · "),
    };
  }

  function clearPendingVisit(questId) {
    const pv = pendingVisits[questId];
    if (!pv) return;
    if (pv.tickId) clearInterval(pv.tickId);
    delete pendingVisits[questId];
  }

  function evaluateVisitDwell(questId) {
    const pv = pendingVisits[questId];
    if (!pv || pv.ready) return;
    const now = Date.now();
    const activeAway = pv.leftAt ? now - pv.leftAt : 0;
    const totalAway = pv.awayMs + activeAway;
    const totalElapsed = now - pv.startedAt;

    // 4.0s away dwell OR 6.0s fallback for dual-monitor setups
    if (totalAway >= 4000 || totalElapsed >= 6000) {
      pv.ready = true;
      if (pv.tickId) {
        clearInterval(pv.tickId);
        pv.tickId = null;
      }
      playSfx("click");
      if (activeTab === "earn") renderEarnPanel();
    } else if (activeTab === "earn") {
      // Lightweight text update without full re-render
      const btn = rootEl && rootEl.querySelector(`[data-quest-btn="${questId}"]`);
      if (btn) {
        const remAway = Math.max(0, Math.ceil((4000 - totalAway) / 1000));
        const remFallback = Math.max(0, Math.ceil((6000 - totalElapsed) / 1000));
        const secs = Math.min(remAway, remFallback);
        btn.textContent = `Checking visit... (${secs}s)`;
      }
    }
  }

  function startExternalQuestVisit(quest) {
    if (state.quests[quest.id]) return;
    window.open(quest.url, "_blank", "noopener,noreferrer");

    if (pendingVisits[quest.id]) {
      evaluateVisitDwell(quest.id);
      return;
    }

    const now = Date.now();
    pendingVisits[quest.id] = {
      startedAt: now,
      awayMs: 0,
      leftAt: document.hidden ? now : null,
      ready: false,
      tickId: null,
    };

    pendingVisits[quest.id].tickId = setInterval(() => {
      evaluateVisitDwell(quest.id);
    }, 250);

    playSfx("click");
    if (activeTab === "earn") renderEarnPanel();
  }

  function onDocumentLeave() {
    const now = Date.now();
    Object.keys(pendingVisits).forEach((qid) => {
      const pv = pendingVisits[qid];
      if (pv && !pv.ready && pv.leftAt === null) {
        pv.leftAt = now;
      }
    });
  }

  function onDocumentReturn() {
    const now = Date.now();
    Object.keys(pendingVisits).forEach((qid) => {
      const pv = pendingVisits[qid];
      if (pv && !pv.ready) {
        if (pv.leftAt !== null) {
          pv.awayMs += Math.max(0, now - pv.leftAt);
          pv.leftAt = null;
        }
        evaluateVisitDwell(qid);
      }
    });
  }

  function dustSpareCard(cardId) {
    const card = CARD_BY_ID[cardId];
    const entry = state.binder[cardId];
    if (!card || !entry || entry.qty <= 1) return;
    const payout = RARITY_META[card.rarity].dust;
    entry.qty -= 1;
    state.coins += payout;
    saveState();
    playSfx("click");
    showToast(`Dusted 1 spare ${card.name} for +${payout} BC!`, "success");
    updateStatsUI();
    renderBinderPanel();
  }

  function dustAllSpares() {
    let dustedCount = 0;
    let totalBc = 0;
    CARDS.forEach((card) => {
      const entry = state.binder[card.id];
      if (!entry || entry.qty <= 1) return;
      const spares = entry.qty - 1;
      entry.qty = 1;
      dustedCount += spares;
      totalBc += spares * RARITY_META[card.rarity].dust;
    });
    if (dustedCount <= 0) return;
    state.coins += totalBc;
    saveState();
    playSfx("holo");
    showToast(
      `Dusted ${dustedCount} spare card${dustedCount === 1 ? "" : "s"} for +${totalBc} BC!`,
      "gold",
    );
    updateStatsUI();
    renderBinderPanel();
  }

  function canAffordPack(packId) {
    const pack = PACK_BY_ID[packId] || PACK_SETS[0];
    if (pack.dailyEligible && hasFreeDaily()) return true;
    return state.coins >= pack.cost;
  }

  function spendForPack(packId) {
    const pack = PACK_BY_ID[packId] || PACK_SETS[0];
    if (pack.dailyEligible && hasFreeDaily()) {
      const today = getLocalDateKey();
      const yesterday = getYesterdayDateKey();
      if (state.lastDailyDate === yesterday) {
        state.dailyStreak += 1;
      } else {
        state.dailyStreak = 1;
      }
      state.lastDailyDate = today;

      let streakBonus = 0;
      if (
        state.dailyStreak > 0 &&
        state.dailyStreak % 3 === 0 &&
        state.streakBonusDate !== today
      ) {
        state.coins += 100;
        state.streakBonusDate = today;
        streakBonus = 100;
      }
      updateFreePip();
      return { ok: true, usedDaily: true, streakBonus };
    }

    if (state.coins < pack.cost) {
      return { ok: false, usedDaily: false, streakBonus: 0 };
    }
    state.coins -= pack.cost;
    return { ok: true, usedDaily: false, streakBonus: 0 };
  }

  /* ========================================================================
     5. Offscreen <canvas> BGS-98 Graded Slab Exporter (480x640 PNG)
     ======================================================================== */
  function drawPixelSymbolOnCanvas(ctx, symbolId, dx, dy, size) {
    const sym = document.getElementById(symbolId);
    ctx.save();
    ctx.imageSmoothingEnabled = false;

    if (sym) {
      const rects = sym.querySelectorAll("rect");
      if (rects.length > 0) {
        const scale = size / 16;
        rects.forEach((r) => {
          const x = parseFloat(r.getAttribute("x") || "0");
          const y = parseFloat(r.getAttribute("y") || "0");
          const w = parseFloat(r.getAttribute("width") || "0");
          const h = parseFloat(r.getAttribute("height") || "0");
          let fill = r.getAttribute("fill") || "#000000";
          if (fill.indexOf("var(") === 0) fill = "#008080";
          ctx.fillStyle = fill;
          ctx.fillRect(
            Math.round(dx + x * scale),
            Math.round(dy + y * scale),
            Math.max(1, Math.round(w * scale)),
            Math.max(1, Math.round(h * scale)),
          );
        });
        ctx.restore();
        return;
      }
    }

    // Crisp retro pixel star fallback if symbol is absent
    const step = Math.floor(size / 8);
    const pattern = [
      "00011000",
      "00111100",
      "11111111",
      "01111110",
      "00111100",
      "01100110",
      "11000011",
      "00000000",
    ];
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        if (pattern[row][col] === "1") {
          ctx.fillStyle = "#ffff00";
          ctx.fillRect(dx + col * step, dy + row * step, step, step);
        }
      }
    }
    ctx.restore();
  }

  function wrapCanvasText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
    const words = String(text).split(/\s+/);
    let line = "";
    let lineCount = 0;
    for (let i = 0; i < words.length; i++) {
      const test = line ? `${line} ${words[i]}` : words[i];
      if (ctx.measureText(test).width > maxWidth && line) {
        ctx.fillText(line, x, y + lineCount * lineHeight);
        line = words[i];
        lineCount += 1;
        if (lineCount >= maxLines - 1) {
          const rest = [line].concat(words.slice(i + 1)).join(" ");
          ctx.fillText(rest, x, y + lineCount * lineHeight, maxWidth);
          return;
        }
      } else {
        line = test;
      }
    }
    if (line) {
      ctx.fillText(line, x, y + lineCount * lineHeight, maxWidth);
    }
  }

  function renderSlabCanvas(card, gradeObj, packNumber) {
    const W = 480;
    const H = 640;
    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");

    const metrics = computeBinderMetrics();
    const rarity = RARITY_META[card.rarity] || RARITY_META.common;
    const gradeScore = gradeObj ? gradeObj.score : null;
    const mult = gradeObj ? gradeObj.mult : 1.0;
    const valUsd = Math.round(card.usd * mult);
    const valNok = formatUsdToNok(valUsd);

    // 1. Acrylic Outer Slab Shell
    const outerGrad = ctx.createLinearGradient(0, 0, W, H);
    outerGrad.addColorStop(0, "#243447");
    outerGrad.addColorStop(0.5, "#15202b");
    outerGrad.addColorStop(1, "#0b1118");
    ctx.fillStyle = outerGrad;
    ctx.fillRect(0, 0, W, H);

    // Clear Acrylic Rim Bevel (Win98 crisp frame)
    ctx.strokeStyle = "#8fa8c2";
    ctx.lineWidth = 4;
    ctx.strokeRect(8, 8, W - 16, H - 16);
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.strokeRect(14, 14, W - 28, H - 28);
    ctx.strokeStyle = "#0a0f14";
    ctx.lineWidth = 2;
    ctx.strokeRect(18, 18, W - 36, H - 36);

    // Corner acrylic rivets
    const rivets = [
      [26, 26],
      [W - 26, 26],
      [26, H - 26],
      [W - 26, H - 26],
    ];
    rivets.forEach(([rx, ry]) => {
      ctx.fillStyle = "#a8bed4";
      ctx.beginPath();
      ctx.arc(rx, ry, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#1b2838";
      ctx.beginPath();
      ctx.arc(rx, ry, 1.5, 0, Math.PI * 2);
      ctx.fill();
    });

    // 2. BGS-98 Metallic Grade Header Plaque (y: 28..112)
    const lx = 30;
    const ly = 28;
    const lw = W - 60;
    const lh = 86;

    const plaqueGrad = ctx.createLinearGradient(lx, ly, lx + lw, ly + lh);
    if (gradeScore === 10) {
      plaqueGrad.addColorStop(0, "#ffe47a");
      plaqueGrad.addColorStop(0.48, "#ffd026");
      plaqueGrad.addColorStop(0.62, "#fff5b8");
      plaqueGrad.addColorStop(1, "#c89200");
    } else if (gradeScore === 9) {
      plaqueGrad.addColorStop(0, "#eef3f8");
      plaqueGrad.addColorStop(0.5, "#cfd9e5");
      plaqueGrad.addColorStop(1, "#9aa9ba");
    } else {
      plaqueGrad.addColorStop(0, "#dfdfdf");
      plaqueGrad.addColorStop(0.5, "#c0c0c0");
      plaqueGrad.addColorStop(1, "#909090");
    }
    ctx.fillStyle = plaqueGrad;
    ctx.fillRect(lx, ly, lw, lh);

    // Beveled plaque borders
    ctx.strokeStyle = "#000000";
    ctx.lineWidth = 2;
    ctx.strokeRect(lx, ly, lw, lh);
    ctx.fillStyle = "rgba(255,255,255,0.65)";
    ctx.fillRect(lx + 2, ly + 2, lw - 4, 2);

    // Plaque left text
    ctx.fillStyle = "#000000";
    ctx.font = 'bold 13px Tahoma, Verdana, sans-serif';
    ctx.fillText("BGS-98 AUTHENTIC GRADING", lx + 14, ly + 24);
    ctx.font = 'bold 18px Tahoma, Verdana, sans-serif';
    ctx.fillText(card.name, lx + 14, ly + 49, lw - 122);
    ctx.font = '12px Consolas, "Courier New", monospace';
    ctx.fillStyle = "#222222";
    ctx.fillText(
      `BARDSEN '98 · #${card.num} · ${rarity.label.toUpperCase()}`,
      lx + 14,
      ly + 71,
    );

    // Plaque right Grade Box
    const gx = lx + lw - 96;
    const gy = ly + 8;
    const gw = 86;
    const gh = 70;
    ctx.fillStyle = gradeScore === 10 ? "#111111" : "#000080";
    ctx.fillRect(gx, gy, gw, gh);
    ctx.strokeStyle = gradeScore === 10 ? "#ffe066" : "#ffffff";
    ctx.lineWidth = 2;
    ctx.strokeRect(gx, gy, gw, gh);

    ctx.textAlign = "center";
    if (gradeObj) {
      ctx.fillStyle = gradeScore === 10 ? "#ffd84d" : "#a8d8ff";
      ctx.font = 'bold 11px Tahoma, Verdana, sans-serif';
      ctx.fillText(gradeObj.short, gx + gw / 2, gy + 21);
      ctx.fillStyle = gradeScore === 10 ? "#fff5b8" : "#ffffff";
      ctx.font = 'bold 34px Tahoma, Verdana, sans-serif';
      ctx.fillText(String(gradeObj.score), gx + gw / 2, gy + 56);
    } else {
      ctx.fillStyle = "#c0c0c0";
      ctx.font = 'bold 11px Tahoma, Verdana, sans-serif';
      ctx.fillText("RAW '98", gx + gw / 2, gy + 26);
      ctx.fillStyle = "#ffffff";
      ctx.font = 'bold 20px Tahoma, Verdana, sans-serif';
      ctx.fillText("MINT", gx + gw / 2, gy + 52);
    }
    ctx.textAlign = "left";

    // 3. Inner Recessed Card Well & Card Body (y: 128..532)
    const cx = 42;
    const cy = 128;
    const cw = W - 84;
    const ch = 404;

    // Dark recessed shadow
    ctx.fillStyle = "#080d12";
    ctx.fillRect(cx - 5, cy - 5, cw + 10, ch + 10);

    // Card surface gradient by rarity
    const cardGrad = ctx.createLinearGradient(cx, cy, cx + cw, cy + ch);
    if (card.rarity === "secret") {
      cardGrad.addColorStop(0, "#fff5b8");
      cardGrad.addColorStop(0.4, "#ffd84d");
      cardGrad.addColorStop(0.75, "#fff8d6");
      cardGrad.addColorStop(1, "#e5b018");
    } else if (card.rarity === "holo") {
      cardGrad.addColorStop(0, "#f2ddff");
      cardGrad.addColorStop(0.5, "#d8ffff");
      cardGrad.addColorStop(1, "#ffe0f7");
    } else if (card.rarity === "rare") {
      cardGrad.addColorStop(0, "#eef3ff");
      cardGrad.addColorStop(1, "#cfdfff");
    } else if (card.rarity === "uncommon") {
      cardGrad.addColorStop(0, "#eef8ee");
      cardGrad.addColorStop(1, "#d5eed5");
    } else {
      cardGrad.addColorStop(0, "#f8f8f2");
      cardGrad.addColorStop(1, "#e2e2da");
    }
    ctx.fillStyle = cardGrad;
    ctx.fillRect(cx, cy, cw, ch);

    // Foil diagonal shimmer bands for Rare+
    if (card.rarity === "holo" || card.rarity === "secret" || card.rarity === "rare") {
      ctx.save();
      ctx.beginPath();
      ctx.rect(cx, cy, cw, ch);
      ctx.clip();
      const foil = ctx.createLinearGradient(cx, cy, cx + cw, cy + ch);
      foil.addColorStop(0.15, "rgba(255,255,255,0)");
      foil.addColorStop(0.35, "rgba(255,0,255,0.18)");
      foil.addColorStop(0.5, "rgba(255,255,255,0.38)");
      foil.addColorStop(0.65, "rgba(0,255,255,0.2)");
      foil.addColorStop(0.85, "rgba(255,255,255,0)");
      ctx.fillStyle = foil;
      ctx.fillRect(cx, cy, cw, ch);
      ctx.restore();
    }

    // Card border
    ctx.strokeStyle = rarity.color;
    ctx.lineWidth = 4;
    ctx.strokeRect(cx + 2, cy + 2, cw - 4, ch - 4);
    ctx.strokeStyle = "#000000";
    ctx.lineWidth = 2;
    ctx.strokeRect(cx, cy, cw, ch);

    // Card title row
    ctx.fillStyle = "#000000";
    ctx.font = 'bold 19px Tahoma, Verdana, sans-serif';
    ctx.fillText(card.name, cx + 16, cy + 32, cw - 86);
    ctx.textAlign = "right";
    ctx.fillStyle = "#444444";
    ctx.font = 'bold 13px Consolas, monospace';
    ctx.fillText(`#${card.num}`, cx + cw - 16, cy + 30);
    ctx.textAlign = "left";

    // Card Art Window
    const ax = cx + 16;
    const ay = cy + 44;
    const aw = cw - 32;
    const ah = 216;
    const artGrad = ctx.createLinearGradient(ax, ay, ax, ay + ah);
    if (card.rarity === "secret") {
      artGrad.addColorStop(0, "#4a3200");
      artGrad.addColorStop(0.5, "#8a6200");
      artGrad.addColorStop(1, "#2a1b00");
    } else if (card.rarity === "holo") {
      artGrad.addColorStop(0, "#1d0044");
      artGrad.addColorStop(0.5, "#005c7a");
      artGrad.addColorStop(1, "#3d005e");
    } else if (card.rarity === "rare") {
      artGrad.addColorStop(0, "#001b66");
      artGrad.addColorStop(1, "#005a8d");
    } else {
      artGrad.addColorStop(0, "#008080");
      artGrad.addColorStop(1, "#000080");
    }
    ctx.fillStyle = artGrad;
    ctx.fillRect(ax, ay, aw, ah);

    // Subtle pixel scanlines inside art box
    ctx.fillStyle = "rgba(0,0,0,0.14)";
    for (let sy = ay; sy < ay + ah; sy += 4) {
      ctx.fillRect(ax, sy, aw, 1);
    }

    // Sparkle pixels for Holo & Secret
    if (card.rarity === "holo" || card.rarity === "secret") {
      const stars = [
        [ax + 34, ay + 34, 6],
        [ax + aw - 44, ay + 42, 8],
        [ax + 54, ay + ah - 40, 5],
        [ax + aw - 56, ay + ah - 48, 7],
        [ax + aw / 2 - 90, ay + 94, 4],
        [ax + aw / 2 + 94, ay + 122, 6],
      ];
      stars.forEach(([sx, sy, sz]) => {
        ctx.fillStyle = card.rarity === "secret" ? "#fff6b0" : "#80ffff";
        ctx.fillRect(sx - sz, sy - 1, sz * 2, 2);
        ctx.fillRect(sx - 1, sy - sz, 2, sz * 2);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(sx - 1, sy - 1, 2, 2);
      });
    }

    // Pixel art icon centered inside art box
    const iconSize = 144;
    drawPixelSymbolOnCanvas(
      ctx,
      card.icon,
      Math.round(ax + (aw - iconSize) / 2),
      Math.round(ay + (ah - iconSize) / 2),
      iconSize,
    );

    // Sunken Win98 frame around art box
    ctx.strokeStyle = "#000000";
    ctx.lineWidth = 2;
    ctx.strokeRect(ax, ay, aw, ah);
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(ax, ay + ah + 1);
    ctx.lineTo(ax + aw + 1, ay + ah + 1);
    ctx.lineTo(ax + aw + 1, ay);
    ctx.stroke();

    // Rarity Badge Pill inside card
    const bx = cx + 16;
    const by = ay + ah + 14;
    const badgeLabel = rarity.label.toUpperCase();
    ctx.font = 'bold 12px Tahoma, Verdana, sans-serif';
    const bw = Math.max(84, ctx.measureText(badgeLabel).width + 20);
    ctx.fillStyle = card.rarity === "secret" ? "#ffff00" : rarity.color;
    ctx.fillRect(bx, by, bw, 22);
    ctx.strokeStyle = "#000000";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(bx, by, bw, 22);
    ctx.fillStyle =
      card.rarity === "secret" || card.rarity === "common"
        ? "#000000"
        : card.rarity === "holo"
          ? "#ffff00"
          : "#ffffff";
    ctx.fillText(badgeLabel, bx + 10, by + 15);

    // Multiplier chip on right if graded 9 or 10
    if (gradeObj && gradeObj.mult > 1) {
      const mText = `${gradeObj.label} (${gradeObj.mult}×)`;
      ctx.font = 'bold 12px Tahoma, Verdana, sans-serif';
      const mw = ctx.measureText(mText).width + 16;
      const mx = cx + cw - 16 - mw;
      ctx.fillStyle = gradeObj.score === 10 ? "#111111" : "#000080";
      ctx.fillRect(mx, by, mw, 22);
      ctx.fillStyle = gradeObj.score === 10 ? "#ffd84d" : "#ffffff";
      ctx.fillText(mText, mx + 8, by + 15);
    }

    // Flavor description
    ctx.fillStyle = "#1c1c1c";
    ctx.font = '13px Tahoma, Verdana, sans-serif';
    wrapCanvasText(ctx, card.desc, cx + 16, by + 44, cw - 32, 18, 2);

    // Dual-Currency Valuation Bar (NOK + USD)
    const vx = cx + 16;
    const vy = cy + ch - 44;
    const vw = cw - 32;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(vx, vy, vw, 30);
    ctx.strokeStyle = "#808080";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(vx, vy, vw, 30);

    ctx.fillStyle = "#444444";
    ctx.font = 'bold 11px Tahoma, Verdana, sans-serif';
    ctx.fillText("EST. SLAB VALUE", vx + 10, vy + 19);

    ctx.textAlign = "right";
    ctx.fillStyle = "#006600";
    ctx.font = 'bold 14px Tahoma, Verdana, sans-serif';
    ctx.fillText(
      `${valNok.toLocaleString("en-US")} kr  /  $${valUsd.toLocaleString("en-US")}`,
      vx + vw - 10,
      vy + 20,
    );
    ctx.textAlign = "left";

    // Subtle acrylic diagonal highlight across the whole slab
    ctx.save();
    ctx.fillStyle = "rgba(255,255,255,0.06)";
    ctx.beginPath();
    ctx.moveTo(20, 20);
    ctx.lineTo(240, 20);
    ctx.lineTo(70, H - 20);
    ctx.lineTo(20, H - 20);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 4. Provenance Line (y: 558)
    ctx.textAlign = "center";
    ctx.fillStyle = "#cfd9e5";
    ctx.font = '13px Consolas, "Courier New", monospace';
    const pNum = Math.max(1, Number(packNumber) || state.packsRipped || 1);
    ctx.fillText(
      `Pulled on Pack #${pNum} · Binder ${metrics.unique}/${metrics.total}`,
      W / 2,
      562,
    );

    // 5. Footer CTA Banner (y: 580..618)
    const fx = 30;
    const fy = 578;
    const fw = W - 60;
    const fh = 38;
    const footGrad = ctx.createLinearGradient(fx, fy, fx + fw, fy);
    footGrad.addColorStop(0, "#000080");
    footGrad.addColorStop(0.5, "#1084d0");
    footGrad.addColorStop(1, "#000080");
    ctx.fillStyle = footGrad;
    ctx.fillRect(fx, fy, fw, fh);
    ctx.strokeStyle = "#ffd84d";
    ctx.lineWidth = 2;
    ctx.strokeRect(fx, fy, fw, fh);

    ctx.fillStyle = "#ffff00";
    ctx.font = 'bold 14px Tahoma, Verdana, sans-serif';
    ctx.fillText("RIP FREE DAILY PACKS AT BARDSEN.GG", W / 2, fy + 24);
    ctx.textAlign = "left";

    return canvas;
  }

  function downloadBlobFallback(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  function exportPullPng(card, gradeObj, packNumber) {
    try {
      const canvas = renderSlabCanvas(card, gradeObj, packNumber);
      canvas.toBlob(async (blob) => {
        if (!blob) {
          showToast("Could not generate slab image.", "warn");
          return;
        }
        const filename = `bardsen98-${card.id}-slab.png`;
        let copied = false;
        try {
          if (
            navigator.clipboard &&
            typeof navigator.clipboard.write === "function" &&
            typeof window.ClipboardItem === "function"
          ) {
            await navigator.clipboard.write([
              new window.ClipboardItem({ "image/png": blob }),
            ]);
            copied = true;
          }
        } catch (_) {
          copied = false;
        }

        if (!copied) {
          downloadBlobFallback(blob, filename);
        }

        playSfx("copy");
        const shareRes = creditAction("share", { silent: true });
        const bonusNote = shareRes.credited
          ? ` (+${shareRes.coinsAwarded} BC${
              shareRes.milestoneText ? ` · ${shareRes.milestoneText}` : " Share Bonus"
            }!)`
          : "";
        showToast(
          (copied
            ? `Copied ${card.name} BGS-98 Slab PNG to clipboard!`
            : `Saved ${filename} BGS-98 Slab PNG!`) + bonusNote,
          shareRes.credited ? "gold" : "success",
        );
      }, "image/png");
    } catch (_) {
      showToast("Slab PNG export failed in this browser.", "warn");
    }
  }

  /* ========================================================================
     6. rAF-Throttled 3D Holographic Foil Tilt
     ======================================================================== */
  function attachHoloTilt(cardEl) {
    let rect = null;
    let rafId = null;
    let lastX = 0;
    let lastY = 0;

    cardEl.addEventListener("pointerenter", () => {
      if (prefersReducedMotion()) return;
      rect = cardEl.getBoundingClientRect();
    });

    cardEl.addEventListener("pointermove", (e) => {
      if (prefersReducedMotion()) return;
      if (!rect || rect.width === 0) rect = cardEl.getBoundingClientRect();
      lastX = e.clientX;
      lastY = e.clientY;
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        if (!rect || rect.width === 0 || rect.height === 0) return;
        const x = Math.min(1, Math.max(0, (lastX - rect.left) / rect.width));
        const y = Math.min(1, Math.max(0, (lastY - rect.top) / rect.height));
        const rx = ((0.5 - y) * 18).toFixed(1);
        const ry = ((x - 0.5) * 20).toFixed(1);
        cardEl.style.setProperty("--rx", `${rx}deg`);
        cardEl.style.setProperty("--ry", `${ry}deg`);
        cardEl.style.setProperty("--mx", `${Math.round(x * 100)}%`);
        cardEl.style.setProperty("--my", `${Math.round(y * 100)}%`);
      });
    });

    const resetTilt = () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      rect = null;
      cardEl.style.setProperty("--rx", "0deg");
      cardEl.style.setProperty("--ry", "0deg");
    };

    cardEl.addEventListener("pointerleave", resetTilt);
    cardEl.addEventListener("pointercancel", resetTilt);
  }

  /* ========================================================================
     7. Shared Card Element Builder
     ======================================================================== */
  function buildCardElement(card, opts) {
    const o = opts || {};
    const grade = o.grade || null;
    const qty = o.qty || 0;
    const isNew = Boolean(o.isNew);
    const compact = Boolean(o.compact);
    const valUsd = Math.round(card.usd * (grade ? grade.mult : 1.0));
    const valNok = formatUsdToNok(valUsd);
    const rarity = RARITY_META[card.rarity] || RARITY_META.common;

    const el = document.createElement("div");
    el.className = `holo-card rarity-${card.rarity}${compact ? " pr-card--compact" : ""}${
      grade && grade.score === 10 ? " pr-card--gem10" : ""
    }${qty > 1 ? " has-qty" : ""}`;
    el.title = card.desc;

    let gradeBadgeHtml = "";
    if (grade) {
      gradeBadgeHtml = `<span class="pr-grade-badge pr-grade--${grade.score}">${escapeHtml(
        grade.label,
      )}</span>`;
    }

    el.innerHTML =
      (isNew ? '<span class="card-new-badge">NEW!</span>' : "") +
      `<div class="holo-card-header"><span class="holo-card-name"></span><span class="holo-card-num">${escapeHtml(
        card.num,
      )}</span></div>` +
      `<div class="holo-card-art"><svg class="${
        compact ? "px-icon-lg" : "px-icon-xl"
      }" aria-hidden="true"><use href="#${escapeHtml(card.icon)}"></use></svg></div>` +
      `<div class="holo-card-meta">` +
      `<div class="pr-card-badges">` +
      `<span class="rarity-badge rarity-badge--${escapeHtml(card.rarity)}">${escapeHtml(
        rarity.label,
      )}</span>` +
      gradeBadgeHtml +
      `</div>` +
      `<div class="holo-card-footer"><span class="holo-card-value">${valNok.toLocaleString(
        "en-US",
      )} kr / $${valUsd.toLocaleString("en-US")}</span></div>` +
      `</div>` +
      (qty > 1 ? `<span class="binder-count-badge">x${qty}</span>` : "");

    const nameNode = el.querySelector(".holo-card-name");
    if (nameNode) nameNode.textContent = card.name;

    attachHoloTilt(el);
    return el;
  }

  /* ========================================================================
     8. Zero-Specificity Resilient Layout Fallback Styles
     ======================================================================== */
  function injectResilientFallbackStyles() {
    if (document.getElementById("pr-v2-base-styles")) return;
    const style = document.createElement("style");
    style.id = "pr-v2-base-styles";
    style.textContent = `
:where(.packripper-root) { display: flex; flex-direction: column; flex: 1; min-height: 0; gap: 6px; }
:where(.pr-toast) { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 5px 8px; font-size: 11px; font-weight: bold; background: #ffffe1; color: #000; border: 1px solid #808000; flex-shrink: 0; }
:where(.pr-toast--success) { background: #e8ffe8; border-color: #008000; color: #004400; }
:where(.pr-toast--gold) { background: linear-gradient(90deg, #fff5b8, #ffe066, #fff5b8); border-color: #806000; color: #3a2600; }
:where(.pr-toast--warn) { background: #fff0e6; border-color: #cc4400; color: #661800; }
:where(.pr-toast-close) { min-width: 20px; min-height: 20px; padding: 0 5px; line-height: 1; cursor: pointer; }
:where(.pr-daily-banner) { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; padding: 8px 10px; margin-bottom: 10px; background: linear-gradient(90deg, #000080, #1084d0); color: #fff; box-shadow: inset 1px 1px #dfdfdf, inset -1px -1px #0a0a0a; font-size: 12px; }
:where(.pr-daily-banner.is-claimed) { background: #ecece6; color: #000; box-shadow: inset -1px -1px #fff, inset 1px 1px #808080; }
:where(.pr-daily-meta) { display: flex; flex-direction: column; gap: 2px; }
:where(.pr-daily-title) { font-weight: bold; }
:where(.pr-daily-sub) { font-size: 11px; opacity: 0.92; }
:where(.pr-shelf) { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 10px; }
:where(.pr-shelf-pack) { display: flex; flex-direction: column; gap: 8px; padding: 10px; background: #f4f4ee; box-shadow: inset -1px -1px #0a0a0a, inset 1px 1px #fff, inset -2px -2px #808080, inset 2px 2px #dfdfdf; }
:where(.pr-shelf-foil) { position: relative; height: 112px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 5px; border: 2px solid #000; color: #fff; text-align: center; padding: 6px; }
:where(.pr-pack--base .pr-shelf-foil), :where(.pack-sealed.pr-pack--base) { background: linear-gradient(135deg, #000080 0%, #006680 48%, #008080 100%); }
:where(.pr-pack--hyperion .pr-shelf-foil), :where(.pack-sealed.pr-pack--hyperion) { background: linear-gradient(135deg, #0c1414 0%, #103b28 45%, #00a859 85%, #0a1410 100%); }
:where(.pr-pack--tokyo .pr-shelf-foil), :where(.pack-sealed.pr-pack--tokyo) { background: linear-gradient(135deg, #9aa6b8 0%, #f5f7fa 32%, #ffd84d 62%, #b8860b 100%); color: #111; }
:where(.pr-pack--tokyo .pack-art-sub) { color: #111; text-shadow: 0 1px 0 rgba(255,255,255,0.7); }
:where(.pr-shelf-name) { font-weight: bold; font-size: 12px; color: #000080; }
:where(.pr-shelf-odds) { font-size: 11px; font-weight: bold; color: #005a00; }
:where(.pr-shelf-blurb) { font-size: 11px; color: #333; flex: 1; line-height: 1.35; }
:where(.pr-shelf-btn) { width: 100%; font-weight: bold; }
:where(.pr-sealed-stage) { display: flex; flex-direction: column; align-items: center; gap: 12px; padding: 6px; }
:where(.pr-stage-topbar) { width: 100%; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; }
:where(.pack-rip-strip) { touch-action: none; transform: translateX(calc(var(--rip-progress, 0) * var(--rip-dir, 1) * 65%)) rotate(calc(var(--rip-progress, 0) * var(--rip-dir, 1) * -10deg)); }
:where(.pack-sealed.is-godpack) { box-shadow: 0 0 18px rgba(255, 215, 0, 0.9), 0 0 30px rgba(255, 0, 255, 0.55); animation: pr-god-pulse 1.2s linear infinite; }
@keyframes pr-god-pulse { 0% { filter: hue-rotate(0deg) brightness(1.05); } 100% { filter: hue-rotate(360deg) brightness(1.15); } }
:where(.pr-godpack-banner) { padding: 5px 10px; background: linear-gradient(90deg, #ff0080, #ffd700, #00e5ff, #ff0080); background-size: 200% 100%; color: #000; font-weight: bold; font-size: 12px; border: 2px solid #000; text-align: center; }
:where(.pr-reveal-shell) { display: flex; flex-direction: column; align-items: center; gap: 12px; width: 100%; }
:where(.pr-stack-area) { position: relative; display: flex; flex-direction: column; align-items: center; gap: 10px; min-height: 292px; justify-content: center; width: 100%; perspective: 1000px; }
:where(.pr-stack-deck) { position: relative; width: 186px; height: 260px; }
:where(.pr-stack-ghost) { position: absolute; inset: 0; border: 2px solid #000; background: repeating-linear-gradient(45deg, #000080 0 6px, #1040a0 6px 12px); pointer-events: none; }
:where(.pr-stack-front) { position: relative; z-index: 4; width: 100%; height: 100%; touch-action: none; transition: transform 180ms ease-out, opacity 180ms ease-out; }
:where(.pr-stack-front .holo-card) { width: 100%; height: 100%; min-height: 0; }
:where(.pr-stack-front.is-flinging-right) { transform: translateX(135%) rotate(14deg) !important; opacity: 0; pointer-events: none; }
:where(.pr-stack-front.is-flinging-left) { transform: translateX(-135%) rotate(-14deg) !important; opacity: 0; pointer-events: none; }
:where(.pr-hit-stage) { position: relative; width: 196px; height: 274px; }
:where(.pr-hit-stage .holo-card) { width: 100%; height: 100%; min-height: 0; }
:where(.pr-hit-sleeve) { position: absolute; inset: -3px; z-index: 8; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; padding: 14px; text-align: center; background: linear-gradient(145deg, #101828, #1e293b 50%, #0f172a); color: #fff; border: 2px solid #fff; cursor: grab; touch-action: none; user-select: none; transform: translateY(calc(var(--peel-progress, 0) * 115%)) rotate(calc(var(--peel-progress, 0) * -6deg)); opacity: calc(1 - var(--peel-progress, 0) * 0.85); transition: transform 160ms ease-out, opacity 160ms ease-out; }
:where(.pr-hit-sleeve.is-dragging) { transition: none; cursor: grabbing; }
:where(.pr-hit-sleeve.is-peeled) { transform: translateY(130%) rotate(-10deg); opacity: 0; pointer-events: none; }
:where(.pr-aura-rare) { box-shadow: 0 0 14px 3px #1e90ff, inset 0 0 12px rgba(30, 144, 255, 0.75); border-color: #60b8ff; }
:where(.pr-aura-holo) { box-shadow: 0 0 18px 4px #c026d3, 0 0 28px rgba(0, 255, 255, 0.65), inset 0 0 14px rgba(192, 38, 211, 0.8); border-color: #f0abfc; }
:where(.pr-aura-secret) { box-shadow: 0 0 22px 6px #ffd700, 0 0 36px rgba(255, 230, 100, 0.9), inset 0 0 18px rgba(255, 215, 0, 0.9); border-color: #fff2a6; }
:where(.pr-sparkle-burst) { position: absolute; inset: -18px; pointer-events: none; z-index: 12; overflow: visible; }
:where(.pr-sparkle-dot) { position: absolute; left: 50%; top: 50%; width: 8px; height: 8px; background: #ffd700; box-shadow: 0 0 6px #fff; animation: pr-sparkle-pop 760ms ease-out forwards; }
@keyframes pr-sparkle-pop { 0% { transform: translate(-50%, -50%) scale(0.4); opacity: 1; } 100% { transform: translate(calc(-50% + var(--sx)), calc(-50% + var(--sy))) scale(1.2) rotate(180deg); opacity: 0; } }
:where(.pr-tray) { width: 100%; display: grid; grid-template-columns: repeat(auto-fill, minmax(112px, 1fr)); gap: 8px; padding-top: 8px; border-top: 1px solid #808080; }
:where(.pr-tray-item) { display: flex; flex-direction: column; gap: 4px; }
:where(.pr-card--compact) { min-height: 154px; }
:where(.pr-card-badges) { display: flex; flex-wrap: wrap; align-items: center; gap: 3px; }
:where(.pr-grade-badge) { display: inline-block; padding: 1px 4px; font-size: 9px; font-weight: bold; border: 1px solid #000; line-height: 1.25; white-space: nowrap; }
:where(.pr-grade--8) { background: #c0c0c0; color: #000; }
:where(.pr-grade--9) { background: #e2edf8; color: #000080; }
:where(.pr-grade--10) { background: linear-gradient(90deg, #ffe47a, #ffd026, #fff5b8); color: #000; box-shadow: 0 0 6px rgba(255, 208, 38, 0.9); }
:where(.holo-card.has-qty .holo-card-footer) { padding-right: 26px; }
:where(.pr-earn-header) { display: flex; flex-direction: column; gap: 6px; padding: 8px; margin-bottom: 10px; background: #f4f4ee; box-shadow: inset -1px -1px #fff, inset 1px 1px #808080; }
:where(.pr-earn-row) { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 6px; font-size: 12px; }
:where(.pr-milestones) { display: flex; flex-wrap: wrap; gap: 6px; }
:where(.pr-milestone-chip) { padding: 2px 7px; font-size: 11px; background: #dfdfdf; border: 1px solid #808080; }
:where(.pr-milestone-chip.is-done) { background: #e0ffe0; border-color: #008000; color: #005000; font-weight: bold; }
:where(.pr-quest-list) { display: flex; flex-direction: column; gap: 7px; }
:where(.pr-quest-item) { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; padding: 8px 10px; background: #f8f8f4; box-shadow: inset -1px -1px #0a0a0a, inset 1px 1px #fff, inset -2px -2px #808080, inset 2px 2px #dfdfdf; }
:where(.pr-quest-item.is-done) { background: #eef6ee; opacity: 0.9; }
:where(.pr-quest-info) { display: flex; align-items: center; gap: 9px; flex: 1; min-width: 190px; }
:where(.pr-quest-text) { display: flex; flex-direction: column; gap: 2px; }
:where(.pr-quest-title) { font-weight: bold; font-size: 12px; color: #000; display: flex; flex-wrap: wrap; align-items: center; gap: 5px; }
:where(.pr-quest-desc) { font-size: 11px; color: #333; }
:where(.pr-quest-reward) { padding: 1px 5px; background: #ffffcc; border: 1px solid #806000; color: #443000; font-size: 10px; font-weight: bold; }
:where(.pr-quest-live) { padding: 1px 5px; background: #cc0000; color: #fff; font-size: 10px; font-weight: bold; }
:where(.pr-quest-actions) { display: flex; align-items: center; gap: 6px; }
:where(.pr-binder-filters) { display: flex; flex-wrap: wrap; gap: 4px; margin-bottom: 8px; }
:where(.pr-binder-card-wrap) { display: flex; flex-direction: column; gap: 4px; }
:where(.pr-binder-card-actions) { display: flex; gap: 4px; flex-wrap: wrap; }
:where(.pr-binder-card-actions button) { flex: 1; min-width: 0; padding: 2px 4px; font-size: 10px; min-height: 22px; }
:where(.pr-pity-chip.is-ready) { background: #fff5b8; font-weight: bold; }
:where(.pr-stack-hint) { font-size: 11px; color: #333; text-align: center; }
`;
    document.head.appendChild(style);
  }

  /* ========================================================================
     9. Main Shell & Tab Rendering
     ======================================================================== */
  function buildShell() {
    if (!rootEl) return;
    rootEl.innerHTML =
      `<div class="pack-stats-bar pr-stats-bar">` +
      `  <span class="pack-stat-chip pr-coin-chip">Coins: <strong data-pr-coins>0 BC</strong></span>` +
      `  <span class="pack-stat-chip pr-daily-chip" data-pr-daily-chip>Daily: <strong>FREE READY!</strong></span>` +
      `  <span class="pack-stat-chip pr-pity-chip" data-pr-pity-chip>Holo+ Pity: <strong data-pr-pity>0/5</strong></span>` +
      `  <span class="pack-stat-chip">Binder: <strong data-pr-collected>0/20</strong></span>` +
      `  <span class="pack-stat-chip">Value: <strong data-pr-value>0 kr ($0)</strong></span>` +
      `</div>` +
      `<div class="pr-toast" data-pr-toast aria-live="polite" hidden></div>` +
      `<div class="tabs-shell pr-tabs-shell" id="packripper-v2-tabs">` +
      `  <menu role="tablist" aria-label="PackRipper98 views">` +
      `    <li role="tab" aria-selected="true" data-pr-tab="rip">` +
      `      <button type="button" id="tab-pr-rip" aria-controls="panel-pr-rip">` +
      `        <svg class="px-icon-sm" aria-hidden="true"><use href="#px-pack"></use></svg> Rip Packs` +
      `      </button>` +
      `    </li>` +
      `    <li role="tab" aria-selected="false" data-pr-tab="earn">` +
      `      <button type="button" id="tab-pr-earn" aria-controls="panel-pr-earn">` +
      `        <svg class="px-icon-sm" aria-hidden="true"><use href="#px-star"></use></svg> Earn Coins <span class="pr-tab-count" data-pr-quest-badge>(0/10)</span>` +
      `      </button>` +
      `    </li>` +
      `    <li role="tab" aria-selected="false" data-pr-tab="binder">` +
      `      <button type="button" id="tab-pr-binder" aria-controls="panel-pr-binder">` +
      `        <svg class="px-icon-sm" aria-hidden="true"><use href="#px-floppy"></use></svg> Binder <span class="pr-tab-count" data-pr-binder-badge>(0/20)</span>` +
      `      </button>` +
      `    </li>` +
      `  </menu>` +
      `  <div class="window" role="tabpanel" id="panel-pr-rip" aria-labelledby="tab-pr-rip">` +
      `    <div class="tabpanel-body pr-panel-rip" data-pr-panel="rip"></div>` +
      `  </div>` +
      `  <div class="window" role="tabpanel" id="panel-pr-earn" aria-labelledby="tab-pr-earn" hidden>` +
      `    <div class="tabpanel-body pr-panel-earn" data-pr-panel="earn"></div>` +
      `  </div>` +
      `  <div class="window" role="tabpanel" id="panel-pr-binder" aria-labelledby="tab-pr-binder" hidden>` +
      `    <div class="tabpanel-body pr-panel-binder" data-pr-panel="binder"></div>` +
      `  </div>` +
      `</div>`;

    rootEl.querySelectorAll('menu[role="tablist"] > li').forEach((li) => {
      const btn = li.querySelector("button");
      if (!btn) return;
      btn.addEventListener("click", () => {
        switchTab(li.dataset.prTab);
      });
    });
  }

  function switchTab(tabName) {
    if (!rootEl) return;
    if (tabName !== "rip" && tabName !== "earn" && tabName !== "binder") return;
    activeTab = tabName;
    playSfx("click");

    rootEl.querySelectorAll('menu[role="tablist"] > li').forEach((li) => {
      const on = li.dataset.prTab === tabName;
      li.setAttribute("aria-selected", String(on));
      const panel = rootEl.querySelector(`#panel-pr-${li.dataset.prTab}`);
      if (panel) panel.hidden = !on;
    });

    if (tabName === "rip") renderRipPanel();
    else if (tabName === "earn") renderEarnPanel();
    else if (tabName === "binder") renderBinderPanel();
  }

  function updateStatsUI() {
    updateFreePip();
    if (!rootEl) return;

    const metrics = computeBinderMetrics();
    const qDone = getCompletedQuestCount();
    const free = hasFreeDaily();

    const coinsEl = rootEl.querySelector("[data-pr-coins]");
    if (coinsEl) coinsEl.textContent = `${state.coins.toLocaleString("en-US")} BC`;

    const dailyChip = rootEl.querySelector("[data-pr-daily-chip]");
    if (dailyChip) {
      if (free) {
        dailyChip.innerHTML = 'Daily: <strong class="pr-daily-ready-txt">FREE READY!</strong>';
      } else {
        dailyChip.innerHTML = `Next Free: <strong data-pr-countdown>${getCountdownToMidnight()}</strong>`;
      }
    }

    const pityChip = rootEl.querySelector("[data-pr-pity-chip]");
    const pityEl = rootEl.querySelector("[data-pr-pity]");
    if (pityEl) {
      pityEl.textContent =
        state.pityCounter >= PITY_MAX - 1
          ? `${state.pityCounter}/${PITY_MAX} NEXT!`
          : `${state.pityCounter}/${PITY_MAX}`;
    }
    if (pityChip) {
      pityChip.classList.toggle("is-ready", state.pityCounter >= PITY_MAX - 1);
    }

    const colEl = rootEl.querySelector("[data-pr-collected]");
    if (colEl) colEl.textContent = `${metrics.unique}/${metrics.total}`;

    const valEl = rootEl.querySelector("[data-pr-value]");
    if (valEl) valEl.textContent = formatMoney(metrics.totalUsd);

    const qBadge = rootEl.querySelector("[data-pr-quest-badge]");
    if (qBadge) qBadge.textContent = `(${qDone}/${QUESTS.length})`;

    const bBadge = rootEl.querySelector("[data-pr-binder-badge]");
    if (bBadge) bBadge.textContent = `(${metrics.unique}/${metrics.total})`;
  }

  function updateCountdownNodes() {
    const today = getLocalDateKey();
    if (today !== lastKnownDateKey) {
      lastKnownDateKey = today;
      updateStatsUI();
      if (activeTab === "rip" && ripView === "shelf") renderRipPanel();
      if (activeTab === "earn") renderEarnPanel();
      return;
    }
    if (!rootEl) return;
    const text = getCountdownToMidnight();
    rootEl.querySelectorAll("[data-pr-countdown]").forEach((el) => {
      el.textContent = text;
    });
  }

  /* ========================================================================
     10. Tab 1: Rip Packs — Shelf, Sealed Drag-to-Rip, Stack & Slow-Peel
     ======================================================================== */
  function renderRipPanel() {
    if (!rootEl) return;
    const panel = rootEl.querySelector('[data-pr-panel="rip"]');
    if (!panel) return;

    if (ripView === "sealed") {
      renderSealedStage(panel);
    } else if (ripView === "reveal" && currentRipSession) {
      renderRevealStage(panel);
    } else {
      ripView = "shelf";
      renderPackShelf(panel);
    }
  }

  function renderPackShelf(panel) {
    const free = hasFreeDaily();
    const streakMod = state.dailyStreak % 3;
    const streakLabel = free
      ? state.dailyStreak > 0 && state.lastDailyDate === getYesterdayDateKey()
        ? `Streak Day ${state.dailyStreak + 1} (${
            (state.dailyStreak + 1) % 3 === 0
              ? "+100 BC BONUS TODAY!"
              : `${3 - ((state.dailyStreak + 1) % 3)} day(s) to +100 BC`
          })`
        : "3-Day Streak Bonus: +100 BC on Day 3!"
      : `Daily Streak: Day ${state.dailyStreak} (${
          streakMod === 0
            ? "+100 BC earned today!"
            : `${3 - streakMod} more day${3 - streakMod === 1 ? "" : "s"} to +100 BC`
        })`;

    const bannerHtml = free
      ? `<div class="pr-daily-banner">` +
        `  <div class="pr-daily-meta">` +
        `    <div class="pr-daily-title">FREE DAILY BASE SET '98 PACK READY!</div>` +
        `    <div class="pr-daily-sub">${escapeHtml(streakLabel)}</div>` +
        `  </div>` +
        `  <button type="button" class="default pr-daily-claim-btn" data-pr-open-pack="base98">Claim &amp; Open Free Pack</button>` +
        `</div>`
      : `<div class="pr-daily-banner is-claimed">` +
        `  <div class="pr-daily-meta">` +
        `    <div class="pr-daily-title">Daily Pack Claimed · Next free pack in <span data-pr-countdown>${getCountdownToMidnight()}</span></div>` +
        `    <div class="pr-daily-sub">${escapeHtml(streakLabel)} · Packs Ripped: ${state.packsRipped}</div>` +
        `  </div>` +
        `  <button type="button" class="pr-goto-earn-btn" data-pr-goto="earn">Earn Coins &rarr;</button>` +
        `</div>`;

    const shelfCardsHtml = PACK_SETS.map((pack) => {
      const isFreeNow = pack.dailyEligible && free;
      const affordable = isFreeNow || state.coins >= pack.cost;
      const missing = Math.max(0, pack.cost - state.coins);
      const btnText = isFreeNow
        ? "OPEN FREE DAILY PACK"
        : affordable
          ? `Select Pack — ${pack.cost} BC`
          : `Need ${missing} more BC · Earn`;

      return (
        `<div class="pr-shelf-pack ${pack.themeClass}">` +
        `  <div class="pr-shelf-foil">` +
        `    <svg class="px-icon-lg" aria-hidden="true"><use href="#${pack.icon}"></use></svg>` +
        `    <div class="pack-art-title">${escapeHtml(pack.stamp)}</div>` +
        `    <div class="pack-art-sub">${escapeHtml(pack.subStamp)}</div>` +
        `  </div>` +
        `  <div class="pr-shelf-name">${escapeHtml(pack.name)}</div>` +
        `  <div class="pr-shelf-odds">${escapeHtml(pack.oddsText)}</div>` +
        `  <div class="pr-shelf-blurb">${escapeHtml(pack.blurb)}</div>` +
        `  <button type="button" class="pr-shelf-btn${
          isFreeNow ? " default" : ""
        }${!affordable ? " pr-shelf-btn--need" : ""}" data-pr-open-pack="${
          pack.id
        }" data-pr-affordable="${affordable ? "1" : "0"}">${escapeHtml(
          btnText,
        )}</button>` +
        `</div>`
      );
    }).join("");

    panel.innerHTML = `${bannerHtml}<div class="pr-shelf">${shelfCardsHtml}</div>`;

    panel.querySelectorAll("[data-pr-open-pack]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const packId = btn.dataset.prOpenPack;
        if (btn.dataset.prAffordable === "0") {
          playSfx("click");
          showToast(
            `Need more BC for ${PACK_BY_ID[packId].name}! Complete a quest or dust spare cards.`,
            "info",
          );
          switchTab("earn");
          return;
        }
        selectedPackId = packId;
        ripView = "sealed";
        playSfx("click");
        renderRipPanel();
      });
    });

    const earnBtn = panel.querySelector('[data-pr-goto="earn"]');
    if (earnBtn) {
      earnBtn.addEventListener("click", () => switchTab("earn"));
    }
  }

  function renderSealedStage(panel) {
    const pack = PACK_BY_ID[selectedPackId] || PACK_SETS[0];
    const isFreeNow = pack.dailyEligible && hasFreeDaily();
    const isGod = isNextPackGod(pack.id);
    const costLabel = isFreeNow ? "FREE DAILY PACK" : `${pack.cost} BC`;

    panel.innerHTML =
      `<div class="pr-sealed-stage pack-stage">` +
      `  <div class="pr-stage-topbar">` +
      `    <button type="button" class="pr-back-btn" data-pr-back-shelf>&larr; Back to Shelf</button>` +
      `    <span class="pack-stat-chip"><strong>${escapeHtml(pack.name)}</strong> · ${escapeHtml(costLabel)}</span>` +
      `  </div>` +
      (isGod
        ? `<div class="pr-godpack-banner">HEAVY FOIL SIGNAL DETECTED — RAINBOW SHIMMER!</div>`
        : "") +
      `  <div class="pack-sealed ${pack.themeClass}${isGod ? " is-godpack" : ""}" data-pr-sealed style="--rip-progress:0;--rip-dir:1;">` +
      `    <div class="pack-crimp-top"></div>` +
      `    <button type="button" class="pack-rip-strip" data-pr-rip-strip aria-label="Drag left or right or click to rip pack">` +
      `      &lsaquo;&lsaquo; DRAG OR CLICK TO RIP &rsaquo;&rsaquo;` +
      `    </button>` +
      `    <div class="pack-art-badge">` +
      `      <svg class="px-icon-xl" aria-hidden="true"><use href="#${pack.icon}"></use></svg>` +
      `      <div class="pack-art-title">${escapeHtml(pack.stamp)}</div>` +
      `      <div class="pack-art-sub">${escapeHtml(pack.oddsText)}</div>` +
      `    </div>` +
      `    <div class="pack-crimp-bottom"></div>` +
      `  </div>` +
      `  <div class="pack-controls">` +
      `    <button type="button" class="default pr-rip-now-btn" data-pr-rip-now>Rip ${escapeHtml(
        pack.name,
      )} (${escapeHtml(costLabel)})</button>` +
      `  </div>` +
      `</div>`;

    const backBtn = panel.querySelector("[data-pr-back-shelf]");
    const sealedEl = panel.querySelector("[data-pr-sealed]");
    const stripEl = panel.querySelector("[data-pr-rip-strip]");
    const ripNowBtn = panel.querySelector("[data-pr-rip-now]");

    if (backBtn) {
      backBtn.addEventListener("click", () => {
        if (packBusy) return;
        ripView = "shelf";
        playSfx("click");
        renderRipPanel();
      });
    }

    const triggerRip = () => {
      if (packBusy) return;
      if (!canAffordPack(pack.id)) {
        showToast("Not enough BC for this pack — earn coins first!", "warn");
        ripView = "shelf";
        renderRipPanel();
        return;
      }

      packBusy = true;
      const spent = spendForPack(pack.id);
      if (!spent.ok) {
        packBusy = false;
        return;
      }

      const result = generatePackPulls(pack.id);
      saveState();
      updateStatsUI();

      if (spent.streakBonus > 0) {
        showToast(
          `Day ${state.dailyStreak} Streak Bonus! +${spent.streakBonus} BC awarded!`,
          "gold",
        );
      }

      playSfx("tear");
      if (result.godPack) playSfx("holo");

      if (sealedEl) {
        sealedEl.classList.add("is-ripping");
        setTimeout(() => sealedEl.classList.add("is-ripped"), 180);
      }

      const delay = prefersReducedMotion() ? 80 : 380;
      setTimeout(() => {
        currentRipSession = {
          pack: result.pack,
          packNumber: result.packNumber,
          godPack: result.godPack,
          pityTriggered: result.pityTriggered,
          pulls: result.pulls,
          stackIndex: 0,
          hitPeeled: false,
        };
        ripView = "reveal";
        packBusy = false;
        renderRipPanel();
      }, delay);
    };

    // Bidirectional touch-safe drag-to-rip on strip
    if (stripEl && sealedEl) {
      stripEl.style.touchAction = "none";
      let dragStartX = null;
      let lastMoveX = 0;
      let lastMoveT = 0;
      let maxAbsDx = 0;

      const resetDrag = () => {
        dragStartX = null;
        maxAbsDx = 0;
        stripEl.style.transform = "";
        stripEl.style.opacity = "";
        if (!packBusy) {
          sealedEl.style.setProperty("--rip-progress", "0");
          sealedEl.style.setProperty("--rip-dir", "1");
        }
      };

      stripEl.addEventListener("pointerdown", (e) => {
        if (packBusy) return;
        dragStartX = e.clientX;
        lastMoveX = e.clientX;
        lastMoveT = performance.now();
        maxAbsDx = 0;
        try {
          stripEl.setPointerCapture(e.pointerId);
        } catch (_) {}
      });

      stripEl.addEventListener("pointermove", (e) => {
        if (dragStartX === null || packBusy) return;
        const dx = e.clientX - dragStartX;
        const absDx = Math.abs(dx);
        if (absDx > maxAbsDx) maxAbsDx = absDx;
        const dir = dx < 0 ? -1 : 1;
        const prog = Math.min(1, absDx / 85);

        sealedEl.style.setProperty("--rip-progress", prog.toFixed(2));
        sealedEl.style.setProperty("--rip-dir", String(dir));
        stripEl.style.transform = `translateX(${(prog * dir * 65).toFixed(1)}%) rotate(${(
          prog * dir * -10
        ).toFixed(1)}deg)`;
        stripEl.style.opacity = String((1 - prog * 0.7).toFixed(2));

        const now = performance.now();
        const dt = Math.max(1, now - lastMoveT);
        const vel = Math.abs(e.clientX - lastMoveX) / dt;
        if (vel > 0.08) playSfx("foilScratch", vel);
        lastMoveX = e.clientX;
        lastMoveT = now;

        if (absDx >= 85) {
          dragStartX = null;
          stripEl.style.transform = "";
          stripEl.style.opacity = "";
          triggerRip();
        }
      });

      stripEl.addEventListener("pointerup", () => {
        if (dragStartX === null) return;
        const wasTap = maxAbsDx < 12;
        resetDrag();
        if (wasTap) triggerRip();
      });

      stripEl.addEventListener("pointercancel", resetDrag);

      stripEl.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          triggerRip();
        }
      });
    }

    if (sealedEl) {
      sealedEl.addEventListener("click", (e) => {
        if (e.target.closest("[data-pr-rip-strip]")) return;
        triggerRip();
      });
    }

    if (ripNowBtn) {
      ripNowBtn.addEventListener("click", triggerRip);
    }
  }

  function spawnSparkles(containerEl, rarity) {
    if (!containerEl || prefersReducedMotion()) return;
    const count = rarity === "secret" ? 20 : rarity === "holo" ? 14 : 8;
    const colors =
      rarity === "secret"
        ? ["#ffd700", "#fff5b8", "#ffffff", "#ffae00"]
        : rarity === "holo"
          ? ["#ff00ff", "#00ffff", "#ffff00", "#ffffff"]
          : ["#60b8ff", "#ffffff", "#1e90ff"];

    const burst = document.createElement("div");
    burst.className = "pr-sparkle-burst";
    for (let i = 0; i < count; i++) {
      const dot = document.createElement("span");
      dot.className = "pr-sparkle-dot";
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      const dist = 70 + Math.random() * 68;
      dot.style.setProperty("--sx", `${Math.round(Math.cos(angle) * dist)}px`);
      dot.style.setProperty("--sy", `${Math.round(Math.sin(angle) * dist)}px`);
      dot.style.background = colors[i % colors.length];
      dot.style.animationDelay = `${Math.round(Math.random() * 110)}ms`;
      burst.appendChild(dot);
    }
    containerEl.appendChild(burst);
    setTimeout(() => {
      if (burst.parentNode) burst.parentNode.removeChild(burst);
    }, 950);
  }

  function renderRevealStage(panel) {
    const sess = currentRipSession;
    if (!sess) {
      ripView = "shelf";
      renderRipPanel();
      return;
    }

    const idx = sess.stackIndex; // 0..3 = cards 1..4; 4 = Slot 5 Hit
    const isHitSlot = idx >= 4;
    const allDone = isHitSlot && sess.hitPeeled;
    const hitPull = sess.pulls[4];

    const stepLabel = allDone
      ? `Pack #${sess.packNumber} Complete!`
      : isHitSlot
        ? "Card 5 of 5 — THE HIT SLOT!"
        : `Card ${idx + 1} of 5`;

    const shell = document.createElement("div");
    shell.className = "pr-reveal-shell";

    // Top bar
    const topbar = document.createElement("div");
    topbar.className = "pr-stage-topbar";
    topbar.innerHTML =
      `<span class="pack-stat-chip"><strong>${escapeHtml(sess.pack.name)}</strong> · ${escapeHtml(stepLabel)}</span>` +
      `<div class="pack-controls">` +
      (!allDone
        ? `<button type="button" class="pr-quick-reveal-btn" data-pr-quick-all>Quick Reveal All</button>`
        : "") +
      `<button type="button" data-pr-back-shelf>Back to Shelf</button>` +
      `</div>`;
    shell.appendChild(topbar);

    if (sess.godPack) {
      const godBanner = document.createElement("div");
      godBanner.className = "pr-godpack-banner";
      godBanner.textContent = "GOD PACK! ALL 5 CARDS ARE HOLO EX / SECRET GOLD!";
      shell.appendChild(godBanner);
    } else if (sess.pityTriggered && allDone) {
      const pityBanner = document.createElement("div");
      pityBanner.className = "pr-toast pr-toast--gold";
      pityBanner.textContent = "5-Pack Holo+ Pity Triggered — Guaranteed Holo EX+ Hit!";
      shell.appendChild(pityBanner);
    }

    // Center Stack or Slot 5 Hit Stage
    const stackArea = document.createElement("div");
    stackArea.className = "pr-stack-area";

    if (!isHitSlot) {
      const pull = sess.pulls[idx];
      const remaining = 4 - idx;
      const deck = document.createElement("div");
      deck.className = "pr-stack-deck";

      // Visible physical cards beneath front card
      const ghostCount = Math.min(3, remaining);
      for (let g = ghostCount; g >= 1; g--) {
        const ghost = document.createElement("div");
        ghost.className = "pr-stack-ghost";
        ghost.style.transform = `translate(${g * 4}px, ${g * 4}px)`;
        deck.appendChild(ghost);
      }

      const front = document.createElement("div");
      front.className = "pr-stack-front";
      front.style.touchAction = "none";
      front.setAttribute("role", "button");
      front.setAttribute("tabindex", "0");
      front.setAttribute(
        "aria-label",
        `${pull.card.name}, Card ${idx + 1} of 5. Click or swipe to reveal next card.`,
      );
      const cardEl = buildCardElement(pull.card, {
        grade: pull.grade,
        isNew: pull.isNew,
      });
      front.appendChild(cardEl);
      deck.appendChild(front);
      stackArea.appendChild(deck);

      const hint = document.createElement("div");
      hint.className = "pr-stack-hint";
      hint.textContent =
        idx === 3
          ? "Click or swipe card to move into tray & unveil Slot 5 HIT!"
          : "Click or swipe card left/right to reveal the next card";
      stackArea.appendChild(hint);

      // Click / swipe fling controller
      let startX = null;
      let curDx = 0;
      let flung = false;

      const advanceCard = (dir) => {
        if (flung) return;
        flung = true;
        playSfx(
          pull.card.rarity === "holo" || pull.card.rarity === "secret"
            ? "holo"
            : "click",
        );
        front.style.transform = "";
        front.classList.add(dir < 0 ? "is-flinging-left" : "is-flinging-right");
        setTimeout(
          () => {
            sess.stackIndex += 1;
            renderRipPanel();
          },
          prefersReducedMotion() ? 40 : 190,
        );
      };

      front.addEventListener("pointerdown", (e) => {
        if (flung) return;
        startX = e.clientX;
        curDx = 0;
        try {
          front.setPointerCapture(e.pointerId);
        } catch (_) {}
      });

      front.addEventListener("pointermove", (e) => {
        if (startX === null || flung) return;
        curDx = e.clientX - startX;
        if (Math.abs(curDx) > 6) {
          front.style.transition = "none";
          front.style.transform = `translateX(${curDx}px) rotate(${(
            curDx * 0.06
          ).toFixed(1)}deg)`;
        }
      });

      const finishSwipe = () => {
        if (startX === null || flung) return;
        startX = null;
        front.style.transition = "";
        if (Math.abs(curDx) >= 55) {
          advanceCard(curDx < 0 ? -1 : 1);
        } else if (Math.abs(curDx) < 12) {
          advanceCard(1);
        } else {
          front.style.transform = "";
        }
      };

      front.addEventListener("pointerup", finishSwipe);
      front.addEventListener("pointercancel", () => {
        startX = null;
        curDx = 0;
        front.style.transition = "";
        front.style.transform = "";
      });

      front.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " " || e.key === "ArrowRight") {
          e.preventDefault();
          advanceCard(1);
        }
      });
    } else {
      // SLOT 5 — THE HIT SLOT (Slow-Peel or Revealed)
      const hitStage = document.createElement("div");
      hitStage.className = "pr-hit-stage";

      const hitCardEl = buildCardElement(hitPull.card, {
        grade: hitPull.grade,
        isNew: hitPull.isNew,
      });
      hitStage.appendChild(hitCardEl);

      if (!sess.hitPeeled) {
        const auraClass =
          hitPull.card.rarity === "secret"
            ? "pr-aura-secret"
            : hitPull.card.rarity === "holo"
              ? "pr-aura-holo"
              : "pr-aura-rare";

        const sleeve = document.createElement("div");
        sleeve.className = `pr-hit-sleeve ${auraClass}`;
        sleeve.style.touchAction = "none";
        sleeve.style.setProperty("--peel-progress", "0");
        sleeve.setAttribute("role", "button");
        sleeve.setAttribute("tabindex", "0");
        sleeve.setAttribute(
          "aria-label",
          "Slot 5 Hit Sleeve — drag down or click to peel hit card",
        );
        sleeve.innerHTML =
          `<svg class="px-icon-lg" aria-hidden="true"><use href="#px-star"></use></svg>` +
          `<div class="pack-art-title">BARDSEN '98 HIT SLEEVE</div>` +
          `<div class="pack-art-sub">Drag down slowly or click to peel!</div>`;
        hitStage.appendChild(sleeve);

        let peeling = false;
        const completePeel = () => {
          if (peeling || sess.hitPeeled) return;
          peeling = true;
          sess.hitPeeled = true;
          sess.playSparklesOnce = true;
          sleeve.classList.remove("is-dragging");
          sleeve.classList.add("is-peeled");
          playSfx(
            hitPull.card.rarity === "holo" || hitPull.card.rarity === "secret"
              ? "holo"
              : "tear",
          );
          setTimeout(
            () => {
              renderRipPanel();
            },
            prefersReducedMotion() ? 40 : 220,
          );
        };

        let startY = null;
        let lastY = 0;
        let lastT = 0;
        let maxDy = 0;

        const resetSleeve = () => {
          startY = null;
          maxDy = 0;
          sleeve.classList.remove("is-dragging");
          if (!sess.hitPeeled) {
            sleeve.style.setProperty("--peel-progress", "0");
          }
        };

        sleeve.addEventListener("pointerdown", (e) => {
          if (peeling) return;
          startY = e.clientY;
          lastY = e.clientY;
          lastT = performance.now();
          maxDy = 0;
          sleeve.classList.add("is-dragging");
          try {
            sleeve.setPointerCapture(e.pointerId);
          } catch (_) {}
        });

        sleeve.addEventListener("pointermove", (e) => {
          if (startY === null || peeling) return;
          const dy = Math.max(0, e.clientY - startY);
          if (dy > maxDy) maxDy = dy;
          const prog = Math.min(1, dy / 160);
          sleeve.style.setProperty("--peel-progress", prog.toFixed(2));

          const now = performance.now();
          const dt = Math.max(1, now - lastT);
          const vel = Math.abs(e.clientY - lastY) / dt;
          if (vel > 0.06) playSfx("foilScratch", vel);
          lastY = e.clientY;
          lastT = now;

          if (dy >= 95) {
            startY = null;
            completePeel();
          }
        });

        sleeve.addEventListener("pointerup", () => {
          if (startY === null) return;
          const wasTap = maxDy < 10;
          const pastThreshold = maxDy >= 90;
          resetSleeve();
          if (wasTap || pastThreshold) completePeel();
        });

        sleeve.addEventListener("pointercancel", resetSleeve);

        sleeve.addEventListener("keydown", (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            completePeel();
          }
        });

        stackArea.appendChild(hitStage);

        const peelBtnWrap = document.createElement("div");
        peelBtnWrap.className = "pack-controls";
        const peelBtn = document.createElement("button");
        peelBtn.type = "button";
        peelBtn.className = "default pr-peel-btn";
        peelBtn.textContent = "Peel Hit Card!";
        peelBtn.addEventListener("click", completePeel);
        peelBtnWrap.appendChild(peelBtn);
        stackArea.appendChild(peelBtnWrap);
      } else {
        // Hit card fully revealed!
        stackArea.appendChild(hitStage);
        if (sess.playSparklesOnce) {
          sess.playSparklesOnce = false;
          spawnSparkles(hitStage, hitPull.card.rarity);
        }

        const hitCallout = document.createElement("div");
        hitCallout.className = "pr-stack-hint";
        const gradeStr = hitPull.grade ? ` · BGS-98 ${hitPull.grade.label}` : "";
        const upgradeStr = hitPull.upgradedGrade ? " (NEW BEST GRADE!)" : "";
        hitCallout.innerHTML = `<strong>${escapeHtml(
          hitPull.card.name,
        )}</strong>${escapeHtml(gradeStr + upgradeStr)} — <strong>${escapeHtml(
          formatMoney(hitPull.pullUsd),
        )}</strong>`;
        stackArea.appendChild(hitCallout);

        const actionBar = document.createElement("div");
        actionBar.className = "pack-controls";

        const pngBtn = document.createElement("button");
        pngBtn.type = "button";
        pngBtn.className = "pr-flex-png-btn";
        pngBtn.textContent = "Copy Pull PNG";
        pngBtn.addEventListener("click", () => {
          exportPullPng(hitPull.card, hitPull.grade, sess.packNumber);
        });
        actionBar.appendChild(pngBtn);

        const canRipSame = canAffordPack(sess.pack.id);
        const ripAgainBtn = document.createElement("button");
        ripAgainBtn.type = "button";
        ripAgainBtn.className = "default pr-rip-again-btn";
        if (canRipSame) {
          const freeSame = sess.pack.dailyEligible && hasFreeDaily();
          ripAgainBtn.textContent = freeSame
            ? `Rip ${sess.pack.name} (FREE)`
            : `Rip Again (${sess.pack.cost} BC)`;
          ripAgainBtn.addEventListener("click", () => {
            selectedPackId = sess.pack.id;
            currentRipSession = null;
            ripView = "sealed";
            playSfx("click");
            renderRipPanel();
          });
        } else {
          ripAgainBtn.textContent = "Earn More Coins →";
          ripAgainBtn.addEventListener("click", () => {
            currentRipSession = null;
            ripView = "shelf";
            switchTab("earn");
          });
        }
        actionBar.appendChild(ripAgainBtn);

        const shelfBtn = document.createElement("button");
        shelfBtn.type = "button";
        shelfBtn.textContent = "Pack Shelf";
        shelfBtn.addEventListener("click", () => {
          currentRipSession = null;
          ripView = "shelf";
          playSfx("click");
          renderRipPanel();
        });
        actionBar.appendChild(shelfBtn);

        stackArea.appendChild(actionBar);
      }
    }

    shell.appendChild(stackArea);

    // Pulled Tray (cards already moved off stack: 0 .. Math.min(idx, 4) - 1)
    const trayCount = Math.min(idx, 4);
    if (trayCount > 0) {
      const tray = document.createElement("div");
      tray.className = "pr-tray";
      for (let i = 0; i < trayCount; i++) {
        const pull = sess.pulls[i];
        const wrap = document.createElement("div");
        wrap.className = "pr-tray-item";
        wrap.appendChild(
          buildCardElement(pull.card, {
            grade: pull.grade,
            isNew: pull.isNew,
            compact: true,
          }),
        );
        if (pull.grade) {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "pr-tray-png-btn";
          btn.textContent = "Copy Pull PNG";
          btn.addEventListener("click", () => {
            exportPullPng(pull.card, pull.grade, sess.packNumber);
          });
          wrap.appendChild(btn);
        }
        tray.appendChild(wrap);
      }
      shell.appendChild(tray);
    }

    panel.textContent = "";
    panel.appendChild(shell);

    const quickBtn = panel.querySelector("[data-pr-quick-all]");
    if (quickBtn) {
      quickBtn.addEventListener("click", () => {
        sess.stackIndex = 4;
        sess.hitPeeled = true;
        playSfx(
          hitPull.card.rarity === "holo" || hitPull.card.rarity === "secret"
            ? "holo"
            : "click",
        );
        renderRipPanel();
        const stage = panel.querySelector(".pr-hit-stage");
        if (stage) spawnSparkles(stage, hitPull.card.rarity);
      });
    }

    const backBtn = panel.querySelector("[data-pr-back-shelf]");
    if (backBtn) {
      backBtn.addEventListener("click", () => {
        currentRipSession = null;
        ripView = "shelf";
        playSfx("click");
        renderRipPanel();
      });
    }
  }

  /* ========================================================================
     11. Tab 2: Earn Coins — 10 Daniel-Benefiting Quests + Dwell Verification
     ======================================================================== */
  function renderEarnPanel() {
    if (!rootEl) return;
    const panel = rootEl.querySelector('[data-pr-panel="earn"]');
    if (!panel) return;

    const doneCount = getCompletedQuestCount();
    const pct = Math.round((doneCount / QUESTS.length) * 100);
    const today = getLocalDateKey();
    const live = isTwitchLive();

    const headerHtml =
      `<div class="pr-earn-header">` +
      `  <div class="pr-earn-row">` +
      `    <strong>Support Quests: ${doneCount}/${QUESTS.length} Completed</strong>` +
      `    <span>Balance: <strong>${state.coins.toLocaleString("en-US")} BC</strong></span>` +
      `  </div>` +
      `  <div class="progress-indicator segmented is-compact" role="progressbar" aria-valuenow="${doneCount}" aria-valuemin="0" aria-valuemax="${QUESTS.length}" aria-label="Support quests progress">` +
      `    <span class="progress-indicator-bar" style="--progress:${pct}%"></span>` +
      `  </div>` +
      `  <div class="pr-milestones">` +
      `    <span class="pr-milestone-chip${state.milestones.m5 ? " is-done" : ""}">5/10 Milestone: +150 BC ${state.milestones.m5 ? "✓" : ""}</span>` +
      `    <span class="pr-milestone-chip${state.milestones.m10 ? " is-done" : ""}">10/10 Milestone: +200 BC ${state.milestones.m10 ? "✓" : ""}</span>` +
      `  </div>` +
      `</div>`;

    const listHtml = QUESTS.map((q) => {
      const doneOnce = Boolean(state.quests[q.id]);
      const shareRepeatReady = q.id === "share" && doneOnce && state.shareLastDate !== today;
      const lockedDone = q.id === "share" ? doneOnce && !shareRepeatReady : doneOnce;
      const pv = pendingVisits[q.id];
      const rewardAmt = getQuestReward(q, shareRepeatReady);
      const rewardLabel =
        q.id === "share" && doneOnce
          ? `+${rewardAmt} BC / day`
          : `+${rewardAmt} BC`;

      let btnHtml = "";
      if (lockedDone) {
        btnHtml =
          q.id === "share"
            ? `<button type="button" disabled>Shared Today ✓</button>`
            : `<button type="button" disabled>Claimed ✓</button>`;
      } else if (q.type === "external" && pv) {
        if (pv.ready) {
          btnHtml = `<button type="button" class="default pr-quest-claim-btn" data-quest-claim="${q.id}">Claim +${rewardAmt} BC</button>`;
        } else {
          btnHtml = `<button type="button" disabled data-quest-btn="${q.id}">Checking visit...</button>`;
        }
      } else if (q.type === "dialup") {
        btnHtml = `<button type="button" class="pr-quest-go-btn" data-quest-go="${q.id}">${escapeHtml(q.cta)}</button>`;
      } else {
        btnHtml = `<button type="button" class="${
          shareRepeatReady ? "default " : ""
        }pr-quest-go-btn" data-quest-go="${q.id}">${escapeHtml(
          shareRepeatReady ? "Share Today (+50 BC)" : q.cta,
        )}</button>`;
      }

      return (
        `<div class="pr-quest-item${lockedDone ? " is-done" : ""}" data-quest-row="${q.id}">` +
        `  <div class="pr-quest-info">` +
        `    <svg class="px-icon-md" aria-hidden="true"><use href="#${q.icon}"></use></svg>` +
        `    <div class="pr-quest-text">` +
        `      <div class="pr-quest-title">` +
        `        <span>${escapeHtml(q.title)}</span>` +
        `        <span class="pr-quest-reward">${escapeHtml(rewardLabel)}</span>` +
        (q.id === "twitch" && live
          ? `<span class="pr-quest-live">LIVE BONUS</span>`
          : "") +
        `      </div>` +
        `      <div class="pr-quest-desc">${escapeHtml(q.desc)}</div>` +
        `    </div>` +
        `  </div>` +
        `  <div class="pr-quest-actions">${btnHtml}</div>` +
        `</div>`
      );
    }).join("");

    panel.innerHTML = `${headerHtml}<div class="pr-quest-list">${listHtml}</div>`;

    // Bind quest go buttons
    panel.querySelectorAll("[data-quest-go]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const q = QUEST_BY_ID[btn.dataset.questGo];
        if (!q) return;

        if (q.type === "external") {
          startExternalQuestVisit(q);
          return;
        }

        if (q.type === "copy-smp") {
          await copyTextSafe(SMP_IP);
          const res = creditAction("smp");
          if (!res.credited) {
            playSfx("copy");
            showToast(`Copied ${SMP_IP} to clipboard!`, "info");
          }
          return;
        }

        if (q.type === "dialup") {
          playSfx("click");
          if (
            window.BardsenUI &&
            typeof window.BardsenUI.openDialupWith === "function"
          ) {
            window.BardsenUI.openDialupWith({
              source: "packripper",
              subject: "PackRipper98 Quest",
            });
          } else if (
            window.BardsenUI &&
            typeof window.BardsenUI.openWindow === "function"
          ) {
            window.BardsenUI.openWindow("dialup-window");
          } else {
            const win = document.getElementById("dialup-window");
            if (win) win.classList.remove("is-hidden");
          }
          showToast(
            "Dialup Me opened — +250 BC auto-credits once your message sends!",
            "info",
          );
          return;
        }

        if (q.type === "share") {
          let shared = false;
          if (typeof navigator.share === "function") {
            try {
              await navigator.share({
                title: "Daniel // Bardsen.gg",
                text: SHARE_COPY_TEXT,
                url: "https://bardsen.gg/",
              });
              shared = true;
            } catch (err) {
              // If user aborted native share sheet, don't force clipboard; fallback only if unsupported
              if (err && err.name === "AbortError") {
                return;
              }
            }
          }
          if (!shared) {
            await copyTextSafe(SHARE_COPY_TEXT);
          }
          const res = creditAction("share");
          if (!res.credited) {
            playSfx("copy");
            showToast("Share link copied to clipboard!", "info");
          }
        }
      });
    });

    // Bind external dwell Claim buttons
    panel.querySelectorAll("[data-quest-claim]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const qid = btn.dataset.questClaim;
        const pv = pendingVisits[qid];
        if (!pv || !pv.ready) return;
        creditAction(qid);
      });
    });
  }

  /* ========================================================================
     12. Tab 3: Binder — Collection, Dust Spares, Grade Tracking & Flex PNG
     ======================================================================== */
  function renderBinderPanel() {
    if (!rootEl) return;
    const panel = rootEl.querySelector('[data-pr-panel="binder"]');
    if (!panel) return;

    const metrics = computeBinderMetrics();
    const summaryText =
      metrics.unique === metrics.total
        ? `MASTER SET COMPLETE! All ${metrics.total}/${metrics.total} cards · Est. ${formatMoney(metrics.totalUsd)}`
        : `Collected ${metrics.unique}/${metrics.total} unique (${metrics.totalCards} total) · Est. ${formatMoney(metrics.totalUsd)}`;

    const filters = [
      { id: "all", label: `All (${CARDS.length})` },
      ...RARITY_ORDER.map((r) => ({
        id: r,
        label: RARITY_META[r].label,
      })),
    ];

    const filterBtnsHtml = filters
      .map(
        (f) =>
          `<button type="button" class="filter-btn${
            binderFilter === f.id ? " active" : ""
          }" data-pr-filter="${f.id}">${escapeHtml(f.label)}</button>`,
      )
      .join("");

    panel.innerHTML =
      `<div class="binder-valuation-bar">` +
      `  <span class="pr-binder-summary">${escapeHtml(summaryText)}</span>` +
      `  <div class="pack-controls">` +
      `    <button type="button" class="pr-dust-all-btn"${
        metrics.spareCount > 0 ? "" : " disabled"
      } data-pr-dust-all>${
        metrics.spareCount > 0
          ? `Dust All Spares (+${metrics.spareDustBc} BC)`
          : "No Spares to Dust"
      }</button>` +
      `    <button type="button" class="spotlight-copy-btn pr-reset-btn" data-pr-reset>${
        resetConfirmArmed ? "Confirm Reset?" : "Reset Binder"
      }</button>` +
      `  </div>` +
      `</div>` +
      `<div class="pr-binder-filters">${filterBtnsHtml}</div>` +
      `<div class="binder-grid" data-pr-binder-grid></div>`;

    panel.querySelectorAll("[data-pr-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        binderFilter = btn.dataset.prFilter;
        playSfx("click");
        renderBinderPanel();
      });
    });

    const dustAllBtn = panel.querySelector("[data-pr-dust-all]");
    if (dustAllBtn) {
      dustAllBtn.addEventListener("click", dustAllSpares);
    }

    const resetBtn = panel.querySelector("[data-pr-reset]");
    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        if (!resetConfirmArmed) {
          resetConfirmArmed = true;
          playSfx("click");
          resetBtn.textContent = "Confirm Reset?";
          if (resetConfirmTimer) clearTimeout(resetConfirmTimer);
          resetConfirmTimer = setTimeout(() => {
            resetConfirmArmed = false;
            if (activeTab === "binder") renderBinderPanel();
          }, 4000);
          return;
        }
        resetConfirmArmed = false;
        if (resetConfirmTimer) clearTimeout(resetConfirmTimer);
        state.binder = {};
        state.packsRipped = 0;
        state.pityCounter = 0;
        saveState();
        playSfx("close");
        showToast("Binder collection cleared (coins & quests kept!).", "warn");
        updateStatsUI();
        renderBinderPanel();
      });
    }

    const grid = panel.querySelector("[data-pr-binder-grid]");
    if (!grid) return;

    const visibleCards =
      binderFilter === "all"
        ? CARDS
        : CARDS.filter((c) => c.rarity === binderFilter);

    visibleCards.forEach((card) => {
      const entry = state.binder[card.id];
      if (entry && entry.qty > 0) {
        const wrap = document.createElement("div");
        wrap.className = "pr-binder-card-wrap";

        const gradeObj = entry.bestGrade ? GRADES[entry.bestGrade] : null;
        const cardEl = buildCardElement(card, {
          grade: gradeObj,
          qty: entry.qty,
        });
        wrap.appendChild(cardEl);

        const actions = document.createElement("div");
        actions.className = "pr-binder-card-actions";

        const pngBtn = document.createElement("button");
        pngBtn.type = "button";
        pngBtn.className = "pr-flex-png-btn";
        pngBtn.textContent = "Copy Pull PNG";
        pngBtn.addEventListener("click", () => {
          exportPullPng(card, gradeObj, entry.bestPack || state.packsRipped || 1);
        });
        actions.appendChild(pngBtn);

        if (entry.qty > 1) {
          const dustVal = RARITY_META[card.rarity].dust;
          const dustBtn = document.createElement("button");
          dustBtn.type = "button";
          dustBtn.className = "pr-dust-btn";
          dustBtn.textContent = `Dust +${dustVal} BC`;
          dustBtn.addEventListener("click", () => dustSpareCard(card.id));
          actions.appendChild(dustBtn);
        }

        wrap.appendChild(actions);
        grid.appendChild(wrap);
      } else {
        const empty = document.createElement("div");
        empty.className = "binder-slot--empty";
        empty.innerHTML =
          `<strong>#${escapeHtml(card.num)}</strong>` +
          `<span>???</span>` +
          `<span class="rarity-badge rarity-badge--${escapeHtml(card.rarity)}">${escapeHtml(
            RARITY_META[card.rarity].label,
          )}</span>`;
        grid.appendChild(empty);
      }
    });
  }

  /* ========================================================================
     13. Lifecycle — Init, Refresh, Global API
     ======================================================================== */
  function bindGlobalListeners() {
    if (globalListenersBound) return;
    globalListenersBound = true;

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) onDocumentLeave();
      else onDocumentReturn();
    });
    window.addEventListener("blur", onDocumentLeave);
    window.addEventListener("focus", onDocumentReturn);

    if (!countdownInterval) {
      countdownInterval = setInterval(updateCountdownNodes, 1000);
    }
  }

  function refresh() {
    updateStatsUI();
    if (!rootEl) return;
    if (activeTab === "earn") {
      renderEarnPanel();
    } else if (activeTab === "binder") {
      renderBinderPanel();
    } else if (activeTab === "rip" && ripView === "shelf") {
      renderRipPanel();
    }
  }

  function init() {
    injectResilientFallbackStyles();
    bindGlobalListeners();
    updateFreePip();

    const mount = document.getElementById("packripper-root");
    if (!mount) return false;

    if (rootEl !== mount || !mount.querySelector("#packripper-v2-tabs")) {
      rootEl = mount;
      buildShell();
    }

    updateStatsUI();
    renderToast();
    if (activeTab === "rip") renderRipPanel();
    else if (activeTab === "earn") renderEarnPanel();
    else if (activeTab === "binder") renderBinderPanel();

    return true;
  }

  // Expose exact global API contract
  window.BardsenPackRipper = {
    init,
    creditAction,
    hasFreeDaily,
    getCoins,
    refresh,
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();

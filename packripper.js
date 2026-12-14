/* ==========================================================================
   PackRipper98 v3 — packripper.js
   ADHD-friendly, 100% English booster pack simulator for bardsen.gg
   Zero dependencies | Win98 UI | LocalStorage v3 with v2/v1 migration
   ========================================================================== */
(function () {
  "use strict";

  const STORAGE_KEY = "bardsen_packripper_v3";
  const V2_KEY = "bardsen_packripper_v2";
  const V1_KEY = "bardsen_packripper_v1";
  const USD_TO_NOK = 10.6;
  const SMP_IP = "connect.bardsen.org";
  const SHARE_COPY_TEXT = "Check out Daniel's Win98 desktop: https://bardsen.gg/";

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
  CARDS.forEach((c) => { CARD_BY_ID[c.id] = c; CARDS_BY_RARITY[c.rarity].push(c); });

  const V1_ID_MAP = {
    1: "floppy", 2: "modem", 3: "setup-grid", 5: "fh3-tip", 7: "keychron-k2",
    8: "viper-v3", 9: "smp-pickaxe", 10: "motu-m2", 11: "zero-build",
    12: "rx-9070-xt", 13: "sm7b-holo", 16: "gold-rayquaza",
  };

  const PACKS = [
    { id: "base98",     name: "Base Set '98",     edition: "ENGLISH EDITION",  cost: 100, dailyEligible: true,  themeClass: "pr-pack-card--base", icon: "px-pack", odds: "5 English cards · 1 Rare+ guaranteed" },
    { id: "first-holo", name: "1st Edition Holo", edition: "1ST EDITION HOLO", cost: 200, dailyEligible: false, themeClass: "pr-pack-card--holo", icon: "px-star", odds: "5 English cards · Guaranteed Holo or Secret Gold!" },
  ];
  const PACK_BY_ID = Object.create(null);
  PACKS.forEach((p) => { PACK_BY_ID[p.id] = p; });

  const QUESTS = [
    { id: "hosting",   title: "Visit Bardsen Hosting",  sub: "bardsen.org",                           reward: 150, type: "external", url: "https://bardsen.org",                icon: "px-hosting",   cta: "Visit" },
    { id: "discord",   title: "Join Discord Community", sub: "discord.gg/d3qaDWXzMu",                 reward: 150, type: "external", url: "https://discord.gg/d3qaDWXzMu",      icon: "px-discord",   cta: "Join" },
    { id: "smp",       title: "Copy Bardsen SMP IP",    sub: SMP_IP,                                  reward: 100, type: "copy-smp",                                       icon: "px-smp",       cta: "Copy IP" },
    { id: "dialup",    title: "Send a Dialup Message",  sub: "Auto-credits when your message sends",  reward: 250, type: "dialup",                                         icon: "px-modem",     cta: "Open Dialup" },
    { id: "share",     title: "Share bardsen.gg",       sub: "+100 BC first time · +50 BC/day after", reward: 100, repeatReward: 50, type: "share",                        icon: "px-globe",     cta: "Copy Link" },
    { id: "twitch",    title: "Visit Twitch",           sub: "twitch.tv/BARDTINI",                    reward: 60,  type: "external", url: "https://twitch.tv/BARDTINI",         icon: "px-twitch",    cta: "Visit" },
    { id: "youtube",   title: "Visit YouTube",          sub: "youtube.com/@dunl",                     reward: 60,  type: "external", url: "https://youtube.com/@dunl",          icon: "px-youtube",   cta: "Visit" },
    { id: "tiktok",    title: "Visit TikTok",           sub: "tiktok.com/@BARDTINI",                  reward: 60,  type: "external", url: "https://www.tiktok.com/@BARDTINI",   icon: "px-tiktok",    cta: "Visit" },
    { id: "instagram", title: "Visit Instagram",        sub: "instagram.com/ivarsoey",                reward: 60,  type: "external", url: "https://www.instagram.com/ivarsoey", icon: "px-instagram", cta: "Visit" },
    { id: "github",    title: "Visit GitHub",           sub: "github.com/BARDTINI",                   reward: 60,  type: "external", url: "https://github.com/BARDTINI",        icon: "px-github",    cta: "Visit" },
  ];
  const QUEST_BY_ID = Object.create(null);
  QUESTS.forEach((q) => { QUEST_BY_ID[q.id] = q; });

  // 1. Utilities — Storage, Dates, Formatting, Safe SFX, Clipboard
  const memStore = Object.create(null);
  const storageGet = (k) => { try { const v = window.localStorage.getItem(k); if (v !== null) return v; } catch (_) {} return k in memStore ? memStore[k] : null; };
  const storageSet = (k, v) => { memStore[k] = v; try { window.localStorage.setItem(k, v); } catch (_) {} };
  const getLocalDateKey = (d) => { const dt = d || new Date(); return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`; };
  function getCountdownToMidnight() {
    const now = new Date(), next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    const s = Math.max(0, Math.floor((next.getTime() - now.getTime()) / 1000));
    return [Math.floor(s / 3600), Math.floor((s % 3600) / 60), s % 60].map((n) => String(n).padStart(2, "0")).join(":");
  }
  const ESC_MAP = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  const esc = (str) => String(str).replace(/[&<>"']/g, (ch) => ESC_MAP[ch]);
  const toNok = (usd) => Math.round(usd * USD_TO_NOK);
  const fmtUsdNok = (usd) => `$${Math.round(usd).toLocaleString("en-US")} (~${toNok(Math.round(usd)).toLocaleString("en-US")} NOK)`;
  const fmtCardPrice = (usd) => `$${Math.round(usd).toLocaleString("en-US")} · ${toNok(Math.round(usd)).toLocaleString("en-US")} NOK`;
  const SFX_FALLBACK = {
    foilTear: ["foilTear", "tear", "open"], cardFlip: ["cardFlip", "click"],
    rareChime: ["rareChime", "copy"], holoFanfare: ["holoFanfare", "holo"],
    coinClink: ["coinClink", "copy"], click: ["click"], open: ["open"], copy: ["copy"],
  };
  function playSfx(name) {
    try {
      const sfx = window.BardsenSFX;
      if (!sfx) return;
      for (const fn of (SFX_FALLBACK[name] || [name])) { if (typeof sfx[fn] === "function") { sfx[fn](); return; } }
    } catch (_) {}
  }
  async function copyTextSafe(text) {
    try { if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(text); return true; } } catch (_) {}
    try {
      const ta = document.createElement("textarea");
      ta.value = text; ta.setAttribute("readonly", ""); ta.style.cssText = "position:fixed;opacity:0;pointer-events:none";
      document.body.appendChild(ta); ta.select(); const ok = document.execCommand("copy"); document.body.removeChild(ta);
      return Boolean(ok);
    } catch (_) { return false; }
  }

  // 2. Persistent State + Clean v2 / v1 Migration
  const defaultState = () => ({ v: 3, coins: 0, packsOpened: 0, lastDailyDate: null, quests: {}, shareLastDate: null, cards: {} });

  function sanitizeState(raw) {
    const out = defaultState();
    if (!raw || typeof raw !== "object") return out;
    out.coins = Math.max(0, Math.floor(Number(raw.coins) || 0));
    out.packsOpened = Math.max(0, Math.floor(Number(raw.packsOpened ?? raw.packsRipped) || 0));
    out.lastDailyDate = typeof raw.lastDailyDate === "string" ? raw.lastDailyDate : null;
    out.shareLastDate = typeof raw.shareLastDate === "string" ? raw.shareLastDate : null;
    if (raw.quests && typeof raw.quests === "object") {
      QUESTS.forEach((q) => { if (raw.quests[q.id]) out.quests[q.id] = Number(raw.quests[q.id]) || Date.now(); });
    }
    const src = (raw.cards && typeof raw.cards === "object") ? raw.cards
      : (raw.binder && typeof raw.binder === "object") ? raw.binder : null;
    if (src) {
      Object.keys(src).forEach((id) => {
        if (!CARD_BY_ID[id]) return; // Automatically drops removed v2/v1 cards
        const val = src[id];
        const qty = typeof val === "number" ? Math.floor(val) : Math.floor(Number(val && val.qty) || 0);
        if (qty > 0) out.cards[id] = qty;
      });
    }
    return out;
  }

  function loadState() {
    try { const s3 = storageGet(STORAGE_KEY); if (s3) return sanitizeState(JSON.parse(s3)); } catch (_) {}
    try {
      const s2 = storageGet(V2_KEY);
      if (s2) { const m = sanitizeState(JSON.parse(s2)); storageSet(STORAGE_KEY, JSON.stringify(m)); return m; }
    } catch (_) {}
    try {
      const s1 = storageGet(V1_KEY);
      if (s1) {
        const v1 = JSON.parse(s1);
        if (v1 && typeof v1 === "object") {
          const m = defaultState();
          m.packsOpened = Math.max(0, Math.floor(Number(v1.packs) || 0));
          if (v1.counts && typeof v1.counts === "object") {
            Object.keys(v1.counts).forEach((k) => {
              const id = V1_ID_MAP[Number(k)], qty = Math.max(0, Math.floor(Number(v1.counts[k]) || 0));
              if (id && CARD_BY_ID[id] && qty > 0) m.cards[id] = qty;
            });
          }
          storageSet(STORAGE_KEY, JSON.stringify(m));
          return m;
        }
      }
    } catch (_) {}
    return defaultState();
  }

  const state = loadState();
  const saveState = () => storageSet(STORAGE_KEY, JSON.stringify(state));
  const isDailyAvailable = () => state.lastDailyDate !== getLocalDateKey();
  const getBalance = () => state.coins;

  function computeCollectionStats() {
    let owned = 0, totalUsd = 0, extraCount = 0, extraBc = 0;
    CARDS.forEach((c) => {
      const qty = state.cards[c.id] || 0;
      if (qty <= 0) return;
      owned += 1;
      totalUsd += qty * c.usd;
      if (qty > 1) { extraCount += qty - 1; extraBc += (qty - 1) * RARITY_META[c.rarity].dust; }
    });
    return { owned, total: CARDS.length, totalUsd, totalNok: toNok(totalUsd), extraCount, extraBc };
  }

  // 3. Pack Engine (5 English Cards per Pack)
  function drawPackCards(packId) {
    const picked = new Set(), out = [];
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

  const canOpenPack = (pack) => (pack.dailyEligible && isDailyAvailable()) || state.coins >= pack.cost;

  function openSelectedPack() {
    const pack = PACK_BY_ID[selectedPackId] || PACKS[0];
    const useDaily = pack.dailyEligible && isDailyAvailable();
    if (!useDaily && state.coins < pack.cost) { playSfx("click"); switchTab("earn"); return; }
    if (useDaily) state.lastDailyDate = getLocalDateKey();
    else state.coins -= pack.cost;
    state.packsOpened += 1;

    const seenNew = new Set();
    const slots = drawPackCards(pack.id).map((card, index) => {
      const isNew = !(state.cards[card.id] > 0) && !seenNew.has(card.id);
      seenNew.add(card.id);
      state.cards[card.id] = (state.cards[card.id] || 0) + 1;
      return { card, index, flipped: false, isHit: index === 4, isNew };
    });

    saveState();
    activePull = { pack, slots };
    playSfx("foilTear");
    updateChrome();
    renderOpenPanel();
  }

  // 4. Crisp 800x360 <canvas> Pull PNG Exporter (Stamped BARDSEN.GG)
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

    // Win98 outer frame + navy title bar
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

    // Sunken teal stage + 5 English cards across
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

    // Bottom Win98 status bar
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
    const canvas = renderPullCanvas(activePull), filename = `bardsen-gg-pull-${getLocalDateKey()}.png`;
    const download = (url, revoke) => {
      const a = document.createElement("a");
      a.href = url; a.download = filename; document.body.appendChild(a); a.click(); document.body.removeChild(a);
      if (revoke) setTimeout(() => URL.revokeObjectURL(url), 2000);
      playSfx("copy");
      showToast("Saved 800×360 Pull PNG!", "success");
    };
    if (typeof canvas.toBlob === "function") canvas.toBlob((b) => download(b ? URL.createObjectURL(b) : canvas.toDataURL("image/png"), Boolean(b)), "image/png");
    else download(canvas.toDataURL("image/png"), false);
  }

  // 5. Quests & Duplicate Dusting Economy
  const isQuestDone = (q) => (q.id === "share" ? state.shareLastDate === getLocalDateKey() : Boolean(state.quests[q.id]));

  function creditAction(questId) {
    const q = QUEST_BY_ID[questId];
    if (!q) return { credited: false, amount: 0 };
    const today = getLocalDateKey();
    let amount = 0;

    if (q.id === "share") {
      if (state.shareLastDate === today) return { credited: false, amount: 0 };
      amount = state.quests.share ? q.repeatReward : q.reward;
      state.quests.share = state.quests.share || Date.now();
      state.shareLastDate = today;
    } else {
      if (state.quests[q.id]) return { credited: false, amount: 0 };
      amount = q.reward;
      state.quests[q.id] = Date.now();
    }

    state.coins += amount;
    saveState();
    playSfx("coinClink");
    showToast(`+${amount} BC earned!`, "success");
    updateChrome();
    renderActiveTab();
    return { credited: true, amount };
  }

  function sellExtraDupes() {
    const stats = computeCollectionStats();
    if (stats.extraCount <= 0 || stats.extraBc <= 0) return;
    CARDS.forEach((c) => { if ((state.cards[c.id] || 0) > 1) state.cards[c.id] = 1; });
    state.coins += stats.extraBc;
    saveState();
    playSfx("coinClink");
    showToast(`Sold ${stats.extraCount} extra ${stats.extraCount === 1 ? "dupe" : "dupes"} for +${stats.extraBc} BC!`, "success");
    updateChrome();
    renderBinderPanel();
  }

  // 6. UI Chrome, Tabs, Toast & Visibility-Gated Countdown Timer
  let rootEl = null, activeTab = "open", selectedPackId = "base98", activePull = null;
  let toastState = null, toastTimer = null, countdownTimer = null, globalListenersBound = false;

  function isWindowVisible() {
    if (document.hidden) return false;
    const win = document.getElementById("packripper-window");
    if (!win) return Boolean(rootEl && rootEl.offsetParent !== null);
    return !win.classList.contains("is-hidden") && !win.classList.contains("is-mobile-inactive");
  }
  const stopCountdownTimer = () => { if (countdownTimer) { clearInterval(countdownTimer); countdownTimer = null; } };
  function syncCountdownTimer() {
    if (!isWindowVisible() || isDailyAvailable()) { stopCountdownTimer(); return; }
    if (countdownTimer) return;
    countdownTimer = setInterval(() => {
      if (!isWindowVisible()) { stopCountdownTimer(); return; }
      if (isDailyAvailable()) { stopCountdownTimer(); updateChrome(); if (activeTab === "open") renderOpenPanel(); return; }
      updateDailyPill();
    }, 1000);
  }
  const updateFreePip = () => { const pip = document.getElementById("packs-free-pip"); if (pip) pip.hidden = !isDailyAvailable(); };
  function updateDailyPill() {
    const pill = rootEl && rootEl.querySelector("[data-pr-daily]");
    if (!pill) return;
    const ready = isDailyAvailable();
    pill.textContent = ready ? "Free Daily Pack: READY" : `Free Daily in ${getCountdownToMidnight()}`;
    pill.className = ready ? "pr-daily-pill pr-daily-pill--ready" : "pr-daily-pill pr-daily-pill--wait";
  }
  function updateChrome() {
    updateFreePip();
    if (!rootEl) return;
    const coinsNode = rootEl.querySelector("[data-pr-coins]");
    if (coinsNode) coinsNode.textContent = state.coins.toLocaleString("en-US");
    updateDailyPill();
    const stats = computeCollectionStats();
    const binderTab = rootEl.querySelector('[data-pr-tab="binder"]');
    if (binderTab) binderTab.textContent = `3. My Cards (${stats.owned}/${stats.total})`;
    rootEl.querySelectorAll("[data-pr-tab]").forEach((btn) => {
      const current = btn.dataset.prTab === activeTab;
      btn.classList.toggle("is-active", current);
      btn.setAttribute("aria-selected", String(current));
    });
    syncCountdownTimer();
  }
  function showToast(message, tone) {
    toastState = { message, tone: tone || "info" };
    if (toastTimer) clearTimeout(toastTimer);
    renderToast();
    toastTimer = setTimeout(() => { toastState = null; renderToast(); }, 3600);
  }
  function renderToast() {
    const el = rootEl && rootEl.querySelector("[data-pr-toast]");
    if (!el) return;
    el.hidden = !toastState;
    el.className = toastState ? `pr-toast pr-toast--${toastState.tone}` : "pr-toast";
    el.textContent = toastState ? toastState.message : "";
  }
  function switchTab(tabId) {
    if (tabId !== "open" && tabId !== "earn" && tabId !== "binder") return;
    activeTab = tabId; updateChrome(); renderActiveTab();
  }
  function renderActiveTab() {
    if (!rootEl) return;
    if (activeTab === "open") renderOpenPanel();
    else if (activeTab === "earn") renderEarnPanel();
    else renderBinderPanel();
  }

  function buildShell() {
    const stats = computeCollectionStats();
    rootEl.innerHTML = `<div class="pr-app">
      <div class="pr-topbar">
        <span class="pr-coin-badge">Coins: <strong data-pr-coins>${state.coins.toLocaleString("en-US")}</strong> BC</span>
        <span class="pr-daily-pill" data-pr-daily></span>
      </div>
      <div class="pr-tabs" role="tablist" aria-label="PackRipper98 Tabs">
        <button type="button" role="tab" class="pr-tab is-active" data-pr-tab="open" aria-selected="true">1. Open Pack</button>
        <button type="button" role="tab" class="pr-tab" data-pr-tab="earn" aria-selected="false">2. Earn Coins</button>
        <button type="button" role="tab" class="pr-tab" data-pr-tab="binder" aria-selected="false">3. My Cards (${stats.owned}/${stats.total})</button>
      </div>
      <div class="pr-toast" data-pr-toast role="status" aria-live="polite" hidden></div>
      <div class="pr-panel" data-pr-panel></div>
    </div>`;

    const tabs = Array.from(rootEl.querySelectorAll("[data-pr-tab]"));
    tabs.forEach((btn, idx) => {
      btn.addEventListener("click", () => { playSfx("click"); switchTab(btn.dataset.prTab); });
      btn.addEventListener("keydown", (e) => {
        if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
        e.preventDefault();
        const next = tabs[(idx + (e.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length];
        next.focus();
        playSfx("click");
        switchTab(next.dataset.prTab);
      });
    });

    const panel = rootEl.querySelector("[data-pr-panel]");
    panel.addEventListener("click", handlePanelClick);
    panel.addEventListener("keydown", (e) => {
      if ((e.key === "Enter" || e.key === " ") && e.target.tagName !== "BUTTON" && e.target.closest("[data-pr-open-pack]")) {
        e.preventDefault();
        openSelectedPack();
      }
    });
  }

  // 7. Tab 1 (Open Pack), Tab 2 (Earn Coins) & Tab 3 (My Cards)
  function cardFaceHtml(card, opts) {
    const meta = RARITY_META[card.rarity];
    const badge = opts.isNew ? `<span class="pr-card-new">NEW</span>`
      : opts.qty ? `<span class="pr-card-qty">&times;${opts.qty}</span>` : "";
    return `<div class="pr-card-top"><span class="pr-card-num">#${esc(card.num)}</span>${badge}</div>` +
      `<div class="pr-card-art"><svg class="px-icon-lg" aria-hidden="true"><use href="#${esc(card.icon)}"></use></svg></div>` +
      `<div class="pr-card-name">${esc(card.name)}</div>` +
      `<div class="pr-card-meta"><span class="pr-rarity-pill pr-rarity-pill--${esc(card.rarity)}">${esc(meta.label)}</span>` +
      `<span class="pr-card-val">${esc(fmtCardPrice(card.usd))}</span></div>`;
  }

  function playFlipSfx(cards) {
    if (cards.some((c) => c.rarity === "holo" || c.rarity === "secret")) playSfx("holoFanfare");
    else if (cards.some((c) => c.rarity === "rare")) { playSfx("cardFlip"); playSfx("rareChime"); }
    else playSfx("cardFlip");
  }

  function renderOpenPanel() {
    const panel = rootEl && rootEl.querySelector("[data-pr-panel]");
    if (!panel) return;
    const dailyReady = isDailyAvailable(), pack = PACK_BY_ID[selectedPackId] || PACKS[0];

    const selectorHtml = PACKS.map((p) => {
      const sel = p.id === selectedPackId;
      const price = p.dailyEligible && dailyReady ? "Free Daily" : `${p.cost} BC`;
      return `<button type="button" class="pr-pack-choice${sel ? " is-selected" : ""}" data-pr-pack="${esc(p.id)}" aria-pressed="${sel}">` +
        `<span class="pr-pack-choice-name">${esc(p.name)}</span><span class="pr-pack-choice-price">${esc(price)}</span></button>`;
    }).join("");

    let stageHtml = "";
    if (!activePull) {
      const useDaily = pack.dailyEligible && dailyReady, affordable = useDaily || state.coins >= pack.cost;
      const cta = useDaily ? "OPEN FREE DAILY PACK" : affordable ? `OPEN PACK (${pack.cost} BC)` : "NEED MORE COINS → EARN COINS";
      stageHtml = `<div class="pr-stage">
        <div class="pr-pack-card ${esc(pack.themeClass)}" data-pr-open-pack role="button" tabindex="0" aria-label="${esc(pack.name)} — ${esc(cta)}">
          <div class="pr-pack-crimp"></div>
          <div class="pr-pack-body">
            <span class="pr-pack-edition">${esc(pack.edition)}</span>
            <svg class="px-icon-lg" aria-hidden="true"><use href="#${esc(pack.icon)}"></use></svg>
            <div class="pr-pack-title">${esc(pack.name)}</div>
            <div class="pr-pack-odds">${esc(pack.odds)}</div>
          </div>
          <div class="pr-pack-crimp"></div>
        </div>
        <button type="button" class="pr-open-btn${affordable ? "" : " pr-open-btn--earn"}" data-pr-open-pack>${esc(cta)}</button>
      </div>`;
    } else {
      const allFlipped = activePull.slots.every((s) => s.flipped);
      const cardsHtml = activePull.slots.map((s) => (
        !s.flipped
          ? `<button type="button" class="pr-card is-facedown" data-pr-slot="${s.index}" aria-label="Card ${s.index + 1} — Click to Flip"><span class="pr-card-back-q">?</span><span class="pr-card-back-hint">Click to Flip</span></button>`
          : `<div class="pr-card is-flipped pr-rarity-${esc(s.card.rarity)}${s.isHit ? " pr-card--hit" : ""}" data-pr-slot="${s.index}">${cardFaceHtml(s.card, { isNew: s.isNew })}</div>`
      )).join("");

      const totalUsd = activePull.slots.reduce((sum, s) => sum + s.card.usd, 0);
      const footerHtml = !allFlipped
        ? `<div class="pr-pull-footer"><button type="button" class="pr-flip-all-btn" data-pr-flip-all>Flip All 5</button></div>`
        : `<div class="pr-pull-footer">
            <div class="pr-pull-summary">Pull Value: <strong>${esc(fmtUsdNok(totalUsd))}</strong></div>
            <div class="pr-pull-actions">
              <button type="button" class="pr-action-btn pr-action-btn--primary" data-pr-again>${canOpenPack(pack) ? "Open Another" : "Earn More Coins"}</button>
              <button type="button" class="pr-action-btn" data-pr-save-png>Save Pull PNG</button>
            </div>
          </div>`;

      stageHtml = `<div class="pr-stage"><div class="pr-pull-grid">${cardsHtml}</div>${footerHtml}</div>`;
    }
    panel.innerHTML = `<div class="pr-pack-selector">${selectorHtml}</div>${stageHtml}`;
  }

  function renderEarnPanel() {
    const panel = rootEl && rootEl.querySelector("[data-pr-panel]");
    if (!panel) return;
    const rowsHtml = QUESTS.map((q) => {
      const done = isQuestDone(q), repeatShare = q.id === "share" && Boolean(state.quests.share) && !done;
      const reward = `+${repeatShare ? q.repeatReward : q.reward} BC`;
      const action = done
        ? `<span class="pr-quest-done">Done &#10003;</span>`
        : q.type === "external"
          ? `<a class="pr-quest-btn" href="${esc(q.url)}" target="_blank" rel="noopener noreferrer" data-pr-quest-link="${esc(q.id)}">${esc(q.cta)}</a>`
          : `<button type="button" class="pr-quest-btn" data-pr-quest-btn="${esc(q.id)}">${esc(repeatShare ? "Share Today" : q.cta)}</button>`;
      return `<div class="pr-quest-item${done ? " is-done" : ""}">
        <div class="pr-quest-left">
          <svg class="px-icon-md" aria-hidden="true"><use href="#${esc(q.icon)}"></use></svg>
          <div class="pr-quest-text">
            <div class="pr-quest-title"><span>${esc(q.title)}</span><span class="pr-quest-reward">${esc(reward)}</span></div>
            <div class="pr-quest-sub">${esc(q.sub)}</div>
          </div>
        </div>
        <div class="pr-quest-right">${action}</div>
      </div>`;
    }).join("");
    panel.innerHTML = `<p class="pr-earn-header">Support Daniel to earn Bardsen Coins (BC) for extra packs.</p><div class="pr-quest-list">${rowsHtml}</div>`;
  }

  function renderBinderPanel() {
    const panel = rootEl && rootEl.querySelector("[data-pr-panel]");
    if (!panel) return;
    const stats = computeCollectionStats();
    const cardsHtml = CARDS.map((c) => {
      const qty = state.cards[c.id] || 0;
      if (qty > 0) return `<div class="pr-binder-card pr-rarity-${esc(c.rarity)}">${cardFaceHtml(c, { qty })}</div>`;
      return `<div class="pr-binder-slot--empty"><span class="pr-card-num">#${esc(c.num)}</span><span class="pr-slot-unknown">???</span>` +
        `<span class="pr-rarity-pill pr-rarity-pill--${esc(c.rarity)}">${esc(RARITY_META[c.rarity].label)}</span></div>`;
    }).join("");
    panel.innerHTML = `<div class="pr-binder-bar">
      <span class="pr-binder-stats">Owned: <strong>${stats.owned}/${stats.total}</strong> &middot; Est. Value: <strong>${esc(fmtUsdNok(stats.totalUsd))}</strong></span>
      <button type="button" class="pr-sell-dupes-btn" data-pr-sell-dupes${stats.extraCount > 0 ? "" : " disabled"}>Sell Extra Dupes (+${stats.extraBc} BC)</button>
    </div><div class="pr-binder-grid">${cardsHtml}</div>`;
  }

  function openDialupWindow() {
    playSfx("open");
    if (window.BardsenUI && typeof window.BardsenUI.openDialupWith === "function") {
      window.BardsenUI.openDialupWith({ topic: "General / Say Hi", prefill: "" });
    } else if (window.BardsenUI && typeof window.BardsenUI.openWindow === "function") {
      window.BardsenUI.openWindow("dialup-window");
    } else {
      const win = document.getElementById("dialup-window");
      if (win) win.classList.remove("is-hidden");
    }
    showToast("Dialup Me opened — +250 BC credits automatically when sent!", "info");
  }

  async function handlePanelClick(e) {
    const t = e.target;
    const packBtn = t.closest("[data-pr-pack]");
    if (packBtn && PACK_BY_ID[packBtn.dataset.prPack]) {
      playSfx("click");
      selectedPackId = packBtn.dataset.prPack;
      activePull = null;
      renderOpenPanel();
      return;
    }
    if (t.closest("[data-pr-open-pack]")) { openSelectedPack(); return; }

    const slotBtn = t.closest("button[data-pr-slot]");
    if (slotBtn && activePull) {
      const slot = activePull.slots[Number(slotBtn.dataset.prSlot)];
      if (slot && !slot.flipped) { slot.flipped = true; playFlipSfx([slot.card]); renderOpenPanel(); }
      return;
    }
    if (t.closest("[data-pr-flip-all]") && activePull) {
      const newly = [];
      activePull.slots.forEach((s) => { if (!s.flipped) { s.flipped = true; newly.push(s.card); } });
      if (newly.length) { playFlipSfx(newly); renderOpenPanel(); }
      return;
    }
    if (t.closest("[data-pr-again]")) {
      const pack = PACK_BY_ID[selectedPackId] || PACKS[0];
      if (canOpenPack(pack)) openSelectedPack();
      else { playSfx("click"); switchTab("earn"); }
      return;
    }
    if (t.closest("[data-pr-save-png]")) { savePullPng(); return; }

    const qLink = t.closest("[data-pr-quest-link]");
    if (qLink) { creditAction(qLink.dataset.prQuestLink); return; }

    const qBtn = t.closest("[data-pr-quest-btn]");
    if (qBtn) {
      const q = QUEST_BY_ID[qBtn.dataset.prQuestBtn];
      if (!q) return;
      if (q.type === "copy-smp") {
        await copyTextSafe(SMP_IP);
        if (!creditAction("smp").credited) { playSfx("copy"); showToast(`Copied ${SMP_IP}!`, "info"); }
      } else if (q.type === "dialup") {
        openDialupWindow();
      } else if (q.type === "share") {
        await copyTextSafe(SHARE_COPY_TEXT);
        if (!creditAction("share").credited) { playSfx("copy"); showToast("Share link copied! Come back tomorrow for +50 BC.", "info"); }
      }
      return;
    }
    if (t.closest("[data-pr-sell-dupes]")) sellExtraDupes();
  }

  // 8. Lifecycle & Global Public API
  function bindGlobalListeners() {
    if (globalListenersBound) return;
    globalListenersBound = true;
    document.addEventListener("visibilitychange", syncCountdownTimer);
    const win = document.getElementById("packripper-window");
    if (win && typeof MutationObserver === "function") new MutationObserver(syncCountdownTimer).observe(win, { attributes: true, attributeFilter: ["class"] });
  }
  const refresh = () => { updateChrome(); renderActiveTab(); };
  function init() {
    bindGlobalListeners();
    updateFreePip();
    const mount = document.getElementById("packripper-root");
    if (!mount) return false;
    if (rootEl !== mount || !mount.querySelector(".pr-app")) { rootEl = mount; buildShell(); }
    updateChrome(); renderToast(); renderActiveTab();
    return true;
  }
  window.BardsenPackRipper = { init, refresh, creditAction, isDailyAvailable, getBalance };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();

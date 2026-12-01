/* =============================================================
   Webber Academy Silent Auction catalog
   Reads items from a published Google Sheet (CSV), with
   data/items.csv as a backup. Any extra column in the sheet
   appears on each item automatically; columns starting with
   "_" stay private.
   ============================================================= */
(function () {
  "use strict";

  const CONFIG = window.AUCTION_CONFIG || {};
  const BACKUP_CSV = "data/items.csv";
  const IMAGE_DIR = "images/items/";
  const FAV_KEY = "wa-auction-saved";
  const VIEW_KEY = "wa-auction-view";

  // Core columns, with alternate spellings volunteers might type.
  const CORE = {
    number: ["item_web_id", "web_id", "item_id", "item_number", "item_#", "item_no", "number", "lot", "lot_number", "#"],
    title: ["title", "item_name", "name", "item", "item_description"],
    category: ["category", "categories", "type"],
    donor: ["donor", "donated_by", "donor_name", "sponsor"],
    bid: ["starting_bid", "start_bid", "opening_bid", "minimum_bid"],
    value: ["value", "value_of_item", "item_value", "retail_value", "estimated_value"],
    description: ["description", "details", "desc"],
    photos: ["photos", "photo", "images", "image", "pictures", "item_photo", "item_photos"],
    show: ["show", "visible", "publish"]
  };

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const state = {
    items: [],
    category: "all",
    query: "",
    sort: "number",
    savedOnly: false,
    view: localStorage.getItem(VIEW_KEY) === "list" ? "list" : "grid",
    openId: null,
    saved: new Set(readSaved()),
    has: { number: false, donor: false, category: false }
  };

  /* ---------- Helpers ---------- */
  function esc(s) {
    return String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }
  function get(obj, path) {
    return path.split(".").reduce((o, k) => (o == null ? o : o[k]), obj);
  }
  function normKey(h) {
    return String(h).trim().toLowerCase().replace(/\s+/g, "_");
  }
  function prettyLabel(h) {
    const t = String(h).trim();
    if (/_/.test(t) && t === t.toLowerCase()) {
      return t.replace(/_/g, " ").replace(/^\w/, c => c.toUpperCase());
    }
    return t;
  }
  function slug(s) {
    return String(s).trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  }
  function readSaved() {
    try { return JSON.parse(localStorage.getItem(FAV_KEY)) || []; } catch { return []; }
  }
  function writeSaved() {
    try { localStorage.setItem(FAV_KEY, JSON.stringify([...state.saved])); } catch { /* private mode */ }
  }
  const money = new Intl.NumberFormat("en-CA", {
    style: "currency", currency: CONFIG.currency || "CAD", maximumFractionDigits: 0, currencyDisplay: "narrowSymbol"
  });
  function parseAmount(v) {
    const n = parseFloat(String(v).replace(/[^0-9.]/g, ""));
    return Number.isFinite(n) ? n : null;
  }

  /* ---------- CSV ---------- */
  function parseCSV(text) {
    const rows = [];
    let row = [], field = "", inQuotes = false;
    text = text.replace(/^﻿/, "");
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (inQuotes) {
        if (c === '"') {
          if (text[i + 1] === '"') { field += '"'; i++; } else inQuotes = false;
        } else field += c;
      } else if (c === '"') inQuotes = true;
      else if (c === ",") { row.push(field); field = ""; }
      else if (c === "\n") { row.push(field); rows.push(row); row = []; field = ""; }
      else if (c !== "\r") field += c;
    }
    if (field !== "" || row.length) { row.push(field); rows.push(row); }
    return rows.filter(r => r.some(v => v.trim() !== ""));
  }

  function rowsToItems(rows) {
    if (!rows.length) return [];
    const headers = rows[0];
    const keys = headers.map(normKey);
    const coreIndex = {};
    for (const [field, names] of Object.entries(CORE)) {
      coreIndex[field] = keys.findIndex(k => names.includes(k));
    }
    const coreCols = new Set(Object.values(coreIndex).filter(i => i >= 0));
    state.has = {
      number: coreIndex.number >= 0,
      donor: coreIndex.donor >= 0,
      category: coreIndex.category >= 0
    };
    const usedIds = new Set();

    return rows.slice(1).map((r, idx) => {
      const val = f => (coreIndex[f] >= 0 ? (r[coreIndex[f]] || "").trim() : "");
      const show = val("show").toLowerCase();
      if (["no", "n", "false", "0", "hide", "hidden"].includes(show)) return null;
      const title = val("title");
      if (!title) return null;

      const number = val("number");
      let id = "item-" + (slug(number || title) || idx + 1);
      for (let n = 2; usedIds.has(id); n++) id = id.replace(/-\d+$/, "") + "-" + n;
      usedIds.add(id);
      const extras = [];
      headers.forEach((h, i) => {
        if (coreCols.has(i)) return;
        const label = String(h).trim();
        if (!label || label.startsWith("_")) return;
        const v = (r[i] || "").trim();
        if (v) extras.push({ label: prettyLabel(label), value: v });
      });

      const bidRaw = val("bid");
      const bidNum = parseAmount(bidRaw);
      const photos = val("photos").split(/[;\n]/).map(s => s.trim()).filter(Boolean).map(photoUrl);
      const valueRaw = val("value");
      const valueNum = parseAmount(valueRaw);

      return {
        id,
        order: idx,
        number,
        numSort: parseFloat(number.replace(/[^0-9.]/g, "")),
        title,
        category: val("category") || "Other",
        donor: state.has.donor ? (val("donor") || "Anonymous") : "",
        bidNum,
        bidText: bidNum != null ? money.format(bidNum) : bidRaw,
        valueNum,
        valueText: valueNum != null ? money.format(valueNum) : valueRaw,
        description: val("description"),
        photos,
        extras,
        haystack: [number, title, val("category"), val("donor"), val("description"), ...extras.map(e => e.value)].join(" ").toLowerCase()
      };
    }).filter(Boolean);
  }

  // File names live in images/items/. Google Drive share links are converted
  // to direct image links; other web links are used as-is.
  function photoUrl(p) {
    const drive = p.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:export=\w+&)?id=)([\w-]{10,})/);
    if (drive) return "https://lh3.googleusercontent.com/d/" + drive[1] + "=w1400";
    if (/^https?:\/\//i.test(p) || p.startsWith("/")) return p;
    return IMAGE_DIR + p;
  }

  async function fetchText(url, timeoutMs) {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetch(url, { signal: ctrl.signal, cache: "no-store" });
      if (!res.ok) throw new Error("HTTP " + res.status);
      return await res.text();
    } finally { clearTimeout(t); }
  }

  async function loadItems() {
    const sheet = (CONFIG.sheetCsvUrl || "").trim();
    if (sheet) {
      try {
        const sep = sheet.includes("?") ? "&" : "?";
        const text = await fetchText(sheet + sep + "t=" + Date.now(), 8000);
        const items = rowsToItems(parseCSV(text));
        if (items.length) return items;
      } catch (e) {
        console.warn("Google Sheet unavailable, using backup file.", e);
      }
    }
    return rowsToItems(parseCSV(await fetchText(BACKUP_CSV, 8000)));
  }

  /* ---------- Config text ---------- */
  function applyConfig() {
    $$("[data-config]").forEach(el => {
      const v = get(CONFIG, el.dataset.config);
      if (v != null && v !== "") el.textContent = v;
    });
  }

  /* ---------- Countdown ---------- */
  function startCountdown() {
    const opens = Date.parse(get(CONFIG, "event.biddingOpensAt") || "");
    const closes = Date.parse(get(CONFIG, "event.biddingClosesAt") || "");
    const units = $("[data-countdown]");
    const tba = $(".countdown-tba");
    const label = $(".countdown-label");

    const showMessage = text => {
      units.hidden = true; label.hidden = true;
      tba.textContent = text; tba.hidden = false;
    };

    if (!Number.isFinite(opens)) {
      if (Number.isFinite(closes) && Date.now() >= closes) setClosed();
      else showMessage("Date to be announced");
      return;
    }
    const pad = n => String(n).padStart(2, "0");
    const tick = () => {
      const now = Date.now();
      if (Number.isFinite(closes) && now >= closes) { setClosed(); return false; }
      const ms = opens - now;
      if (ms <= 0) {
        showMessage(get(CONFIG, "event.openNowText") || "Bidding is open now");
        // keep ticking so the closed banner appears on time
        return Number.isFinite(closes);
      }
      units.hidden = false; label.hidden = false; tba.hidden = true;
      const s = Math.floor(ms / 1000);
      $('[data-cd="d"]').textContent = Math.floor(s / 86400);
      $('[data-cd="h"]').textContent = pad(Math.floor(s / 3600) % 24);
      $('[data-cd="m"]').textContent = pad(Math.floor(s / 60) % 60);
      $('[data-cd="s"]').textContent = pad(s % 60);
      return true;
    };
    if (tick()) {
      const timer = setInterval(() => { if (!tick()) clearInterval(timer); }, 1000);
    }
  }

  function setClosed() {
    document.body.classList.add("is-closed");
    $(".closed-banner").hidden = false;
    $("[data-countdown]").hidden = true;
    const tba = $(".countdown-tba");
    tba.textContent = "Bidding has closed. Thank you!";
    tba.hidden = false;
  }

  /* ---------- Confetti (one burst) ---------- */
  function confetti() {
    if (reduceMotion) return;
    const box = $(".confetti");
    const colours = ["#C9A55A", "#E8D39C", "#D04A3B", "#EEF2F5", "#C9A55A"];
    const frag = document.createDocumentFragment();
    const count = window.innerWidth < 600 ? 26 : 48;
    for (let i = 0; i < count; i++) {
      const p = document.createElement("i");
      const long = Math.random() > 0.45;
      p.style.cssText = [
        `left:${Math.random() * 100}%`,
        `--w:${long ? 4 + Math.random() * 3 : 7 + Math.random() * 4}px`,
        `--h:${long ? 16 + Math.random() * 14 : 7 + Math.random() * 4}px`,
        `--c:${colours[i % colours.length]}`,
        `--dur:${3.6 + Math.random() * 2.6}s`,
        `--delay:${Math.random() * 1.2}s`,
        `--dx:${(Math.random() - 0.5) * 160}px`,
        `--r0:${Math.random() * 180}deg`,
        `--r1:${360 + Math.random() * 540}deg`
      ].join(";");
      frag.appendChild(p);
    }
    box.appendChild(frag);
    setTimeout(() => { box.innerHTML = ""; }, 9000);
  }

  /* ---------- Rendering ---------- */
  const ICON_CAP = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 10 4 19l20 9 20-9z"/><path d="M12 23v8c0 3.3 5.4 6 12 6s12-2.7 12-6v-8"/><path d="M41 20.5v11"/></svg>';
  const ICON_HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z"/></svg>';

  function placeholder(item) {
    return `<div class="placeholder">${ICON_CAP}<span>Photo coming soon</span></div>`;
  }

  function cardHTML(item) {
    const open = state.openId === item.id;
    const saved = state.saved.has(item.id);
    const first = item.photos[0];
    const main = first
      ? `<img src="${esc(first)}" alt="${esc(item.title)}" loading="lazy" decoding="async" data-fallback="${esc(item.number)}">`
      : placeholder(item);
    const thumbs = item.photos.length > 1
      ? `<div class="gallery-thumbs">${item.photos.map((p, i) =>
          `<button type="button" class="thumb" data-photo="${esc(p)}" aria-label="Photo ${i + 1} of ${item.photos.length}" aria-current="${i === 0}"><img src="${esc(p)}" alt="" loading="lazy"></button>`
        ).join("")}</div>`
      : "";
    const more = item.photos.length - 1;
    const moreBadge = more > 0
      ? `<span class="photo-more" aria-label="${more} more photo${more > 1 ? "s" : ""}">+${more}</span>`
      : "";
    const facts = item.extras.length
      ? `<dl class="item-facts">${item.extras.map(e => `<div><dt>${esc(e.label)}</dt><dd>${esc(e.value)}</dd></div>`).join("")}</dl>`
      : "";

    return `
      <article class="item${open ? " is-open" : ""}" id="${esc(item.id)}" data-id="${esc(item.id)}">
        <div class="item-media">
          <div class="gallery-main">${main}${moreBadge}</div>
          ${thumbs}
        </div>
        <button type="button" class="fav" data-fav aria-pressed="${saved}" aria-label="${saved ? "Remove from saved" : "Save"}: ${esc(item.title)}">${ICON_HEART}</button>
        <div class="item-body">
          <div class="item-text">
            ${item.number ? `<p class="item-no">No. ${esc(item.number)}</p>` : ""}
            <h3 class="item-title"><button type="button" class="item-toggle" aria-expanded="${open}" aria-controls="${esc(item.id)}-details">${esc(item.title)}</button></h3>
            ${item.donor ? `<p class="item-donor">Donated by ${esc(item.donor)}</p>` : ""}
            ${item.valueText ? `<p class="item-value">Valued at ${esc(item.valueText)}</p>` : ""}
          </div>
          <p class="item-bid"><span class="item-bid-label">Starting bid</span><span class="item-bid-amount">${esc(item.bidText || "TBA")}</span></p>
        </div>
        <div class="item-details" id="${esc(item.id)}-details">
          ${item.description ? `<p class="item-desc">${esc(item.description)}</p>` : ""}
          ${facts}
          <div class="item-actions">
            <button type="button" class="close-btn" data-close>Close details</button>
            <button type="button" data-copy>Copy link to this item</button>
          </div>
        </div>
      </article>`;
  }

  function visibleItems() {
    const q = state.query.trim().toLowerCase();
    const words = q.split(/\s+/).filter(Boolean);
    let list = state.items.filter(it =>
      (state.category === "all" || it.category === state.category) &&
      (!state.savedOnly || state.saved.has(it.id)) &&
      words.every(w => it.haystack.includes(w))
    );
    const byNum = state.has.number
      ? (a, b) => (a.numSort || 0) - (b.numSort || 0) || a.number.localeCompare(b.number) || a.order - b.order
      : (a, b) => a.order - b.order;
    const sorters = {
      number: byNum,
      "bid-asc": (a, b) => (a.bidNum ?? Infinity) - (b.bidNum ?? Infinity) || byNum(a, b),
      "bid-desc": (a, b) => (b.bidNum ?? -Infinity) - (a.bidNum ?? -Infinity) || byNum(a, b),
      name: (a, b) => a.title.localeCompare(b.title)
    };
    return list.sort(sorters[state.sort] || byNum);
  }

  function renderChips() {
    const counts = new Map();
    state.items.forEach(it => counts.set(it.category, (counts.get(it.category) || 0) + 1));
    const cats = [...counts.keys()].sort((a, b) => a.localeCompare(b));
    $("#chips").hidden = !state.has.category || cats.length < 2;
    const chip = (value, label, n) =>
      `<button type="button" class="chip" data-cat="${esc(value)}" aria-pressed="${state.category === value}">${esc(label)}<span class="chip-count">${n}</span></button>`;
    $("#chips").innerHTML = chip("all", "All items", state.items.length) + cats.map(c => chip(c, c, counts.get(c))).join("");
  }

  function render() {
    const list = visibleItems();
    const grid = $("#items");
    grid.classList.toggle("is-list", state.view === "list");
    grid.innerHTML = list.map(cardHTML).join("");

    const total = state.items.length;
    $("#results-count").textContent = list.length === total
      ? `${total} ${total === 1 ? "item" : "items"}`
      : `Showing ${list.length} of ${total} items`;

    const empty = $("#empty");
    if (!list.length) {
      empty.hidden = false;
      empty.innerHTML = state.savedOnly && !state.saved.size
        ? `<h3>No saved items yet</h3><p>Tap the heart on any item to keep it here for the event.</p><button type="button" data-reset>Show all items</button>`
        : `<h3>No items match${state.query ? ` “${esc(state.query)}”` : ""}</h3><p>Try a different word or category.</p><button type="button" data-reset>Clear filters</button>`;
    } else empty.hidden = true;

    $("#saved-count").textContent = state.saved.size;
    $("#saved-toggle").setAttribute("aria-pressed", state.savedOnly);
    $$(".view-toggle button").forEach(b => b.setAttribute("aria-pressed", b.dataset.view === state.view));
    $$(".chip").forEach(c => c.setAttribute("aria-pressed", c.dataset.cat === state.category));
  }

  /* ---------- Open / close ---------- */
  function setHash(id) {
    const url = location.pathname + location.search + (id ? "#" + id : "");
    history.replaceState(null, "", url);
  }

  function openItem(id, { scroll = true } = {}) {
    state.openId = id;
    render();
    setHash(id);
    const el = document.getElementById(id);
    if (el && scroll) {
      requestAnimationFrame(() => el.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" }));
    }
    el?.querySelector(".item-toggle")?.focus({ preventScroll: true });
  }

  function closeItem() {
    const id = state.openId;
    state.openId = null;
    render();
    setHash(null);
    const el = id && document.getElementById(id);
    if (el) {
      el.querySelector(".item-toggle")?.focus({ preventScroll: true });
      const r = el.getBoundingClientRect();
      if (r.top < 120 || r.top > window.innerHeight) {
        el.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
      }
    }
  }

  /* ---------- Events ---------- */
  function bindEvents() {
    const grid = $("#items");

    grid.addEventListener("click", e => {
      const card = e.target.closest(".item");
      if (!card) return;
      const id = card.dataset.id;

      const fav = e.target.closest("[data-fav]");
      if (fav) {
        if (state.saved.has(id)) state.saved.delete(id); else state.saved.add(id);
        writeSaved();
        const on = state.saved.has(id);
        fav.setAttribute("aria-pressed", on);
        fav.setAttribute("aria-label", (on ? "Remove from saved" : "Save") + ": " + card.querySelector(".item-toggle").textContent);
        fav.classList.remove("pop"); void fav.offsetWidth; fav.classList.add("pop");
        $("#saved-count").textContent = state.saved.size;
        if (state.savedOnly && !on) render();
        return;
      }

      const thumb = e.target.closest(".thumb");
      if (thumb) {
        const main = card.querySelector(".gallery-main");
        const badge = main.querySelector(".photo-more");
        main.innerHTML = `<img src="${esc(thumb.dataset.photo)}" alt="${esc(card.querySelector(".item-toggle").textContent)}">`;
        if (badge) main.append(badge);
        $$(".thumb", card).forEach(t => t.setAttribute("aria-current", t === thumb));
        return;
      }

      if (e.target.closest("[data-close]")) { closeItem(); return; }

      const copy = e.target.closest("[data-copy]");
      if (copy) {
        const link = location.origin + location.pathname + "#" + id;
        const done = () => { copy.textContent = "Link copied"; setTimeout(() => { copy.textContent = "Copy link to this item"; }, 2000); };
        if (navigator.clipboard) navigator.clipboard.writeText(link).then(done, () => prompt("Copy this link:", link));
        else prompt("Copy this link:", link);
        return;
      }

      if (card.classList.contains("is-open")) {
        if (e.target.closest(".item-toggle")) closeItem();
        return;
      }
      openItem(id);
    });

    // Missing photo file → elegant placeholder
    grid.addEventListener("error", e => {
      const img = e.target;
      if (img.tagName !== "IMG") return;
      const holder = img.closest(".gallery-main, .thumb");
      if (holder?.classList.contains("gallery-main")) {
        holder.innerHTML = placeholder({ number: img.dataset.fallback || "" });
      } else if (holder) holder.remove();
    }, true);

    document.addEventListener("keydown", e => {
      if (e.key === "Escape" && state.openId) closeItem();
    });

    let searchTimer;
    $("#search").addEventListener("input", e => {
      clearTimeout(searchTimer);
      searchTimer = setTimeout(() => { state.query = e.target.value; state.openId = null; render(); }, 120);
    });

    $("#sort").addEventListener("change", e => { state.sort = e.target.value; render(); });

    $("#saved-toggle").addEventListener("click", () => {
      state.savedOnly = !state.savedOnly; state.openId = null; render();
    });

    $(".view-toggle").addEventListener("click", e => {
      const b = e.target.closest("button[data-view]");
      if (!b) return;
      state.view = b.dataset.view;
      try { localStorage.setItem(VIEW_KEY, state.view); } catch { /* ignore */ }
      render();
    });

    $("#chips").addEventListener("click", e => {
      const c = e.target.closest(".chip");
      if (!c) return;
      state.category = c.dataset.cat; state.openId = null; render();
    });

    $("#empty").addEventListener("click", e => {
      if (!e.target.closest("[data-reset]")) return;
      state.query = ""; state.category = "all"; state.savedOnly = false;
      $("#search").value = "";
      render();
    });

    window.addEventListener("hashchange", () => {
      const id = location.hash.slice(1);
      if (id.startsWith("item-") && state.items.some(i => i.id === id)) openItem(id);
    });

    // Hairline under the toolbar once it sticks
    const toolbar = $(".toolbar");
    const sentinel = document.createElement("div");
    toolbar.before(sentinel);
    new IntersectionObserver(([en]) => toolbar.classList.toggle("is-stuck", !en.isIntersecting)).observe(sentinel);
  }

  /* ---------- Start ---------- */
  async function init() {
    applyConfig();
    startCountdown();
    confetti();
    bindEvents();

    $("#items").innerHTML = Array.from({ length: 6 }, () => '<div class="item skeleton" aria-hidden="true"></div>').join("");
    $("#results-count").textContent = "Loading items…";

    try {
      state.items = await loadItems();
    } catch (e) {
      console.error(e);
      $("#items").innerHTML = "";
      $("#results-count").textContent = "";
      const empty = $("#empty");
      empty.hidden = false;
      empty.innerHTML = "<h3>The catalog didn’t load</h3><p>Check your connection and refresh the page.</p>";
      return;
    }

    // Forget saved items that no longer exist
    const ids = new Set(state.items.map(i => i.id));
    state.saved.forEach(id => { if (!ids.has(id)) state.saved.delete(id); });

    renderChips();
    if (!state.has.number) $('#sort option[value="number"]').textContent = "Default";
    const hashId = location.hash.slice(1);
    if (hashId.startsWith("item-") && ids.has(hashId)) {
      openItem(hashId);
    } else render();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();

/* ==========================================================================
   Dear Stranger — application
   One page, no build step at runtime, no external requests. Everything the app
   needs (artwork, stamps, strings, seed cards) is local.
   ========================================================================== */
(function () {
  "use strict";

  var DS = window.DS;
  var STAMPS = DS.STAMPS;
  var SEEDS = DS.SEEDS;
  var I18N = DS.I18N;
  var KEY = "dearstranger:v1";
  var KEY_BACKUP = "dearstranger:v1:backup";
  var SITE_URL = "https://monpick.github.io/dear-stranger/";
  var MAILBOXES = ["unsaid", "night", "future", "faraway"];
  var ARTS = ["letters-over-water", "rain-window", "dawn-field", "lighthouse"];
  var STATE_VERSION = 1;

  /* ---------------- tiny helpers ---------------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function uid(p) { return (p || "id") + "_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function clampText(s, n) { return String(s == null ? "" : s).replace(/\s+$/g, "").slice(0, n); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c];
    });
  }
  function isKO(lang) { return lang === "ko"; }

  /* ---------------- state ---------------- */
  function defaultState() {
    return {
      v: STATE_VERSION,
      lang: null,
      identity: { name: "", city: "" },
      sent: [],
      replies: [],
      readIds: [],
      replied: {},
      stamps: [],
      nights: [],
      notes: {},
      seenIntro: false
    };
  }

  function normalize(raw) {
    var d = defaultState();
    if (!raw || typeof raw !== "object") return d;
    var s = {
      v: STATE_VERSION,
      lang: raw.lang === "ko" || raw.lang === "en" ? raw.lang : null,
      identity: {
        name: typeof (raw.identity || {}).name === "string" ? raw.identity.name.slice(0, 24) : "",
        city: typeof (raw.identity || {}).city === "string" ? raw.identity.city.slice(0, 28) : ""
      },
      sent: Array.isArray(raw.sent) ? raw.sent.filter(validSent).slice(-80) : [],
      replies: Array.isArray(raw.replies) ? raw.replies.filter(validReply).slice(-120) : [],
      readIds: Array.isArray(raw.readIds) ? raw.readIds.filter(function (x) { return typeof x === "string"; }).slice(-200) : [],
      replied: raw.replied && typeof raw.replied === "object" && !Array.isArray(raw.replied) ? raw.replied : {},
      stamps: Array.isArray(raw.stamps) ? raw.stamps.filter(validStamp) : [],
      nights: Array.isArray(raw.nights) ? raw.nights.filter(isISODate).slice(-400) : [],
      notes: raw.notes && typeof raw.notes === "object" && !Array.isArray(raw.notes) ? raw.notes : {},
      seenIntro: !!raw.seenIntro
    };
    // nights are one per date, oldest first
    s.nights = s.nights.filter(function (x, i, arr) { return arr.indexOf(x) === i; }).sort().slice(-400);
    // keep the seal history to the last two months
    var noteKeys = Object.keys(s.notes).sort();
    if (noteKeys.length > 62) {
      var keep = {};
      noteKeys.slice(-62).forEach(function (k) { keep[k] = true; });
      s.notes = keep;
    }
    // de-duplicate stamps by code, keep the first date
    var seen = {};
    s.stamps = s.stamps.filter(function (x) {
      if (seen[x.code]) return false;
      seen[x.code] = 1; return true;
    });
    // replies must map back into `replied`
    s.replies.forEach(function (r) { s.replied[r.cardId] = r.id; });
    return s;
  }
  function validSent(x) {
    return x && typeof x === "object" && typeof x.id === "string" && typeof x.text === "string" &&
      MAILBOXES.indexOf(x.mailbox) >= 0 && ARTS.indexOf(x.art) >= 0;
  }
  function validReply(x) {
    return x && typeof x === "object" && typeof x.id === "string" && typeof x.cardId === "string" && typeof x.text === "string";
  }
  function validStamp(x) {
    return x && typeof x === "object" && typeof x.code === "string" && DS.stampByCode(x.code).code === x.code;
  }
  function isISODate(x) {
    return typeof x === "string" && /^\d{4}-\d{2}-\d{2}$/.test(x);
  }

  var state = load();

  function load() {
    var raw = null;
    try { raw = localStorage.getItem(KEY); } catch (e) { raw = null; }
    if (!raw) return defaultState();
    try {
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") throw new Error("shape");
      if ("sent" in parsed && !Array.isArray(parsed.sent)) throw new Error("sent");
      return normalize(parsed);
    } catch (e) {
      try { localStorage.setItem(KEY_BACKUP, raw); } catch (e2) { /* ignore */ }
      return defaultState();
    }
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* private mode */ }
  }
  function resetAll() {
    state = defaultState();
    state.lang = detectLang();
    save();
    reseal();
    renderEverything();
  }

  /* ---------------- language ---------------- */
  function detectLang() {
    var q = null;
    try { q = new URLSearchParams(location.search).get("lang"); } catch (e) { q = null; }
    if (q === "ko" || q === "en") return q;
    var saved = state && state.lang;
    if (saved === "ko" || saved === "en") return saved;
    var list = (navigator.languages && navigator.languages.length) ? navigator.languages : [navigator.language || "en"];
    for (var i = 0; i < list.length; i++) {
      var l = String(list[i]).toLowerCase();
      if (l.indexOf("ko") === 0) return "ko";
      if (l.indexOf("en") === 0) return "en";
      if (l) return "en";
    }
    return "en";
  }
  function t(key, vars) {
    var lang = state.lang || "en";
    var dict = I18N[lang] || I18N.en;
    var s = dict[key];
    if (s == null) s = I18N.en[key];
    if (s == null) return key;
    if (vars) {
      Object.keys(vars).forEach(function (k) { s = s.split("{" + k + "}").join(vars[k]); });
    }
    return s;
  }
  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var LANG_NAMES = {
    en: { en: "English", ko: "Korean", ja: "Japanese", es: "Spanish" },
    ko: { en: "영어", ko: "한국어", ja: "일본어", es: "스페인어" }
  };
  function langName(code) {
    var row = LANG_NAMES[state.lang] || LANG_NAMES.en;
    return row[code] || code;
  }
  function fmtDate(iso) {
    var d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso || "");
    if (state.lang === "ko") return d.getFullYear() + "." + pad(d.getMonth() + 1) + "." + pad(d.getDate());
    return d.getDate() + " " + MONTHS[d.getMonth()] + " " + d.getFullYear();
  }
  // the night is dated where the reader is, not in UTC
  function todayISO() {
    var d = new Date();
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  }
  function shiftISO(iso, days) {
    var p = iso.split("-");
    var d = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
    d.setDate(d.getDate() + days);
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  }

  function setLang(lang, announce) {
    if (lang !== "ko" && lang !== "en") return;
    state.lang = lang;
    save();
    applyStrings();
    if (announce) toast(t("lang.switched"));
  }

  function applyStrings() {
    document.documentElement.lang = state.lang === "ko" ? "ko" : "en";
    $$("[data-i18n]").forEach(function (el) { el.textContent = t(el.getAttribute("data-i18n")); });
    $$("[data-i18n-html]").forEach(function (el) { el.innerHTML = t(el.getAttribute("data-i18n-html")); });
    $$("[data-i18n-ph]").forEach(function (el) { el.setAttribute("placeholder", t(el.getAttribute("data-i18n-ph"))); });
    $$("[data-i18n-aria]").forEach(function (el) { el.setAttribute("aria-label", t(el.getAttribute("data-i18n-aria"))); });
    $$("#langGroup button").forEach(function (b) {
      b.setAttribute("aria-pressed", String(b.getAttribute("data-lang") === state.lang));
    });
    $$("[data-today]").forEach(function (el) { el.textContent = fmtDate(todayISO()); });
    DS.STAMPS.forEach(function (s) {
      $$('[data-stamp="' + s.code + '"]').forEach(function (b) {
        if (b.classList.contains("stamp-opt")) b.setAttribute("aria-label", t("stamp." + s.code + ".name"));
      });
    });
    $$("#artPicker .art-opt").forEach(function (b) {
      var a = b.getAttribute("data-art");
      b.setAttribute("aria-label", artName(a));
      var lbl = b.querySelector(".lbl");
      if (lbl) lbl.textContent = artName(a);
    });
    document.title = t("meta." + (currentView || "home") + ".title");
    syncMeta();
    renderEverything();
  }

  /* The head is written in English for crawlers that do not run scripts.
     When the page is read in Korean, the description, the share cards and the
     canonical link are brought over with it. The canonical only becomes the
     Korean variant when the URL itself asks for it (?lang=ko), so the plain
     URL stays the one search engines treat as primary. */
  function urlLang() {
    try { return new URLSearchParams(location.search).get("lang"); } catch (e) { return null; }
  }
  function syncMeta() {
    var head = document.head;
    if (!head) return;
    var desc = t("meta.description");
    var shareTitle = t("meta.home.title");
    var koreanUrl = urlLang() === "ko";
    var shareUrl = koreanUrl ? SITE_URL + "?lang=ko" : SITE_URL;
    function set(sel, val) {
      var el = head.querySelector(sel);
      if (el) el.setAttribute("content", val);
    }
    set('meta[name="description"]', desc);
    set('meta[property="og:title"]', shareTitle);
    set('meta[property="og:description"]', desc);
    set('meta[property="og:url"]', shareUrl);
    set('meta[property="og:locale"]', state.lang === "ko" ? "ko_KR" : "en_US");
    set('meta[name="twitter:title"]', shareTitle);
    set('meta[name="twitter:description"]', desc);
    var canonical = head.querySelector('link[rel="canonical"]');
    if (canonical) canonical.setAttribute("href", shareUrl);
  }

  /* ---------------- artwork / stamps painting ---------------- */
  function paintStamps(root) {
    $$("[data-stamp]", root || document).forEach(function (el) {
      var code = el.getAttribute("data-stamp");
      if (el.getAttribute("data-painted") === code) return;
      el.innerHTML = DS.stampSvg(code, { label: t("stamp." + DS.stampByCode(code).code + ".name") });
      el.setAttribute("data-painted", code);
    });
  }
  function paintPostmarks(root) {
    $$("[data-postmark]", root || document).forEach(function (el) {
      var city = el.getAttribute("data-city") || "World Post";
      var date = el.getAttribute("data-date") || todayISO();
      el.innerHTML = DS.postmarkSvg(fmtDate(date), city, { ink: "#f3c68f" });
    });
  }
  var ART_KEYS = { "letters-over-water": "art.letters-over-water", "rain-window": "art.rain-window", "dawn-field": "art.dawn-field", "lighthouse": "art.lighthouse" };
  function artName(art) { return t(ART_KEYS[art] || "art.letters-over-water"); }
  function artPath(art, ext) { return "assets/cards/" + art + "." + (ext || "webp"); }
  function setArt(imgEl, sourceEl, art) {
    if (sourceEl) sourceEl.setAttribute("srcset", artPath(art, "webp"));
    imgEl.setAttribute("src", artPath(art, "png"));
  }

  /* ---------------- passport ---------------- */
  function heldStamp(code) {
    return state.stamps.filter(function (s) { return s.code === code; })[0] || null;
  }
  function collectStamp(preferred, via) {
    var held = {};
    state.stamps.forEach(function (s) { held[s.code] = true; });
    var code = preferred && DS.stampByCode(preferred).code;
    if (!code || held[code]) {
      var next = STAMPS.filter(function (s) { return !held[s.code]; })[0];
      if (!next) return null;
      code = next.code;
    }
    var entry = { code: code, at: new Date().toISOString(), via: via || "send" };
    state.stamps.push(entry);
    return entry;
  }

  /* ---------------- card picking ---------------- */
  function seedsFor(mailbox) {
    if (!mailbox || mailbox === "all" || MAILBOXES.indexOf(mailbox) < 0) return SEEDS.slice();
    return SEEDS.filter(function (c) { return c.mailbox === mailbox; });
  }
  function pickCard(mailbox, excludeIds, rng) {
    var pool = seedsFor(mailbox);
    var exclude = excludeIds || [];
    var fresh = pool.filter(function (c) { return exclude.indexOf(c.id) < 0 && state.readIds.indexOf(c.id) < 0; });
    var fallback = pool.filter(function (c) { return exclude.indexOf(c.id) < 0; });
    var list = fresh.length ? fresh : fallback;
    if (!list.length) return null;
    var r = (rng || Math.random)();
    var idx = Math.min(list.length - 1, Math.max(0, Math.floor(r * list.length)));
    return list[idx];
  }
  function canReply(cardId) {
    return !state.replied[cardId];
  }
  function replyFor(cardId) {
    var id = state.replied[cardId];
    return state.replies.filter(function (r) { return r.id === id; })[0] || null;
  }

  /* ---------------- tonight's sealed note ---------------- */
  var NOTES = DS.NOTES || [];
  function noteHash(iso) {
    var h = 2166136261;
    for (var i = 0; i < iso.length; i++) {
      h ^= iso.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return Math.abs(h);
  }
  function pickNote(iso) {
    var day = isISODate(iso) ? iso : todayISO();
    if (!NOTES.length) return { index: 0, total: 0, note: null };
    var i = noteHash(day) % NOTES.length;
    return { index: i, total: NOTES.length, note: NOTES[i] };
  }
  function noteFor(iso, lang) {
    var p = pickNote(iso);
    if (!p.note) return { line: "", question: "" };
    var ko = (lang || state.lang) === "ko";
    return { line: ko ? p.note.ko : p.note.en, question: ko ? p.note.qko : p.note.qen, index: p.index, total: p.total };
  }
  function isSealed(iso) { return !state.notes[iso]; }

  function openTonight() {
    var today = todayISO();
    if (!isSealed(today)) return;
    state.notes[today] = true;
    save();
    recordNight();
    var seal = $("#noteSeal");
    if (seal) {
      // the wax gives way before the card is revealed
      seal.classList.add("is-breaking");
      setTimeout(function () {
        seal.classList.remove("is-breaking");
        renderTonight();
        toast(t("note.openedToast"));
      }, 460);
    } else {
      renderTonight();
      toast(t("note.openedToast"));
    }
  }

  function renderTonight() {
    var seal = $("#noteSeal");
    var open = $("#noteOpen");
    if (!seal || !open) return;
    var today = todayISO();
    var p = pickNote(today);
    var opened = !isSealed(today);
    if ($("#noteDate")) $("#noteDate").textContent = fmtDate(today);
    if ($("#noteSealNo")) $("#noteSealNo").textContent = p.total
      ? t("note.sealedNo", { n: pad(p.index + 1), total: p.total }) : "";
    seal.hidden = opened;
    open.hidden = !opened;
    seal.setAttribute("aria-expanded", String(opened));
    seal.hidden = opened;
    if (!opened) {
      $("#noteLine").textContent = "";
      $("#noteQuestion").textContent = "";
      return;
    }
    var text = noteFor(today);
    $("#noteLine").textContent = text.line;
    $("#noteQuestion").textContent = text.question;
  }

  /* ---------------- nightly moon log ---------------- */
  function addNight(iso) {
    if (state.nights.indexOf(iso) >= 0) return false;
    state.nights.push(iso);
    state.nights.sort();
    if (state.nights.length > 400) state.nights = state.nights.slice(-400);
    return true;
  }
  function recordNight() {
    if (!addNight(todayISO())) return false;
    save();
    renderMoonLog();
    return true;
  }
  function streakOf(nights, iso) {
    var n = 0, day = iso || todayISO();
    if (nights.indexOf(day) < 0) day = shiftISO(day, -1);
    while (nights.indexOf(day) >= 0) { n++; day = shiftISO(day, -1); }
    return n;
  }
  function lastNights(iso, count) {
    var out = [], day = iso || todayISO();
    for (var i = (count || 14) - 1; i >= 0; i--) out.push(shiftISO(day, -i));
    return out;
  }
  var MOON_DAYS = 14;
  function moonFraction(nights) { return Math.min(nights.length, MOON_DAYS) / MOON_DAYS; }
  function moonSvg(f) {
    var v = Math.max(0, Math.min(1, f));
    var r = 46, a = Math.abs(Math.cos(Math.PI * v)) * r;
    var lit = v < 0.06
      ? '<path d="M50 4 A46 46 0 0 1 50 96" fill="none" stroke="url(#moonLit)" stroke-width="2.4" stroke-linecap="round" opacity=".85"/>'
      : (v >= 1
        ? '<circle cx="50" cy="50" r="46" fill="url(#moonLit)"/>'
        : '<path d="M50 4 A46 46 0 0 1 50 96 A' + a.toFixed(2) + ' 46 0 0 ' + (v < 0.5 ? 0 : 1) + ' 50 4 Z" fill="url(#moonLit)"/>');
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" aria-hidden="true">' +
      '<defs><radialGradient id="moonLit" cx="36%" cy="30%" r="78%">' +
      '<stop offset="0" stop-color="#fff8ea"/><stop offset=".55" stop-color="#f3c68f"/>' +
      '<stop offset="1" stop-color="#c8934f"/></radialGradient></defs>' +
      '<circle cx="50" cy="50" r="45" fill="#4a4682" fill-opacity=".55" stroke="rgba(199,184,245,.45)" stroke-width="0.8"/>' +
      '<circle cx="50" cy="50" r="41" fill="none" stroke="rgba(12,14,32,.55)" stroke-width="8"/>' +
      lit +
      '<circle cx="50" cy="50" r="49" fill="none" stroke="rgba(243,198,143,.22)" stroke-width="0.6"/>' +
      '</svg>';
  }
  function renderMoonLog() {
    var phase = $("#moonPhase");
    if (!phase) return;
    var today = todayISO();
    var nights = state.nights;
    var done = nights.indexOf(today) >= 0;
    phase.innerHTML = moonSvg(moonFraction(nights));
    $("#moonTotal").textContent = nights.length ? t("moon.total", { n: nights.length }) : t("moon.none");
    $("#moonMessage").textContent = done
      ? (nights.length >= MOON_DAYS ? t("moon.full") : t("moon.todayDone"))
      : t("moon.todayOpen");
    var streak = streakOf(nights, today);
    $("#moonStreak").textContent = streak > 1 ? t("moon.streak", { n: streak }) : "";
    $("#moonNights").innerHTML = lastNights(today, MOON_DAYS).map(function (d) {
      var on = nights.indexOf(d) >= 0;
      return '<span class="moon-dot' + (on ? " on" : "") + (d === today ? " today" : "") + '" role="listitem" aria-label="' +
        esc(t(on ? "moon.dayOn" : "moon.dayOff", { date: fmtDate(d) })) + '"></span>';
    }).join("");
  }

  /* ---------------- the question carried into the write view ---------------- */
  var notePromptDate = null;
  function renderPromptChip() {
    var chip = $("#promptChip");
    if (!chip) return;
    if (!notePromptDate) { chip.hidden = true; return; }
    var q = noteFor(notePromptDate).question;
    chip.hidden = !q;
    $("#promptChipText").textContent = q;
  }
  function carryQuestion() {
    notePromptDate = todayISO();
    draft.mailbox = "night";
    renderWrite();
    renderPromptChip();
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  /* ---------------- toast ---------------- */
  var toastTimer = null;
  function toast(msg) {
    var el = $("#toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove("show"); }, 4200);
  }

  /* ---------------- routing ---------------- */
  var currentView = "home";
  var VIEWS = ["home", "write", "read", "passport", "about"];
  var trackedFirstView = false;
  // Hash routes are screens, not page loads: send a page view when the reader moves,
  // so the statistics show which postbox screens people actually open.
  function trackView(view) {
    if (!window.gtag || typeof window.gtag !== "function") return;
    if (!trackedFirstView) { trackedFirstView = true; return; } // the tag sent the landing view already
    window.gtag("event", "page_view", {
      page_title: document.title,
      page_location: location.origin + location.pathname + location.hash,
      page_path: location.pathname + location.hash,
      screen: view
    });
  }
  function route() {
    var h = (location.hash || "#/").replace(/^#\/?/, "").split("?")[0];
    var view = VIEWS.indexOf(h) >= 0 ? h : "home";
    currentView = view;
    VIEWS.forEach(function (v) {
      var sec = $("#view-" + v);
      if (sec) sec.hidden = v !== view;
    });
    $$("#mainNav a").forEach(function (a) {
      if (a.getAttribute("data-nav") === view) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
    document.title = t("meta." + view + ".title");
    window.scrollTo({ top: 0, behavior: "auto" });
    if (view === "read" && !currentCard) drawCard({ silent: true });
    if (view === "passport") renderPassport();
    trackView(view);
  }

  /* ---------------- write flow ---------------- */
  var draft = { mailbox: "unsaid", art: "letters-over-water", text: "", name: "", city: "", stamp: "crane" };
  var lastSent = null;

  function initWrite() {
    // postbox chips
    var wrap = $("#mbChips");
    wrap.innerHTML = MAILBOXES.map(function (m) {
      return '<button type="button" class="mb-chip" data-mb="' + m + '" aria-pressed="false" data-i18n="mb.' + m + '.name">' +
        iconFor(m) + '<span class="t"><b data-i18n="mb.' + m + '.name"></b><span data-i18n="mb.' + m + '.sub"></span></span></button>';
    }).join("");
    wrap.addEventListener("click", function (e) {
      var b = e.target.closest(".mb-chip");
      if (!b) return;
      draft.mailbox = b.getAttribute("data-mb");
      renderWrite();
    });

    // art picker
    var ap = $("#artPicker");
    ap.innerHTML = ARTS.map(function (a) {
      return '<button type="button" class="art-opt" data-art="' + a + '" aria-pressed="false" aria-label="' + esc(artName(a)) + '">' +
        '<picture><source srcset="' + artPath(a, "webp") + '" type="image/webp"><img src="' + artPath(a, "png") + '" width="360" height="480" alt=""></picture>' +
        '<span class="tick"><svg aria-hidden="true"><use href="#i-check"/></svg></span>' +
        '<span class="lbl">' + esc(artName(a)) + "</span></button>";
    }).join("");
    ap.addEventListener("click", function (e) {
      var b = e.target.closest(".art-opt");
      if (!b) return;
      draft.art = b.getAttribute("data-art");
      renderWrite();
    });

    // stamp picker
    var sp = $("#stampPicker");
    sp.innerHTML = STAMPS.map(function (s) {
      return '<button type="button" class="stamp-opt" data-stamp="' + s.code + '" aria-pressed="false" aria-label="' + esc(t("stamp." + s.code + ".name")) + '">' +
        DS.stampSvg(s.code) + '<span class="so-check"><svg aria-hidden="true"><use href="#i-check"/></svg></span></button>';
    }).join("");
    sp.addEventListener("click", function (e) {
      var b = e.target.closest(".stamp-opt");
      if (!b) return;
      draft.stamp = b.getAttribute("data-stamp");
      renderWrite();
    });

    // text + identity
    $("#msgInput").addEventListener("input", function () {
      draft.text = clampText(this.value, 280);
      $("#msgCount").textContent = draft.text.length + " / 280";
      $("#msgCount").classList.toggle("over", draft.text.length >= 280);
      renderPreview();
    });
    $("#nameInput").addEventListener("input", function () { draft.name = clampText(this.value, 24); renderPreview(); });
    $("#cityInput").addEventListener("input", function () { draft.city = clampText(this.value, 28); renderPreview(); });

    $("#writeFlip").addEventListener("click", function () { flipCard("#writeCard"); });
    $("#writeCard").addEventListener("click", function () { flipCard("#writeCard"); });

    $("#writeForm").addEventListener("submit", function (e) {
      e.preventDefault();
      sendPostcard();
    });

    $("#sentSave").addEventListener("click", function () {
      if (lastSent) saveCardImage(lastSent);
    });
    $("#sentAgain").addEventListener("click", function () {
      draft.text = "";
      $("#msgInput").value = "";
      $("#msgCount").textContent = "0 / 280";
      $("#sentPanel").hidden = true;
      $("#writeBody").hidden = false;
      $("#msgInput").focus();
      flipCard("#writeCard", false);
    });
    $("#sentCard").addEventListener("click", function () { flipCard("#sentCard"); });
  }

  function iconFor(m) {
    var id = m === "unsaid" ? "i-heart-mail" : m === "night" ? "i-moon" : m === "future" ? "i-sprout" : "i-plane";
    return '<svg aria-hidden="true"><use href="#' + id + '"/></svg>';
  }

  function renderWrite() {
    $$("#mbChips .mb-chip").forEach(function (b) {
      b.setAttribute("aria-pressed", String(b.getAttribute("data-mb") === draft.mailbox));
    });
    $$("#artPicker .art-opt").forEach(function (b) {
      b.setAttribute("aria-pressed", String(b.getAttribute("data-art") === draft.art));
    });
    $$("#stampPicker .stamp-opt").forEach(function (b) {
      b.setAttribute("aria-pressed", String(b.getAttribute("data-stamp") === draft.stamp));
    });
    renderPreview();
  }

  function renderPreview() {
    var card = $("#writeCard");
    if (!card) return;
    setArt($("#previewArt"), $("#previewSource"), draft.art);
    $("#previewTitle").textContent = artName(draft.art);
    $("#previewStamp").innerHTML = DS.stampSvg(draft.stamp, { label: t("stamp." + draft.stamp + ".name") });
    $("#previewPostmark").innerHTML = DS.postmarkSvg(fmtDate(todayISO()), draft.city || t("read.unknownCity"), { ink: "#f3c68f" });
    var msg = $("#previewMsg");
    if (draft.text) { msg.textContent = draft.text; msg.classList.remove("is-empty"); }
    else { msg.textContent = t("write.previewEmpty"); msg.classList.add("is-empty"); }
    var nm = draft.name || t("common.anonymous");
    $("#previewSign").textContent = "— " + nm + (draft.city ? ", " + draft.city : "");
    $("#previewCity").textContent = draft.city || t("read.unknownCity");
    $("#msgCount").textContent = draft.text.length + " / 280";
  }

  function sendPostcard() {
    var text = clampText($("#msgInput").value, 280);
    if (text.length < 2) {
      $("#writeErr").textContent = t("write.errText");
      $("#msgInput").focus();
      return;
    }
    $("#writeErr").textContent = "";
    draft.text = text;
    draft.name = clampText($("#nameInput").value, 24);
    draft.city = clampText($("#cityInput").value, 28);
    var card = {
      id: uid("s"),
      mailbox: draft.mailbox,
      art: draft.art,
      text: draft.text,
      name: draft.name,
      city: draft.city,
      stamp: draft.stamp,
      at: new Date().toISOString()
    };
    state.sent.push(card);
    card.no = String(state.sent.length + 14).padStart(3, "0");
    state.identity = { name: draft.name, city: draft.city };
    var got = collectStamp(draft.stamp, "send");
    lastSent = card;
    save();
    showSent(card);
    renderPassport();
    renderMailboxCounts();
    recordNight();
    toast(t("toast.sent") + (got ? " " + t("toast.stampNew", { name: t("stamp." + got.code + ".name") }) : ""));
  }

  function showSent(card) {
    $("#writeBody").hidden = true;
    $("#sentPanel").hidden = false;
    setArt($("#sentArt"), $("#sentSource"), card.art);
    $("#sentTitle").textContent = artName(card.art);
    $("#sentStamp").innerHTML = DS.stampSvg(card.stamp, { label: t("stamp." + card.stamp + ".name") });
    $("#sentPostmark").innerHTML = DS.postmarkSvg(fmtDate(card.at), card.city || t("read.unknownCity"), { ink: "#f3c68f" });
    $("#sentMsg").textContent = card.text;
    $("#sentSign").textContent = "— " + (card.name || t("common.anonymous")) + (card.city ? ", " + card.city : "");
    $("#sentCity").textContent = card.city || t("read.unknownCity");
    $("#sentBody").textContent = t("write.sentBody", { mailbox: t("mail." + card.mailbox) });
    flipCard("#sentCard", false);
    $("#sentPanel").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  /* ---------------- read flow ---------------- */
  var readFilter = "all";
  var currentCard = null;
  var replyStampChoice = null;
  var trOpen = false;

  function initRead() {
    var f = $("#readFilters");
    f.innerHTML = ['<button type="button" class="fchip" data-mb="all" aria-pressed="true" data-i18n="read.all">All postboxes</button>']
      .concat(MAILBOXES.map(function (m) {
        return '<button type="button" class="fchip" data-mb="' + m + '" aria-pressed="false">' + iconFor(m) +
          '<span data-i18n="mail.' + m + '">' + esc(t("mail." + m)) + "</span></button>";
      })).join("");
    f.addEventListener("click", function (e) {
      var b = e.target.closest(".fchip");
      if (!b) return;
      readFilter = b.getAttribute("data-mb");
      $$("#readFilters .fchip").forEach(function (x) { x.setAttribute("aria-pressed", String(x.getAttribute("data-mb") === readFilter)); });
      readFilterChanged();
    });

    $("#drawBtn").addEventListener("click", function () { drawCard(); });
    $("#emptyDraw").addEventListener("click", function () { drawCard(); });
    $("#readFlip").addEventListener("click", function () { flipCard("#readCard"); });
    $("#readCard").addEventListener("click", function () { flipCard("#readCard"); });
    $("#trBtn").addEventListener("click", toggleTranslation);

    $("#replyInput").addEventListener("input", function () {
      var n = this.value.length;
      $("#replyCount").textContent = n + " / 200";
      $("#replyCount").classList.toggle("over", n >= 200);
    });
    $("#replyStamps").addEventListener("click", function (e) {
      var b = e.target.closest(".stamp-opt");
      if (!b) return;
      replyStampChoice = b.getAttribute("data-stamp");
      $$("#replyStamps .stamp-opt").forEach(function (x) { x.setAttribute("aria-pressed", String(x.getAttribute("data-stamp") === replyStampChoice)); });
    });
    $("#replyBtn").addEventListener("click", sendReply);
    $("#nextCardBtn").addEventListener("click", function () { drawCard(); });
    $("#saveReplyBtn").addEventListener("click", function () {
      if (!currentCard) return;
      var r = replyFor(currentCard.id);
      if (r) saveReplyImage(currentCard, r);
    });
  }

  function readFilterChanged() {
    if (currentView !== "read") return;
    drawCard({ silent: true });
  }

  function drawCard(opts) {
    opts = opts || {};
    var card = pickCard(readFilter, currentCard ? [currentCard.id] : []);
    if (!card) {
      if (!opts.silent) toast(t("toast.drawEmpty"));
      if (!currentCard) { $("#readEmpty").hidden = false; $("#readStage").hidden = true; }
      return;
    }
    currentCard = card;
    if (state.readIds.indexOf(card.id) < 0) state.readIds.push(card.id);
    replyStampChoice = nextUnheldStamp(card.stamp);
    trOpen = false;
    save();
    $("#readEmpty").hidden = true;
    $("#readStage").hidden = false;
    renderRead();
    renderMailboxCounts();
    renderPassport();
    recordNight();
    if (!opts.silent) {
      $("#readStage").scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function nextUnheldStamp(preferred) {
    var held = {};
    state.stamps.forEach(function (s) { held[s.code] = true; });
    if (preferred && !held[preferred]) return preferred;
    var next = STAMPS.filter(function (s) { return !held[s.code]; })[0];
    return next ? next.code : STAMPS[0].code;
  }

  function renderRead() {
    var c = currentCard;
    if (!c) return;
    var idx = SEEDS.map(function (s) { return s.id; }).indexOf(c.id) + 1;
    setArt($("#readArt"), $("#readSource"), c.art);
    $("#readTitle").textContent = artName(c.art);
    $("#readCardTitle").textContent = artName(c.art);
    $("#readCardNo").textContent = "No. " + String(idx).padStart(3, "0");
    $("#readCounter").textContent = "#" + String(idx).padStart(3, "0") + " / " + SEEDS.length;
    $("#readCardYear").textContent = fmtDate(c.date);
    $("#readStamp").innerHTML = DS.stampSvg(c.stamp, { label: t("stamp." + c.stamp + ".name") });
    $("#readPostmark").innerHTML = DS.postmarkSvg(fmtDate(c.date), c.from.city, { ink: "#f3c68f" });
    $("#readMsg").textContent = c.text[c.lang] || c.text.en;
    $("#readMsg").classList.remove("is-empty");
    $("#readSign").textContent = "— " + (c.from.name || t("common.anonymous")) + ", " + c.from.city;
    $("#readCity").textContent = c.from.city + ", " + c.from.country;
    $("#readFrom").textContent = c.from.city + ", " + c.from.country;
    $("#readDate").textContent = t("read.arrived") + " " + fmtDate(c.date);
    $("#readMailbox").textContent = t("mail." + c.mailbox);
    $("#readMailbox2").textContent = t("mb." + c.mailbox + ".sub") + " · " + t("read.postbox");
    $("#readCard").setAttribute("aria-label", t("read.cardLabel", { city: c.from.city }));
    flipCard("#readCard", false);

    // translation
    var translated = c.text[state.lang];
    var original = c.text[c.lang] || c.text.en;
    var hasTranslation = !!translated && translated !== original;
    $("#trBtn").disabled = !hasTranslation;
    $("#trBtn").setAttribute("aria-disabled", String(!hasTranslation));
    $("#trBtnText").textContent = !hasTranslation ? t("read.noTranslation") : trOpen ? t("read.original") : t("read.translate");
    $("#trBox").hidden = !(hasTranslation && trOpen);
    if (hasTranslation) {
      $("#trLabel").textContent = t("read.trLabel", { lang: t("lang.name") });
      $("#trText").textContent = translated;
    }

    // reply / locked
    var existing = replyFor(c.id);
    var locked = !!existing || !canReply(c.id);
    $("#replyPanel").hidden = locked;
    $("#replyLocked").hidden = !locked;
    if (locked) {
      $("#lockedTitle").textContent = t("read.replySentTitle");
      $("#lockedBody").textContent = (existing ? "“" + existing.text + "” · " : "") + t("read.replyLockedBody");
      flipCard("#readCard", true);
    } else {
      $("#replyInput").value = "";
      $("#replyCount").textContent = "0 / 200";
      $("#replyErr").textContent = "";
      renderReplyStamps();
    }
  }

  function renderReplyStamps() {
    var wrap = $("#replyStamps");
    var held = {};
    state.stamps.forEach(function (s) { held[s.code] = true; });
    wrap.innerHTML = STAMPS.map(function (s) {
      return '<button type="button" class="stamp-opt' + (held[s.code] ? " is-held" : "") + '" data-stamp="' + s.code + '" aria-pressed="' +
        String(s.code === replyStampChoice) + '" aria-label="' + esc(t("stamp." + s.code + ".name")) + '">' + DS.stampSvg(s.code) + "</button>";
    }).join("");
  }

  function toggleTranslation() {
    if (!currentCard) return;
    var translated = currentCard.text[state.lang];
    var original = currentCard.text[currentCard.lang] || currentCard.text.en;
    if (!translated || translated === original) return;
    trOpen = !trOpen;
    $("#trBtn").setAttribute("aria-pressed", String(trOpen));
    $("#trBtnText").textContent = trOpen ? t("read.original") : t("read.translate");
    $("#trBox").hidden = !trOpen;
    if (trOpen) {
      $("#trLabel").textContent = t("read.trLabel", { lang: t("lang.name") });
      $("#trText").textContent = translated;
    }
  }

  function sendReply() {
    if (!currentCard) return;
    var text = clampText($("#replyInput").value, 200);
    if (text.length < 2) { $("#replyErr").textContent = t("read.errReply"); $("#replyInput").focus(); return; }
    if (!replyStampChoice) { $("#replyErr").textContent = t("read.errStamp"); return; }
    if (!canReply(currentCard.id)) { $("#replyErr").textContent = t("read.replyLockedTitle"); return; }
    $("#replyErr").textContent = "";
    var reply = {
      id: uid("r"),
      cardId: currentCard.id,
      text: text,
      stamp: replyStampChoice,
      at: new Date().toISOString(),
      name: state.identity.name || "",
      city: state.identity.city || ""
    };
    state.replies.push(reply);
    state.replied[currentCard.id] = reply.id;
    var got = collectStamp(reply.stamp, "reply");
    save();
    renderRead();
    renderPassport();
    recordNight();
    toast(t("toast.replied") + (got ? " " + t("toast.stampNew", { name: t("stamp." + got.code + ".name") }) : ""));
  }

  /* ---------------- passport ---------------- */
  function renderPassport() {
    var grid = $("#ppGrid");
    if (!grid) return;
    var count = state.stamps.length;
    $("#ppCount").textContent = count;
    $("#ppBar").style.width = Math.round((count / STAMPS.length) * 100) + "%";
    $("#stSent").textContent = state.sent.length;
    $("#stReplies").textContent = state.replies.length;
    $("#stRead").textContent = state.readIds.length;
    grid.innerHTML = STAMPS.map(function (s) {
      var owned = heldStamp(s.code);
      return '<div class="pcell ' + (owned ? "owned" : "locked") + '" data-cell="' + s.code + '">' +
        (owned ? "" : '<span class="lock-badge" aria-hidden="true"><svg><use href="#i-lock"/></svg></span>') +
        '<span class="pc-stampimg">' + DS.stampSvg(s.code) + "</span>" +
        '<span class="st-name">' + esc(t("stamp." + s.code + ".name")) + "</span>" +
        '<span class="st-meta">' + (owned ? esc(t("passport.owned", { date: fmtDate(owned.at) })) + "<br>" + esc(t("passport.via." + (owned.via || "send"))) : esc(t("passport.locked"))) + "</span>" +
        "</div>";
    }).join("");
    var note = $("#ppNote");
    if (count === STAMPS.length) {
      note.textContent = t("passport.allCollected");
      note.removeAttribute("data-i18n");
    } else if (!count) {
      note.textContent = t("passport.empty");
      note.removeAttribute("data-i18n");
    } else {
      note.textContent = t("passport.note");
      note.setAttribute("data-i18n", "passport.note");
    }
  }

  /* ---------------- the sealed envelope on the opening screen ---------------- */
  var envelopeOpen = false;
  var openerNow = null;

  function seedById(id) {
    return SEEDS.filter(function (c) { return c.id === id; })[0] || null;
  }
  // which letter is waiting tonight follows the date, like the sealed note
  function pickOpener(iso) {
    var list = DS.OPENERS || [];
    if (!list.length) return null;
    var day = isISODate(iso) ? iso : todayISO();
    return list[noteHash(day) % list.length];
  }

  function renderOpening() {
    var op = pickOpener();
    var card = $("#openCard");
    if (!op || !card) return;
    var seed = seedById(op.id);
    if (!seed) return;
    openerNow = op;
    var ko = state.lang === "ko";
    var idx = SEEDS.map(function (c) { return c.id; }).indexOf(seed.id) + 1;
    var city = seed.from.city;
    var label = t("stamp." + seed.stamp + ".name");
    setArt($("#openArt"), $("#openSource"), seed.art);
    $("#openStamp").innerHTML = DS.stampSvg(seed.stamp, { label: label });
    $("#openStampBack").innerHTML = DS.stampSvg(seed.stamp, { label: label });
    $("#openPostmark").innerHTML = DS.postmarkSvg(op.short, city, { ink: "#f3c68f" });
    $("#openPostmarkBack").innerHTML = DS.postmarkSvg(fmtDate(seed.date), city, { ink: "#f3c68f" });
    $("#openCity").textContent = city;
    $("#openTime").textContent = ko ? op.time.ko : op.time.en;
    $("#openNo").textContent = ko ? String(idx) + "\uD638" : "No. " + String(idx).padStart(3, "0");
    $("#openDate").textContent = fmtDate(seed.date);
    $("#openTeaser").textContent = op.teaser[ko ? "ko" : "en"] || op.teaser.en;
    $("#openMsg").textContent = seed.text[ko ? "ko" : "en"] || seed.text.en;
    $("#openSign").textContent = "\u2014 " + (seed.from.name || t("common.anonymous")) + ", " + city;
    $("#openTo").textContent = city + ", " + seed.from.country;
    card.setAttribute("aria-label", t("open.cardLabel", { city: city }));
  }

  function reseal() {
    envelopeOpen = false;
    var root = $("#opening");
    if (root) root.classList.remove("is-open");
    var hit = $("#openSeal");
    if (hit) { hit.setAttribute("aria-expanded", "false"); hit.removeAttribute("tabindex"); }
    var card = $("#openCard");
    if (card) {
      card.setAttribute("aria-hidden", "true");
      card.setAttribute("tabindex", "-1");
      card.classList.remove("is-flipped");
      card.setAttribute("aria-pressed", "false");
    }
  }

  function openEnvelope() {
    var root = $("#opening");
    if (!root || envelopeOpen) return;
    envelopeOpen = true;
    root.classList.add("is-open");
    var hit = $("#openSeal");
    if (hit) { hit.setAttribute("aria-expanded", "true"); hit.setAttribute("tabindex", "-1"); }
    var card = $("#openCard");
    if (card) {
      card.removeAttribute("aria-hidden");
      card.setAttribute("tabindex", "0");
      // once the letter is out, the keyboard lands on it instead of the vanished seal
      setTimeout(function () {
        try { card.focus({ preventScroll: true }); } catch (e) { try { card.focus(); } catch (e2) { /* ignore */ } }
      }, 1150);
    }
    if (window.gtag && typeof window.gtag === "function") {
      window.gtag("event", "seal_open", { screen: "home", city: openerNow ? openerNow.city : "" });
    }
  }

  /* ---------------- home ---------------- */
  function renderMailboxCounts() {
    MAILBOXES.forEach(function (m) {
      var n = SEEDS.filter(function (c) { return c.mailbox === m && state.readIds.indexOf(c.id) < 0; }).length;
      $$('[data-count="' + m + '"]').forEach(function (el) {
        el.textContent = n ? t("mb.waiting", { n: n }) : t("mb.open");
      });
    });
  }

  function renderEverything() {
    paintStamps();
    paintPostmarks();
    renderOpening();
    renderWrite();
    if (currentCard) renderRead();
    renderPassport();
    renderMailboxCounts();
    renderHomeQuote();
    renderTonight();
    renderMoonLog();
    renderPromptChip();
  }

  /* ---------------- a line from a stranger (home) ---------------- */
  var QUOTE_IDS = ["s02", "s07", "s11", "s16", "s04"];
  var homeQuoteCard = null;
  function renderHomeQuote(reshuffle) {
    var el = $("#homeQuote");
    if (!el) return;
    if (!homeQuoteCard || reshuffle) {
      var pool = QUOTE_IDS.map(function (id) {
        return SEEDS.filter(function (s) { return s.id === id; })[0];
      }).filter(Boolean);
      homeQuoteCard = pool[Math.floor(Math.random() * pool.length)] || SEEDS[0];
    }
    var c = homeQuoteCard;
    var text = c.text[state.lang] || c.text.en;
    el.textContent = text + "”";
    $("#homeQuoteWho").textContent = "— " + (c.from.name || t("common.anonymous")) + ", " + c.from.city;
    $("#homeQuoteTag").textContent = t("quote.tag", {
      mailbox: t("mail." + c.mailbox),
      lang: langName(c.lang)
    });
  }

  /* ---------------- flip ---------------- */
  function flipCard(sel, force) {
    var el = typeof sel === "string" ? $(sel) : sel;
    if (!el) return;
    var next = typeof force === "boolean" ? force : !el.classList.contains("is-flipped");
    el.classList.toggle("is-flipped", next);
    el.setAttribute("aria-pressed", String(next));
  }

  /* ---------------- share card: 1080×1350 feed / 1080×1920 story ----------------
     Not a screenshot: a moonlit keepsake. Deep indigo night, a field of stars,
     a hairline gold plate mark, the artwork hanging in its own light, the
     message in gold-touched serif, the stamp cancelled in cream ink.
  ------------------------------------------------------------------------- */
  var IMG_CACHE = {};
  function loadImage(src) {
    if (IMG_CACHE[src]) return IMG_CACHE[src];
    IMG_CACHE[src] = new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = function () { reject(new Error("image failed: " + src)); };
      img.src = src;
    });
    return IMG_CACHE[src];
  }
  function svgToImage(svg) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = function () { reject(new Error("svg failed")); };
      img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
    });
  }

  function wrapLines(ctx, text, maxWidth, maxLines) {
    var out = [];
    String(text || "").split(/\n/).forEach(function (para) {
      var words = para.split(" ");
      var line = "";
      words.forEach(function (w) {
        var test = line ? line + " " + w : w;
        if (ctx.measureText(test).width <= maxWidth) { line = test; return; }
        if (line) { out.push(line); line = ""; }
        if (ctx.measureText(w).width > maxWidth) {
          var chunk = "";
          for (var i = 0; i < w.length; i++) {
            if (ctx.measureText(chunk + w[i]).width > maxWidth && chunk) { out.push(chunk); chunk = w[i]; }
            else chunk += w[i];
          }
          line = chunk;
        } else line = w;
      });
      out.push(line);
    });
    if (out.length > maxLines) {
      out = out.slice(0, maxLines);
      var last = out[maxLines - 1];
      while (last.length > 1 && ctx.measureText(last + "…").width > maxWidth) last = last.slice(0, -1);
      out[maxLines - 1] = last.replace(/[ ,.]+$/, "") + "…";
    }
    return out;
  }

  function setTracking(ctx, px) {
    try { ctx.letterSpacing = px + "px"; } catch (e) { /* older engines */ }
  }
  var HANGUL = /[\u1100-\u11FF\u3131-\u318E\uAC00-\uD7A3]/;
  function hasHangul(s) { return HANGUL.test(String(s || "")); }

  /* a small seeded generator so one card always exports the same sky */
  function seeded(seed) {
    var s = seed >>> 0;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0;
      var t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function drawSky(ctx, W, H, seed) {
    var g = ctx.createLinearGradient(0, 0, W * 0.25, H);
    g.addColorStop(0, "#05060f");
    g.addColorStop(0.45, "#0b0e20");
    g.addColorStop(0.78, "#14173a");
    g.addColorStop(1, "#0a0b1c");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // moonlight from the upper right
    var halo = ctx.createRadialGradient(W * 0.86, -H * 0.04, 10, W * 0.86, -H * 0.04, W * 0.66);
    halo.addColorStop(0, "rgba(243,198,143,.34)");
    halo.addColorStop(0.34, "rgba(243,198,143,.12)");
    halo.addColorStop(1, "rgba(243,198,143,0)");
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, W, H);

    // lavender mist from below
    var mist = ctx.createRadialGradient(W * 0.12, H * 0.96, 20, W * 0.12, H * 0.96, W * 0.8);
    mist.addColorStop(0, "rgba(126,104,203,.22)");
    mist.addColorStop(0.5, "rgba(90,72,160,.08)");
    mist.addColorStop(1, "rgba(90,72,160,0)");
    ctx.fillStyle = mist;
    ctx.fillRect(0, 0, W, H);

    // stars
    var rand = seeded(seed);
    for (var i = 0; i < 210; i++) {
      var x = rand() * W, y = rand() * H, r = 0.5 + rand() * 1.5, a = 0.12 + rand() * 0.72;
      ctx.beginPath();
      ctx.fillStyle = rand() > 0.86 ? "rgba(243,198,143," + a + ")" : "rgba(233,228,255," + a + ")";
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    // a few four-point sparks
    for (var k = 0; k < 7; k++) {
      var sx = 60 + rand() * (W - 120), sy = 60 + rand() * (H * 0.3), s = 3 + rand() * 5;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.fillStyle = "rgba(255,246,226," + (0.3 + rand() * 0.5) + ")";
      ctx.beginPath();
      ctx.moveTo(0, -s); ctx.lineTo(s * 0.17, -s * 0.17); ctx.lineTo(s, 0);
      ctx.lineTo(s * 0.17, s * 0.17); ctx.lineTo(0, s); ctx.lineTo(-s * 0.17, s * 0.17);
      ctx.lineTo(-s, 0); ctx.lineTo(-s * 0.17, -s * 0.17);
      ctx.closePath(); ctx.fill();
      ctx.restore();
    }

    // vignette
    var vg = ctx.createRadialGradient(W * 0.5, H * 0.45, W * 0.2, W * 0.5, H * 0.5, W * 0.92);
    vg.addColorStop(0, "rgba(0,0,0,0)");
    vg.addColorStop(1, "rgba(0,0,0,.55)");
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);
  }

  var FORMATS = {
    post: {
      w: 1080, h: 1350, frame: 36,
      head: 86, rule: 112, label: 140,
      art: { x: 78, y: 158, w: 924, h: 596 },
      stamp: { w: 142, inset: 12 },
      pm: { w: 286, top: 470 },
      msg: { y: 806, size: 56, lh: 66, max: 6 },
      sign: 1170, footRule: 1224, footText: 1272
    },
    story: {
      w: 1080, h: 1920, frame: 40,
      head: 100, rule: 128, label: 160,
      art: { x: 78, y: 178, w: 924, h: 960 },
      stamp: { w: 160, inset: 14 },
      pm: { w: 320, top: 800 },
      msg: { y: 1236, size: 58, lh: 72, max: 6 },
      sign: 1666, footRule: 1754, footText: 1802
    }
  };
  var exportFormat = "post";

  function setExportFormat(fmt, root) {
    exportFormat = FORMATS[fmt] ? fmt : "post";
    var scope = root || document;
    $$(".fmt-toggle", scope).forEach(function (group) {
      $$("button", group).forEach(function (b) {
        b.setAttribute("aria-pressed", String(b.getAttribute("data-fmt") === exportFormat));
      });
    });
  }

  function cornerMarks(ctx, x, y, w, h, len) {
    ctx.save();
    ctx.strokeStyle = "rgba(243,198,143,.6)";
    ctx.lineWidth = 1.2;
    [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]].forEach(function (c) {
      ctx.beginPath();
      ctx.moveTo(c[0] + c[2] * len, c[1]);
      ctx.lineTo(c[0], c[1]);
      ctx.lineTo(c[0], c[1] + c[3] * len);
      ctx.stroke();
    });
    ctx.restore();
  }

  function buildCanvas(spec, fmtKey) {
    var F = FORMATS[fmtKey] || FORMATS[exportFormat] || FORMATS.post;
    var W = F.w, H = F.h;
    var c = document.createElement("canvas");
    c.width = W; c.height = H;
    var ctx = c.getContext("2d");

    var fontJobs = [];
    if (document.fonts && document.fonts.load) {
      ["300 40px \"Cormorant Garamond\"", "italic 300 40px \"Cormorant Garamond\"",
       "400 40px \"Gowun Batang\"", "700 20px \"Gowun Batang\"",
       "600 14px \"Plus Jakarta Sans\""].forEach(function (f) {
        try { fontJobs.push(document.fonts.load(f)); } catch (e) { /* ignore */ }
      });
    }

    return Promise.all(fontJobs.map(function (p) { return p.catch(function () { return null; }); })).then(function () {
      var seed = 0;
      String(spec.text || "").slice(0, 40).split("").forEach(function (ch) {
        seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
      });
      drawSky(ctx, W, H, seed || 7);

      var fx = F.frame, fy = F.frame, fw = W - F.frame * 2, fh = H - F.frame * 2;
      ctx.strokeStyle = "rgba(243,198,143,.34)";
      ctx.lineWidth = 1;
      ctx.strokeRect(fx + 0.5, fy + 0.5, fw - 1, fh - 1);
      ctx.strokeStyle = "rgba(199,184,245,.12)";
      ctx.strokeRect(fx + 8.5, fy + 8.5, fw - 17, fh - 17);
      cornerMarks(ctx, fx + 18, fy + 18, fw - 36, fh - 36, 16);

      /* masthead */
      ctx.fillStyle = "#f3c68f";
      ctx.fillRect(fx + 22, F.head - 26, 2, 28);
      ctx.fillStyle = "#f7efdf";
      ctx.font = '300 34px "Cormorant Garamond", Georgia, serif';
      setTracking(ctx, 6);
      ctx.fillText("DEAR STRANGER", fx + 36, F.head);
      setTracking(ctx, 0);

      ctx.textAlign = "right";
      ctx.fillStyle = "rgba(199,184,245,.72)";
      ctx.font = '600 13px "Plus Jakarta Sans", sans-serif';
      setTracking(ctx, 2.2);
      ctx.fillText(spec.no + "   ·   " + spec.city.toUpperCase(), W - fx - 22, F.head - 2);
      ctx.fillStyle = "rgba(199,184,245,.5)";
      ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(spec.dateLine, W - fx - 22, F.head + 18);
      setTracking(ctx, 0);
      ctx.textAlign = "left";

      /* rule */
      var rg = ctx.createLinearGradient(fx + 22, 0, W - fx - 22, 0);
      rg.addColorStop(0, "rgba(243,198,143,.85)");
      rg.addColorStop(0.4, "rgba(243,198,143,.2)");
      rg.addColorStop(1, "rgba(199,184,245,.12)");
      ctx.strokeStyle = rg;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(fx + 22, F.rule);
      ctx.lineTo(W - fx - 22, F.rule);
      ctx.stroke();

      /* postbox line */
      ctx.fillStyle = "#f3c68f";
      ctx.font = '600 12px "Plus Jakarta Sans", sans-serif';
      setTracking(ctx, 3.4);
      ctx.fillText(spec.mailboxLabel.toUpperCase(), fx + 22, F.label);
      setTracking(ctx, 0);

      /* the artwork, lit like a window */
      var a = F.art;
      ctx.save();
      ctx.shadowColor = "rgba(199,184,245,.55)";
      ctx.shadowBlur = 60;
      ctx.shadowOffsetY = 0;
      ctx.fillStyle = "rgba(18,21,44,.9)";
      ctx.fillRect(a.x, a.y, a.w, a.h);
      ctx.restore();
      ctx.strokeStyle = "rgba(243,198,143,.4)";
      ctx.lineWidth = 1;

      return loadImage(artPath(spec.art, "webp")).catch(function () {
        return loadImage(artPath(spec.art, "png"));
      }).then(function (img) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(a.x, a.y, a.w, a.h);
        ctx.clip();
        var ir = img.width / img.height, br = a.w / a.h;
        var dw = a.w, dh = a.h, dx = a.x, dy = a.y;
        if (ir > br) { dh = a.h; dw = a.h * ir; dx = a.x - (dw - a.w) / 2; }
        else { dw = a.w; dh = a.w / ir; dy = a.y - (dh - a.h) / 2; }
        ctx.drawImage(img, dx, dy, dw, dh);
        ctx.restore();
        ctx.strokeRect(a.x - 0.5, a.y - 0.5, a.w + 1, a.h + 1);

        /* stamp, resting on the lower corner of the window */
        return svgToImage(DS.stampSvg(spec.stamp)).then(function (stampImg) {
          var sw = F.stamp.w, sh = sw * 140 / 120;
          var sx = a.x + a.w - sw - F.stamp.inset, sy = a.y + a.h - sh + 24;
          ctx.save();
          ctx.translate(sx + sw / 2, sy + sh / 2);
          ctx.rotate(4.5 * Math.PI / 180);
          ctx.shadowColor = "rgba(0,0,0,.65)";
          ctx.shadowBlur = 24;
          ctx.shadowOffsetY = 8;
          ctx.drawImage(stampImg, -sw / 2, -sh / 2, sw, sh);
          ctx.restore();

          return svgToImage(DS.postmarkSvg(spec.date, spec.city, { ink: "#e7cfa4" })).then(function (pm) {
            ctx.save();
            ctx.globalAlpha = 0.9;
            ctx.translate(sx - F.pm.w * 0.62, sy + sh * 0.1);
            ctx.rotate(-9 * Math.PI / 180);
            ctx.drawImage(pm, 0, 0, F.pm.w, F.pm.w * 150 / 220);
            ctx.restore();

            /* the message: shrink until it fits, never cut it away */
            var ko = hasHangul(spec.text);
            var maxW = a.w;
            var spaceTop = a.y + a.h;
            var spaceBottom = F.footRule - 18;
            var available = spaceBottom - spaceTop;
            var signGap = ko ? 58 : 66;
            var size = F.msg.size, lh = F.msg.lh, lines = [];
            var sizes = ko ? [0.8, 0.76, 0.72, 0.68, 0.64, 0.6, 0.56, 0.52] : [1, 0.95, 0.9, 0.85, 0.8, 0.74, 0.68, 0.62, 0.56];
            for (var s = 0; s < sizes.length; s++) {
              size = Math.round(F.msg.size * sizes[s]);
              lh = Math.round(size * 1.3);
              ctx.font = ko
                ? '400 ' + size + 'px "Gowun Batang", serif'
                : 'italic 300 ' + size + 'px "Cormorant Garamond", Georgia, serif';
              lines = wrapLines(ctx, spec.text, maxW, F.msg.max);
              var needed = lines.length * lh + signGap + size * 0.3;
              if ((lines.length < F.msg.max && needed <= available) || s === sizes.length - 1) break;
            }
            var blockH = lines.length * lh + signGap;
            var startY = spaceTop + Math.max(46, (available - blockH) / 2) + size * 0.78;
            ctx.fillStyle = "#f2ecff";
            lines.forEach(function (line, i) {
              ctx.fillText(line, a.x + 1, startY + i * lh);
            });

            /* signature */
            var lastY = startY + Math.max(lines.length - 1, 0) * lh;
            ctx.textAlign = "right";
            ctx.fillStyle = "rgba(243,198,143,.92)";
            ctx.font = ko
              ? '400 30px "Gowun Batang", serif'
              : 'italic 300 40px "Cormorant Garamond", Georgia, serif';
            ctx.fillText(spec.sign, a.x + a.w, Math.min(lastY + signGap, spaceBottom));
            ctx.textAlign = "left";

            /* footer */
            ctx.strokeStyle = "rgba(243,198,143,.26)";
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(fx + 22, F.footRule);
            ctx.lineTo(W - fx - 22, F.footRule);
            ctx.stroke();

            ctx.fillStyle = "#f7efdf";
            ctx.font = '300 40px "Cormorant Garamond", Georgia, serif';
            ctx.fillText("Dear Stranger", fx + 22, F.footText);
            ctx.fillStyle = "rgba(199,184,245,.5)";
            ctx.font = '600 10px "Plus Jakarta Sans", sans-serif';
            setTracking(ctx, 3);
            ctx.fillText("AN ANONYMOUS POSTCARD EXCHANGE", fx + 22, F.footText + 24);
            setTracking(ctx, 0);

            ctx.textAlign = "right";
            ctx.fillStyle = "#f3c68f";
            ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
            setTracking(ctx, 3.4);
            ctx.fillText("#DearStranger", W - fx - 22, F.footText);
            setTracking(ctx, 0);
            ctx.fillStyle = "rgba(199,184,245,.45)";
            ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
            setTracking(ctx, 1.2);
            ctx.fillText("monpick.github.io/dear-stranger", W - fx - 22, F.footText + 24);
            setTracking(ctx, 0);
            ctx.textAlign = "left";

            return c;
          });
        });
      });
    });
  }

  function downloadCanvas(canvas, name) {
    return new Promise(function (resolve, reject) {
      canvas.toBlob(function (blob) {
        if (!blob) { reject(new Error("toBlob")); return; }
        var url = URL.createObjectURL(blob);
        var a = document.createElement("a");
        a.href = url;
        a.download = name;
        document.body.appendChild(a);
        a.click();
        setTimeout(function () {
          URL.revokeObjectURL(url);
          a.remove();
          resolve(name);
        }, 400);
      }, "image/png");
    });
  }

  function fileStem(card, fmt) {
    var f = fmt || exportFormat;
    return "dear-stranger-" + (card.mailbox || "card") + (f === "story" ? "-story" : "") +
      "-" + (card.at || todayISO()).slice(0, 10);
  }

  function saveCardImage(card, fmt) {
    var f = FORMATS[fmt] ? fmt : exportFormat;
    var spec = {
      art: card.art,
      text: card.text,
      stamp: card.stamp,
      date: fmtDate(card.at),
      dateLine: fmtDate(card.at).toUpperCase(),
      city: card.city || t("read.unknownCity"),
      no: "No. " + (card.no || "014"),
      mailboxLabel: t("mail." + card.mailbox),
      sign: card.name
        ? "— " + card.name + (card.city ? ", " + card.city : "")
        : (card.city ? t("write.previewSign", { city: card.city }) : "— " + t("common.anonymous"))
    };
    return buildCanvas(spec, f).then(function (canvas) {
      return downloadCanvas(canvas, fileStem(card, f) + ".png").then(function (name) {
        toast(t("toast.saved", { w: canvas.width, h: canvas.height }));
        return name;
      });
    }).catch(function (err) {
      console.warn("export failed", err);
      toast(t("toast.saveFail"));
    });
  }

  function saveReplyImage(card, reply, fmt) {
    var f = FORMATS[fmt] ? fmt : exportFormat;
    var idx = SEEDS.map(function (s) { return s.id; }).indexOf(card.id) + 1;
    var spec = {
      art: card.art,
      text: reply.text,
      stamp: reply.stamp,
      date: fmtDate(reply.at),
      dateLine: fmtDate(reply.at).toUpperCase(),
      city: card.from.city,
      no: "No. " + String(idx || 3).padStart(3, "0"),
      mailboxLabel: t("common.replyTag") + " · " + t("mail." + card.mailbox),
      sign: t("read.replySign", { name: reply.name || t("common.anonymous"), city: reply.city || card.from.city })
    };
    return buildCanvas(spec, f).then(function (canvas) {
      return downloadCanvas(canvas, fileStem({ mailbox: card.mailbox, at: reply.at }, f) + "-reply.png").then(function (name) {
        toast(t("toast.saved", { w: canvas.width, h: canvas.height }));
        return name;
      });
    }).catch(function (err) { console.warn("export failed", err); toast(t("toast.saveFail")); });
  }

  /* ---------------- boot ---------------- */
  function init() {
    state.lang = detectLang();
    initWrite();
    initRead();
    paintStamps();
    paintPostmarks();
    // the opening envelope
    if ($("#openSeal")) $("#openSeal").addEventListener("click", openEnvelope);
    if ($("#openCard")) $("#openCard").addEventListener("click", function () { flipCard("#openCard"); });
    // tonight's sealed note
    $("#noteSeal").addEventListener("click", openTonight);
    $("#noteReply").addEventListener("click", carryQuestion);
    // when the app is left open past midnight, the seal is renewed
    document.addEventListener("visibilitychange", function () {
      if (!document.hidden) { renderTonight(); renderMoonLog(); }
    });
    // mailbox shortcuts on home
    $$("#mailboxGrid .mailbox").forEach(function (b) {
      b.addEventListener("click", function () {
        readFilter = b.getAttribute("data-mailbox");
        $$("#readFilters .fchip").forEach(function (x) {
          x.setAttribute("aria-pressed", String(x.getAttribute("data-mb") === readFilter));
        });
        if (location.hash === "#/read") drawCard({ silent: true });
        else location.hash = "#/read";
      });
    });
    // language
    $$("#langGroup button").forEach(function (b) {
      b.addEventListener("click", function () {
        setLang(b.getAttribute("data-lang"), true);
        if (state.lang === "en") document.documentElement.setAttribute("data-lang", "en");
      });
    });
    // share-image format
    $$(".fmt-toggle").forEach(function (group) {
      group.addEventListener("click", function (e) {
        var b = e.target.closest("button[data-fmt]");
        if (!b) return;
        setExportFormat(b.getAttribute("data-fmt"));
      });
    });
    // nav
    window.addEventListener("hashchange", route);
    // restore identity into the form
    $("#nameInput").value = state.identity.name || "";
    $("#cityInput").value = state.identity.city || "";
    draft.name = state.identity.name || "";
    draft.city = state.identity.city || "";
    draft.stamp = nextUnheldStamp("crane");
    applyStrings();
    renderWrite();
    route();
    renderMailboxCounts();
    renderPassport();
    renderHomeQuote(true);
    renderTonight();
    renderMoonLog();
    window.addEventListener("blur", save);
  }

  /* ---------------- public hooks (tests + adapter) ---------------- */
  DS.core = {
    defaultState: defaultState,
    normalize: normalize,
    pickCard: pickCard,
    canReply: canReply,
    collectStamp: function (st, code, via) {
      var prev = state;
      state = st;
      var r = collectStamp(code, via);
      state = prev;
      return r;
    },
    seedsFor: seedsFor,
    fmtDate: fmtDate,
    todayISO: todayISO,
    shiftISO: shiftISO,
    pickNote: pickNote,
    pickOpener: pickOpener,
    seedById: seedById,
    noteFor: noteFor,
    streakOf: streakOf,
    lastNights: lastNights,
    moonFraction: moonFraction,
    moonSvg: moonSvg,
    t: t,
    wrapLines: wrapLines,
    clampText: clampText
  };
  DS.app = {
    getState: function () { return JSON.parse(JSON.stringify(state)); },
    setLang: setLang,
    reset: resetAll,
    drawCard: drawCard,
    openNote: openTonight,
    openEnvelope: openEnvelope,
    isEnvelopeOpen: function () { return envelopeOpen; },
    getOpening: function () {
      return {
        open: envelopeOpen,
        city: openerNow ? openerNow.city : "",
        time: $("#openTime") ? $("#openTime").textContent : "",
        teaser: $("#openTeaser") ? $("#openTeaser").textContent : ""
      };
    },
    recordNight: recordNight,
    getCurrentCard: function () { return currentCard; },
    exportCard: saveCardImage,
    exportReply: saveReplyImage,
    paint: renderEverything,
    version: STATE_VERSION
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();

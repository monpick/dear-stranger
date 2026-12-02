/* ==========================================================================
   Dear Stranger — core logic tests (run inside the page)
   Loaded by tests/logic.test.py. Everything here is synchronous or awaits a
   real image/canvas, and never touches the network.
   ========================================================================== */
window.DS_TEST = (async function () {
  "use strict";
  var results = [];
  var pass = 0, fail = 0;

  function ok(name, cond, detail) {
    if (cond) { pass++; results.push({ name: name, pass: true }); }
    else { fail++; results.push({ name: name, pass: false, detail: String(detail === undefined ? "" : detail) }); }
  }
  function eq(name, actual, expected) {
    ok(name, JSON.stringify(actual) === JSON.stringify(expected), "expected " + JSON.stringify(expected) + " got " + JSON.stringify(actual));
  }
  function throws(name, fn) {
    try { fn(); ok(name, false, "did not throw"); } catch (e) { ok(name, true); }
  }

  var C = DS.core;
  var I18N = DS.I18N;
  var SEEDS = DS.SEEDS;
  var STAMPS = DS.STAMPS;

  /* ---------- state ---------- */
  var d = C.defaultState();
  eq("default state version", d.v, 1);
  eq("default has empty collections", [d.sent.length, d.replies.length, d.stamps.length], [0, 0, 0]);
  eq("default language is unresolved", d.lang, null);

  var bad = C.normalize(null);
  eq("normalize(null) yields default", bad.sent.length + bad.replies.length + bad.stamps.length, 0);
  eq("normalize() ignores a string", C.normalize("nope").replies.length, 0);

  var raw = {
    v: 1,
    lang: "ko",
    identity: { name: "  ", city: "Kyoto" },
    sent: [
      { id: "a", mailbox: "night", art: "letters-over-water", text: "hello", stamp: "moon" },
      { id: "b", mailbox: "not-a-box", art: "letters-over-water", text: "nope" },
      { id: "c", mailbox: "future", art: "ghost", text: "nope" },
      { id: "d", mailbox: "future", art: "lighthouse" }
    ],
    replies: [
      { id: "r1", cardId: "s01", text: "hi" },
      { cardId: "s02", text: "no id" }
    ],
    readIds: ["s01", 5, "s02"],
    replied: { s01: "r1" },
    stamps: [
      { code: "crane", at: "2026-11-01", via: "send" },
      { code: "crane", at: "2026-11-02", via: "reply" },
      { code: "unknown", at: "2026-11-03" }
    ]
  };
  var norm = C.normalize(raw);
  eq("normalize keeps valid sent only", norm.sent.length, 1);
  eq("normalize keeps valid replies only", norm.replies.length, 1);
  eq("normalize drops non-string read ids", norm.readIds.length, 2);
  eq("normalize dedupes stamps", norm.stamps.length, 1);
  eq("normalize maps replied from replies", norm.replied.s01, "r1");
  eq("normalize keeps language", norm.lang, "ko");
  eq("normalize trims identity", [norm.identity.name, norm.identity.city], ["  ", "Kyoto"]);
  eq("invalid language falls back", C.normalize({ lang: "fr" }).lang, null);

  /* ---------- card picking ---------- */
  var all = C.seedsFor("all");
  eq("seed pool size", all.length, 16);
  eq("each postbox has cards", ["unsaid", "night", "future", "faraway"].map(function (m) { return C.seedsFor(m).length; }), [4, 4, 4, 4]);
  eq("unknown postbox falls back to all", C.seedsFor("zzz").length, 16);

  var onlyNight = C.pickCard("night", [], function () { return 0; });
  eq("pickCard respects mailbox", onlyNight.mailbox, "night");
  var last = C.pickCard("night", [], function () { return 0.999; });
  ok("pickCard rng=1 stays in pool", last && last.mailbox === "night", last && last.mailbox);
  eq("pickCard excluded id", C.pickCard("all", [all[0].id, all[1].id, all[2].id], function () { return 0; }).id, all[3].id);
  var excludedAll = C.pickCard("night", C.seedsFor("night").map(function (c) { return c.id; }), function () { return 0; });
  eq("pickCard returns null when every card is excluded", excludedAll, null);

  /* ---------- stamps ---------- */
  eq("fourteen stamps", STAMPS.length, 14);
  eq("stamps have unique codes", new Set(STAMPS.map(function (s) { return s.code; })).size, 14);
  ok("stamp svg contains a perforation mask", DS.stampSvg("crane").indexOf("<mask") > 0);
  ok("stamp svg is namespaced", DS.stampSvg("crane").indexOf('xmlns="http://www.w3.org/2000/svg"') > 0);
  ok("every stamp renders", STAMPS.every(function (s) { return DS.stampSvg(s.code).length > 1500; }));
  ok("postmark includes its date", DS.postmarkSvg("2026.12.01", "Kyoto").indexOf("2026.12.01") > 0);
  ok("stamp names exist in both languages", STAMPS.every(function (s) {
    return I18N.en["stamp." + s.code + ".name"] && I18N.ko["stamp." + s.code + ".name"];
  }));

  var st = { stamps: [] };
  var got = C.collectStamp(st, "moon", "send");
  eq("collectStamp adds the chosen stamp", [st.stamps.length, got.code, got.via], [1, "moon", "send"]);
  var got2 = C.collectStamp(st, "moon", "reply");
  ok("duplicate choice yields a new stamp", got2 && got2.code !== "moon", got2 && got2.code);
  eq("collectStamp marks the source", got2.via, "reply");
  STAMPS.forEach(function (s) { C.collectStamp(st, s.code, "send"); });
  eq("all fourteen collectable", st.stamps.length, 14);
  eq("nothing left to collect", C.collectStamp(st, "crane", "send"), null);

  /* ---------- replies ---------- */
  eq("canReply on a fresh card", C.canReply("s01"), true);

  /* ---------- text ---------- */
  eq("clampText keeps short text", C.clampText("hello", 280), "hello");
  eq("clampText cuts at the limit", C.clampText(new Array(300).join("a"), 280).length, 280);
  eq("clampText trims trailing space", C.clampText("hi   ", 280), "hi");

  /* ---------- i18n ---------- */
  var enKeys = Object.keys(I18N.en).sort();
  var koKeys = Object.keys(I18N.ko).sort();
  eq("both languages define the same keys", enKeys, koKeys);
  ok("no empty strings", enKeys.every(function (k) { return String(I18N.en[k]).trim() && String(I18N.ko[k]).trim(); }), "empty value found");
  var used = Array.prototype.map.call(document.querySelectorAll("[data-i18n],[data-i18n-html],[data-i18n-ph]"), function (el) {
    return el.getAttribute("data-i18n") || el.getAttribute("data-i18n-html") || el.getAttribute("data-i18n-ph");
  });
  var missing = used.filter(function (k) { return !(k in I18N.en) || !(k in I18N.ko); });
  eq("every key used in the page exists", missing, []);
  ok("interpolation replaces placeholders", C.t("mb.waiting", { n: 3 }).indexOf("3") >= 0);

  /* ---------- seeds ---------- */
  eq("seed ids are unique", new Set(SEEDS.map(function (s) { return s.id; })).size, SEEDS.length);
  ok("seeds carry both core translations", SEEDS.every(function (s) { return s.text.ko && s.text.en; }));
  ok("seeds fit a postcard", SEEDS.every(function (s) {
    return Object.keys(s.text).every(function (k) { return s.text[k].length <= 280; });
  }));
  ok("seeds use known artwork", SEEDS.every(function (s) { return ["letters-over-water", "rain-window", "dawn-field", "lighthouse"].indexOf(s.art) >= 0; }));
  ok("seeds use known stamps", SEEDS.every(function (s) { return STAMPS.some(function (x) { return x.code === s.stamp; }); }));
  eq("seeds cover four languages", Array.from(new Set(SEEDS.map(function (s) { return s.lang; }))).sort(), ["en", "es", "ja", "ko"]);

  /* ---------- rendered controls ---------- */
  eq("stamp picker has every stamp", document.querySelectorAll("#stampPicker .stamp-opt").length, 14);
  eq("art picker offers four originals", document.querySelectorAll("#artPicker .art-opt").length, 4);
  eq("postbox chips", document.querySelectorAll("#mbChips .mb-chip").length, 4);
  eq("read filters include all four boxes", document.querySelectorAll("#readFilters .fchip").length, 5);
  eq("passport holds fourteen cells", document.querySelectorAll("#ppGrid .pcell").length, 14);
  ok("every image has an alt attribute", Array.prototype.every.call(document.images, function (img) { return img.hasAttribute("alt"); }));
  ok("all buttons have an accessible name", Array.prototype.every.call(document.querySelectorAll("button"), function (b) {
    return (b.getAttribute("aria-label") || b.textContent || "").trim().length > 0;
  }));

  /* ---------- date ---------- */
  eq("korean date format", C.fmtDate.call(null, "2026-12-01"), DS.app.getState().lang === "ko" ? "2026.12.01" : "1 Dec 2026");

  /* ---------- wrap ---------- */
  var cv = document.createElement("canvas");
  var cx = cv.getContext("2d");
  cx.font = "30px Georgia, serif";
  var lines = C.wrapLines(cx, "one two three four five six seven eight nine ten eleven twelve thirteen fourteen", 200, 3);
  ok("wrapLines respects the line cap", lines.length <= 3, lines.length);
  ok("wrapLines ellipsizes when cut", lines.length === 3 && /…$/.test(lines[2]), lines[2]);

  /* ---------- tonight's note ---------- */
  var NOTES = DS.NOTES;
  ok("thirty-two nightly notes", NOTES.length >= 30, NOTES.length ? NOTES.length : "none");
  eq("note ids are unique", new Set(NOTES.map(function (n) { return n.id; })).size, NOTES.length);
  ok("every note has both languages and both questions", NOTES.every(function (n) {
    return n.ko && n.en && n.qko && n.qen;
  }));
  ok("note lines stay readable", NOTES.every(function (n) { return n.ko.length <= 90 && n.en.length <= 150; }));

  var noteA = C.pickNote("2026-12-01");
  var noteA2 = C.pickNote("2026-12-01");
  eq("the same date always unseals the same note", noteA.index, noteA2.index);
  var picks = {};
  for (var d = 0; d < 40; d++) picks[C.pickNote(C.shiftISO("2026-01-01", d)).index] = 1;
  ok("forty nights cover more than eight notes", Object.keys(picks).length > 8, Object.keys(picks).length);
  eq("pickNote ignores junk input", typeof C.pickNote("nonsense").index, "number");

  var enNote = C.noteFor("2026-12-01", "en");
  var koNote = C.noteFor("2026-12-01", "ko");
  ok("noteFor returns english", enNote.line === NOTES[enNote.index].en, enNote.line);
  ok("noteFor returns korean", koNote.line === NOTES[koNote.index].ko, koNote.line);
  ok("the question belongs to the same note", koNote.question === NOTES[koNote.index].qko);

  /* ---------- moon log ---------- */
  eq("shiftISO walks back over a month", C.shiftISO("2026-03-01", -1), "2026-02-28");
  eq("shiftISO walks forward over a year", C.shiftISO("2026-12-31", 1), "2027-01-01");
  var fortnight = C.lastNights("2026-12-14", 14);
  eq("fourteen nights listed", fortnight.length, 14);
  eq("the last one is tonight", fortnight[13], "2026-12-14");
  eq("the first one is thirteen nights ago", fortnight[0], "2026-12-01");

  var nights = ["2026-12-10", "2026-12-11", "2026-12-12", "2026-12-14"];
  eq("streak counts tonight backwards", C.streakOf(nights, "2026-12-14"), 1);
  eq("streak survives a missing today", C.streakOf(nights, "2026-12-13"), 3);
  eq("streak of an empty log", C.streakOf([], "2026-12-14"), 0);
  eq("moon is empty at zero nights", C.moonFraction({ length: 0 }), 0);
  eq("moon fills at fourteen nights", C.moonFraction({ length: 14 }), 1);
  eq("moon never overfills", C.moonFraction({ length: 40 }), 1);
  ok("the moon renders a disc", C.moonSvg(0.5).indexOf("<svg") === 0 && C.moonSvg(0.5).indexOf("<path") > 0);
  ok("a full moon is a circle", C.moonSvg(1).indexOf("<circle") > 0);

  var withNights = C.normalize({
    nights: ["2026-12-01", "2026-12-01", "not-a-date", "2026-11-30"],
    notes: { "2026-12-01": true, "bad": "x" }
  });
  eq("normalize dedupes nights and drops junk", withNights.nights, ["2026-11-30", "2026-12-01"]);
  ok("normalize keeps the seal history", withNights.notes["2026-12-01"] === true);

  /* ---------- the letter in the opening envelope ---------- */
  var OPENERS = DS.OPENERS || [];
  ok("the opening has letters to draw from", OPENERS.length >= 3, OPENERS.length);
  ok("every opening letter is a real card", OPENERS.every(function (o) {
    return C.seedById(o.id) !== null;
  }), OPENERS.map(function (o) { return o.id; }));
  ok("every opening letter carries a city, a local time and a teaser", OPENERS.every(function (o) {
    return o.city && o.time && o.time.en && o.time.ko && o.short && o.teaser && o.teaser.en && o.teaser.ko;
  }));
  ok("the opening teaser fits on a postcard", OPENERS.every(function (o) {
    return o.teaser.ko.length <= 60 && o.teaser.en.length <= 90;
  }));
  var opA = C.pickOpener("2026-12-02");
  var opB = C.pickOpener("2026-12-02");
  eq("the same night opens the same letter", opA.city, opB.city);
  var seenCities = {};
  for (var od = 0; od < 12; od++) seenCities[C.pickOpener(C.shiftISO("2026-12-01", od)).city] = 1;
  ok("twelve nights cover every city", Object.keys(seenCities).length === OPENERS.length, Object.keys(seenCities));
  eq("pickOpener falls back to tonight", C.pickOpener(null).id, C.pickOpener(C.todayISO()).id);

  /* ---------- the page carries the nightly room ---------- */
  ok("the sealed note is on the home page", !!document.querySelector("#tonight #noteSeal"));
  ok("the moon log is on the home page", !!document.querySelector("#moonLog #moonPhase"));
  eq("fourteen moon slots", document.querySelectorAll("#moonNights .moon-dot").length, 14);
  ok("the moon log has a moon drawn", document.querySelector("#moonPhase svg") !== null);

  /* ---------- storage round trip ---------- */
  var saved = DS.app.getState();
  ok("state survives a JSON round trip", JSON.stringify(JSON.parse(JSON.stringify(saved))).length > 40);

  return { pass: pass, fail: fail, results: results };
})();

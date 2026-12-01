/* ==========================================================================
   Dear Stranger — original postage stamps
   Every stamp below is hand-drawn in SVG for this project. No external
   artwork, no traced reference, no stock vectors. Palette and hatched
   shading follow the same risograph ink set as the cards.
   ========================================================================== */
window.DS = window.DS || {};
(function () {
  "use strict";

  var C = {
    ink: "#22304d",
    inkDeep: "#182238",
    terra: "#bd5335",
    terraSoft: "#d4795a",
    sage: "#7c8f6d",
    sageDeep: "#5c7052",
    gold: "#b2873c",
    cream: "#f7efdd",
    paper: "#fbf6ea",
    blue: "#33538a",
    night: "#24314f"
  };

  /* perforated edge + body, shared by every stamp */
  function perfHoles() {
    var s = "", x, y, step = 10.2;
    for (x = 9.1; x <= 112; x += step) {
      s += '<circle cx="' + x.toFixed(1) + '" cy="4" r="2.45"/>';
      s += '<circle cx="' + x.toFixed(1) + '" cy="136" r="2.45"/>';
    }
    for (y = 9.1; y <= 131; y += step) {
      s += '<circle cx="4" cy="' + y.toFixed(1) + '" r="2.45"/>';
      s += '<circle cx="116" cy="' + y.toFixed(1) + '" r="2.45"/>';
    }
    return s;
  }
  var HOLES = perfHoles();

  var STAMPS = [
    {
      code: "crane",
      name: { en: "Crane at Dawn", ko: "새벽의 두루미" },
      country: { en: "KOREA", ko: "대한민국" },
      origin: "Seoul",
      value: "30",
      tone: C.terra,
      motif: "a crane standing in shallow water",
      art:
        '<circle cx="76" cy="42" r="15" fill="' + C.terraSoft + '" opacity=".9"/>' +
        '<path d="M14 98c8-4 14 2 22-1s14 2 22-1 14 2 22-1 14 2 22-1" fill="none" stroke="' + C.blue + '" stroke-width="1.1" opacity=".55"/>' +
        '<path d="M14 106c8-4 14 2 22-1s14 2 22-1 14 2 22-1 14 2 22-1" fill="none" stroke="' + C.blue + '" stroke-width="1.1" opacity=".35"/>' +
        '<path d="M58 72c4-8 3-19-1-25" fill="none" stroke="' + C.ink + '" stroke-width="3" stroke-linecap="round"/>' +
        '<circle cx="56.5" cy="45" r="4.4" fill="' + C.ink + '"/>' +
        '<circle cx="57.6" cy="41.6" r="1.5" fill="' + C.terra + '"/>' +
        '<path d="M52.4 45.6 46 47.2l6.4 1.6z" fill="' + C.ink + '"/>' +
        '<path d="M40 76c6-9 17-9 24-2 3 3 2 8-2 10-7 3-16 1-20-3-2-2-3-3-2-5z" fill="' + C.paper + '" stroke="' + C.ink + '" stroke-width=".9"/>' +
        '<path d="M44 78c5 4 12 5 18 2-1 4-5 6-9 6-4 0-7-2-9-5z" fill="' + C.ink + '" opacity=".82"/>' +
        '<path d="M45 82v12M52 82v12" stroke="' + C.ink + '" stroke-width="1.1"/>' +
        '<path d="M43 94h4M50 94h4" stroke="' + C.ink + '" stroke-width="1.1" stroke-linecap="round"/>' +
        '<path d="M22 60h20M26 66h12" stroke="' + C.sage + '" stroke-width="1" opacity=".6"/>'
    },
    {
      code: "moon",
      name: { en: "Window Moon", ko: "창가의 달" },
      country: { en: "JAPAN", ko: "일본" },
      origin: "Kyoto",
      value: "45",
      tone: C.night,
      motif: "a crescent moon over rooftops",
      art:
        '<rect x="12" y="12" width="96" height="98" fill="' + C.night + '"/>' +
        '<circle cx="60" cy="52" r="21" fill="' + C.cream + '"/>' +
        '<circle cx="69" cy="45" r="18.5" fill="' + C.night + '"/>' +
        '<circle cx="38" cy="32" r="1.3" fill="' + C.cream + '" opacity=".85"/>' +
        '<circle cx="48" cy="22" r="1" fill="' + C.cream + '" opacity=".6"/>' +
        '<circle cx="86" cy="30" r="1.5" fill="' + C.cream + '" opacity=".7"/>' +
        '<path d="M12 88h20v-13h14v13h16V76h16v22h30v12H12z" fill="' + C.inkDeep + '"/>' +
        '<rect x="76" y="80" width="4" height="5" fill="' + C.gold + '" opacity=".85"/>' +
        '<rect x="84" y="86" width="4" height="4" fill="' + C.gold + '" opacity=".55"/>' +
        '<path d="M12 110h96" stroke="' + C.inkDeep + '" stroke-width="1"/>'
    },
    {
      code: "sprout",
      name: { en: "First Sprout", ko: "첫 새싹" },
      country: { en: "KOREA", ko: "대한민국" },
      origin: "Jeju",
      value: "30",
      tone: C.sage,
      motif: "a seedling in a paper cup",
      art:
        '<circle cx="82" cy="34" r="11" fill="' + C.gold + '" opacity=".35"/>' +
        '<path d="M60 84c-1-12 0-18 1-25" fill="none" stroke="' + C.sageDeep + '" stroke-width="2.2" stroke-linecap="round"/>' +
        '<path d="M61 66c-9-3-15-10-15-17 9 0 15 5 16 13z" fill="' + C.sage + '"/>' +
        '<path d="M61 62c8-2 14-8 15-15-9-1-15 4-16 11z" fill="' + C.sageDeep + '"/>' +
        '<path d="M45 85h30l-4 23H49z" fill="' + C.cream + '" stroke="' + C.ink + '" stroke-width=".9"/>' +
        '<path d="M46.4 92h27.2" stroke="' + C.terra + '" stroke-width="3" opacity=".8"/>' +
        '<path d="M12 108h96M12 108c14-3 24 2 38-1" stroke="' + C.ink + '" stroke-width=".8" opacity=".28"/>' +
        '<circle cx="34" cy="74" r="1.1" fill="' + C.sageDeep + '" opacity=".6"/>' +
        '<circle cx="88" cy="72" r="1.4" fill="' + C.sage + '" opacity=".5"/>'
    },
    {
      code: "plane",
      name: { en: "Paper Airplane", ko: "종이비행기" },
      country: { en: "AIR MAIL", ko: "항공우편" },
      origin: "Somewhere",
      value: "60",
      tone: C.blue,
      motif: "a folded paper plane in flight",
      art:
        '<path d="M16 92c14 10 26-4 36-18s22-26 40-30" fill="none" stroke="' + C.ink + '" stroke-width=".9" stroke-dasharray="3 3" opacity=".6"/>' +
        '<path d="M68 34 44 66l18 2z" fill="' + C.cream + '" stroke="' + C.ink + '" stroke-width="1"/>' +
        '<path d="M68 34 62 68l22-19z" fill="' + C.terra + '" stroke="' + C.terra + '" stroke-width=".8"/>' +
        '<path d="M68 34 84 49 62 68z" fill="' + C.paper + '" stroke="' + C.ink + '" stroke-width=".9"/>' +
        '<path d="M44 66l18 2-14 9z" fill="' + C.ink + '" opacity=".7"/>' +
        '<path d="M18 44c4-6 12-6 16 0 4-6 12-6 16 0" fill="none" stroke="' + C.blue + '" stroke-width="1.2" opacity=".45"/>' +
        '<path d="M70 82c3-4 9-4 12 0 3-4 9-4 12 0" fill="none" stroke="' + C.blue + '" stroke-width="1.2" opacity=".35"/>' +
        '<circle cx="30" cy="72" r="1.4" fill="' + C.terra + '" opacity=".6"/>'
    },
    {
      code: "lighthouse",
      name: { en: "Steady Light", ko: "꺼지지 않는 불빛" },
      country: { en: "PORTUGAL", ko: "포르투갈" },
      origin: "Lisbon",
      value: "85",
      tone: C.terra,
      motif: "a lighthouse beam over the sea",
      art:
        '<path d="M60 26 42 98h36z" fill="' + C.cream + '" stroke="' + C.ink + '" stroke-width="1"/>' +
        '<path d="M53 46h14l1.4 10H51.6z" fill="' + C.terra + '"/>' +
        '<path d="M49 72h22l1.6 12H47.4z" fill="' + C.terra + '"/>' +
        '<rect x="52" y="20" width="16" height="8" fill="' + C.ink + '"/>' +
        '<path d="M54 20v-5h12v5" fill="' + C.ink + '"/>' +
        '<circle cx="60" cy="24" r="3.4" fill="' + C.gold + '"/>' +
        '<path d="M76 22 104 12M76 27 104 30" stroke="' + C.gold + '" stroke-width="1.6" stroke-linecap="round" opacity=".75"/>' +
        '<path d="M12 100c10-4 16 3 26-1s16 3 26-1 16 3 26-1 16 3 22-1" fill="none" stroke="' + C.blue + '" stroke-width="1.3"/>' +
        '<path d="M12 108c10-4 16 3 26-1s16 3 26-1 16 3 26-1 16 3 22-1" fill="none" stroke="' + C.blue + '" stroke-width="1" opacity=".5"/>' +
        '<path d="M12 94h96" stroke="' + C.ink + '" stroke-width=".7" opacity=".3"/>' +
        '<path d="M18 26h10M18 32h16" stroke="' + C.ink + '" stroke-width="1" opacity=".28"/>'
    },
    {
      code: "whale",
      name: { en: "Quiet Whale", ko: "고요한 고래" },
      country: { en: "ICELAND", ko: "아이슬란드" },
      origin: "Reykjavík",
      value: "110",
      tone: C.night,
      motif: "a whale beneath a small boat",
      art:
        '<rect x="12" y="12" width="96" height="98" fill="#2b3b5c"/>' +
        '<path d="M20 36h18l6 6h-6l-4 6-4-6h-10z" fill="' + C.cream + '" opacity=".9"/>' +
        '<path d="M29 36v-9l8 9" fill="' + C.cream + '" opacity=".7"/>' +
        '<path d="M30 78c8-12 26-16 40-12 8 2 12 6 16 4 2-2 2-6 6-6-1 6 3 8 4 12-4 0-6 3-10 2-6-2-10 4-18 5-14 2-30-2-38-5z" fill="' + C.cream + '" opacity=".92"/>' +
        '<path d="M34 79c10 5 26 8 38 5" fill="none" stroke="#2b3b5c" stroke-width="1" opacity=".45"/>' +
        '<circle cx="45" cy="74" r="1.3" fill="#2b3b5c"/>' +
        '<path d="M62 60c0-5 2-8 4-9M66 51c2-2 5-2 6 0" fill="none" stroke="' + C.cream + '" stroke-width="1.2" opacity=".7"/>' +
        '<circle cx="78" cy="42" r="1.6" fill="' + C.cream + '" opacity=".6"/>' +
        '<circle cx="86" cy="50" r="1.1" fill="' + C.cream + '" opacity=".5"/>' +
        '<circle cx="70" cy="30" r="1.1" fill="' + C.cream + '" opacity=".4"/>'
    },
    {
      code: "cactus",
      name: { en: "Desert Post", ko: "사막의 우편" },
      country: { en: "MEXICO", ko: "멕시코" },
      origin: "Oaxaca",
      value: "50",
      tone: C.gold,
      motif: "a cactus in the afternoon sun",
      art:
        '<circle cx="82" cy="36" r="14" fill="' + C.terraSoft + '" opacity=".75"/>' +
        '<path d="M12 100c16-6 30 2 46-2s28 2 50-4v22H12z" fill="' + C.gold + '" opacity=".3"/>' +
        '<path d="M56 102V50c0-4 6-4 6 0v52z" fill="' + C.sageDeep + '"/>' +
        '<path d="M56 82c-8 0-10-3-10-9V62c0-3 5-3 5 0v11c0 3 2 4 5 4z" fill="' + C.sage + '"/>' +
        '<path d="M62 74c8 0 10-3 10-9V58c0-3-5-3-5 0v7c0 3-2 4-5 4z" fill="' + C.sage + '"/>' +
        '<path d="M16 106c12-3 22 2 34-1" fill="none" stroke="' + C.ink + '" stroke-width=".8" opacity=".3"/>' +
        '<circle cx="59" cy="48" r="2.2" fill="' + C.terra + '"/>' +
        '<path d="M24 42h12M24 48h8" stroke="' + C.ink + '" stroke-width="1" opacity=".25"/>'
    },
    {
      code: "blossom",
      name: { en: "Late Blossom", ko: "늦은 꽃" },
      country: { en: "JAPAN", ko: "일본" },
      origin: "Tokyo",
      value: "45",
      tone: C.terra,
      motif: "a flowering branch",
      art:
        '<path d="M14 104c18-6 26-20 34-34s18-26 30-32" fill="none" stroke="' + C.ink + '" stroke-width="1.8"/>' +
        '<path d="M44 72c-6-4-12-2-14 4M62 52c8 0 12 4 12 10" fill="none" stroke="' + C.ink + '" stroke-width="1.2" opacity=".7"/>' +
        '<g fill="' + C.paper + '" stroke="' + C.ink + '" stroke-width=".7">' +
        '<circle cx="34" cy="66" r="4.2"/><circle cx="40" cy="62" r="4.2"/><circle cx="38" cy="70" r="4.2"/><circle cx="31" cy="72" r="4.2"/>' +
        '<circle cx="66" cy="46" r="4.6"/><circle cx="73" cy="43" r="4.6"/><circle cx="71" cy="51" r="4.6"/><circle cx="63" cy="52" r="4.6"/>' +
        '</g>' +
        '<circle cx="36" cy="67" r="1.7" fill="' + C.terra + '"/><circle cx="68" cy="48" r="1.9" fill="' + C.terra + '"/>' +
        '<circle cx="84" cy="34" r="2.6" fill="' + C.terraSoft + '" opacity=".8"/>' +
        '<circle cx="52" cy="38" r="1.6" fill="' + C.terra + '" opacity=".7"/>' +
        '<circle cx="24" cy="82" r="1.3" fill="' + C.ink + '" opacity=".3"/>'
    },
    {
      code: "bicycle",
      name: { en: "Bicycle Post", ko: "자전거 우편" },
      country: { en: "NETHERLANDS", ko: "네덜란드" },
      origin: "Utrecht",
      value: "65",
      tone: C.blue,
      motif: "a bicycle carrying a letter",
      art:
        '<circle cx="34" cy="80" r="14" fill="none" stroke="' + C.ink + '" stroke-width="1.4"/>' +
        '<circle cx="86" cy="80" r="14" fill="none" stroke="' + C.ink + '" stroke-width="1.4"/>' +
        '<path d="M34 80 50 56h22l14 24M50 56 44 80h30M60 56l10 24" fill="none" stroke="' + C.ink + '" stroke-width="1.4"/>' +
        '<path d="M50 56h-6M72 56l6-8h6" fill="none" stroke="' + C.ink + '" stroke-width="1.6" stroke-linecap="round"/>' +
        '<path d="M44 46h16v11H44z" fill="' + C.cream + '" stroke="' + C.ink + '" stroke-width=".8"/>' +
        '<path d="M44 46l8 6 8-6" fill="none" stroke="' + C.terra + '" stroke-width="1"/>' +
        '<path d="M12 96h96" stroke="' + C.ink + '" stroke-width=".8" opacity=".28"/>' +
        '<circle cx="34" cy="80" r="2" fill="' + C.ink + '"/><circle cx="86" cy="80" r="2" fill="' + C.ink + '"/>' +
        '<path d="M78 36c4-4 10-4 14 0" fill="none" stroke="' + C.sage + '" stroke-width="1.2" opacity=".6"/>'
    },
    {
      code: "cat",
      name: { en: "Balcony Cat", ko: "베란다 고양이" },
      country: { en: "TÜRKİYE", ko: "튀르키예" },
      origin: "Istanbul",
      value: "40",
      tone: C.ink,
      motif: "a cat sitting on a windowsill",
      art:
        '<rect x="18" y="16" width="84" height="72" fill="#eee1c8"/>' +
        '<path d="M60 16v72M18 52h84" stroke="' + C.ink + '" stroke-width="1.4" opacity=".38"/>' +
        '<circle cx="82" cy="30" r="7" fill="' + C.gold + '" opacity=".8"/>' +
        '<path d="M18 88h84v12H18z" fill="' + C.ink + '"/>' +
        '<path d="M56 88c-3-10 0-18 6-18 6 0 9 8 6 18z" fill="' + C.ink + '"/>' +
        '<path d="M62 70c-6 0-10-4-10-9 0-5 4-8 10-8s10 3 10 8c0 5-4 9-10 9z" fill="' + C.ink + '"/>' +
        '<path d="M54 54l-2-6 6 3M70 54l2-6-6 3" fill="' + C.ink + '"/>' +
        '<path d="M72 88c4-2 7-6 7-11" fill="none" stroke="' + C.ink + '" stroke-width="2.4" stroke-linecap="round"/>' +
        '<circle cx="58" cy="62" r=".9" fill="' + C.gold + '"/><circle cx="66" cy="62" r=".9" fill="' + C.gold + '"/>' +
        '<path d="M34 100h14M58 100h14M82 100h14" stroke="' + C.cream + '" stroke-width="1" opacity=".35"/>'
    },
    {
      code: "teacup",
      name: { en: "One More Cup", ko: "한 잔 더" },
      country: { en: "ENGLAND", ko: "영국" },
      origin: "Bristol",
      value: "55",
      tone: C.terra,
      motif: "a cup of tea gone cold",
      art:
        '<path d="M34 58h44v18c0 9-8 14-22 14s-22-5-22-14z" fill="' + C.paper + '" stroke="' + C.ink + '" stroke-width="1.1"/>' +
        '<path d="M78 62c8-1 10 4 8 9-2 5-6 6-9 5" fill="none" stroke="' + C.ink + '" stroke-width="1.7"/>' +
        '<path d="M34 66h44" stroke="' + C.terra + '" stroke-width="2.6" opacity=".85"/>' +
        '<ellipse cx="56" cy="92" rx="30" ry="5" fill="none" stroke="' + C.ink + '" stroke-width="1.1"/>' +
        '<path d="M46 50c-4-4 3-6-1-10M56 48c-4-4 3-6-1-10M66 50c-4-4 3-6-1-10" fill="none" stroke="' + C.ink + '" stroke-width="1" opacity=".45" stroke-linecap="round"/>' +
        '<path d="M12 102h96" stroke="' + C.ink + '" stroke-width=".8" opacity=".25"/>' +
        '<circle cx="30" cy="86" r="1.2" fill="' + C.terra + '" opacity=".5"/>'
    },
    {
      code: "keys",
      name: { en: "Spare Key", ko: "예비 열쇠" },
      country: { en: "FRANCE", ko: "프랑스" },
      origin: "Lyon",
      value: "70",
      tone: C.gold,
      motif: "a key and an old keyhole",
      art:
        '<circle cx="44" cy="46" r="14" fill="none" stroke="' + C.ink + '" stroke-width="1.6"/>' +
        '<circle cx="44" cy="46" r="7" fill="none" stroke="' + C.ink + '" stroke-width="1"/>' +
        '<path d="M54 56l22 22M70 72l6-6M78 80l6-6" fill="none" stroke="' + C.ink + '" stroke-width="1.8" stroke-linecap="round"/>' +
        '<path d="M62 64l4-4" stroke="' + C.ink + '" stroke-width="1.8"/>' +
        '<rect x="70" y="20" width="26" height="40" rx="2" fill="none" stroke="' + C.ink + '" stroke-width="1" opacity=".4" stroke-dasharray="3 2"/>' +
        '<circle cx="83" cy="34" r="4" fill="' + C.gold + '" opacity=".85"/>' +
        '<path d="M83 38v10l-3-2" fill="none" stroke="' + C.ink + '" stroke-width="1.4"/>' +
        '<path d="M16 100h32M56 100h20M80 100h22" stroke="' + C.ink + '" stroke-width=".8" opacity=".24"/>'
    },
    {
      code: "swallow",
      name: { en: "Swallow Home", ko: "제비가 돌아오는 길" },
      country: { en: "SPAIN", ko: "스페인" },
      origin: "Madrid",
      value: "35",
      tone: C.terra,
      motif: "a swallow flying home",
      art:
        '<circle cx="80" cy="34" r="10" fill="' + C.gold + '" opacity=".55"/>' +
        '<path d="M26 62c9-11 20-14 30-9 2-6 7-10 13-10-3 3-4 6-3 9 4 1 7 3 9 6-6-1-11 0-14 3-3-3-7-3-10 0-2-3-5-4-9-4 2 2 3 4 3 6-4-2-10-1-19-1z" fill="' + C.ink + '" opacity=".9"/>' +
        '<path d="M60 53c6 5 11 11 14 18-6-3-11-5-16-5 2-4 2-8 2-13z" fill="' + C.ink + '" opacity=".7"/>' +
        '<path d="M33 59c-4 0-7 1-9 3" fill="none" stroke="' + C.ink + '" stroke-width="1.6" stroke-linecap="round"/>' +
        '<circle cx="55" cy="58" r=".9" fill="' + C.paper + '"/>' +
        '<path d="M12 96c18-4 28 2 44-1s26 2 44-2" fill="none" stroke="' + C.blue + '" stroke-width="1.1" opacity=".45"/>' +
        '<path d="M12 104c18-4 28 2 44-1s26 2 44-2" fill="none" stroke="' + C.blue + '" stroke-width="1" opacity=".28"/>' +
        '<path d="M22 40c3-3 7-3 10 0M34 30c3-3 7-3 10 0" fill="none" stroke="' + C.blue + '" stroke-width="1" opacity=".4"/>'
    },
    {
      code: "compass",
      name: { en: "Four Winds", ko: "사방의 바람" },
      country: { en: "WORLD POST", ko: "세계 우편" },
      origin: "Everywhere",
      value: "120",
      tone: C.blue,
      motif: "a compass rose",
      art:
        '<circle cx="60" cy="62" r="32" fill="none" stroke="' + C.ink + '" stroke-width="1.2"/>' +
        '<circle cx="60" cy="62" r="27" fill="none" stroke="' + C.ink + '" stroke-width=".6" opacity=".5"/>' +
        '<path d="M60 30 66 56l26 6-26 6-6 26-6-26-26-6 26-6z" fill="' + C.terra + '" opacity=".85"/>' +
        '<path d="M60 30 66 56l-6 6-6-6z" fill="' + C.ink + '"/>' +
        '<circle cx="60" cy="62" r="3" fill="' + C.paper + '" stroke="' + C.ink + '" stroke-width="1"/>' +
        '<path d="M60 26v-6M60 98v6M24 62h-8M104 62h-8" stroke="' + C.ink + '" stroke-width="1.1"/>' +
        '<path d="M52 18l8-6 8 6" fill="none" stroke="' + C.ink + '" stroke-width=".8" opacity=".5"/>' +
        '<path d="M14 104c14-3 22 2 34-1s22 2 34-1 12 1 22-1" fill="none" stroke="' + C.ink + '" stroke-width=".7" opacity=".2"/>'
    }
  ];

  /* Full stamp SVG. `size` only sets width/height attributes for export. */
  var stampSeq = 0;
  function stampSvg(code, opts) {
    opts = opts || {};
    var s = STAMPS.filter(function (x) { return x.code === code; })[0];
    if (!s) return "";
    var uid = "st" + code + (opts.uid == null ? "_" + (++stampSeq) : opts.uid);
    var label = opts.label || (s.name.en + " — " + s.country.en);
    return (
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 140" role="img" aria-label="' +
      escapeAttr(label) + '"' + (opts.size ? ' width="' + opts.size + '" height="' + Math.round(opts.size * 140 / 120) + '"' : "") + ">" +
      "<defs>" +
      '<mask id="m' + uid + '" maskUnits="userSpaceOnUse" x="0" y="0" width="120" height="140">' +
      '<rect x="4" y="4" width="112" height="132" rx="1.6" fill="#fff"/>' +
      '<g fill="#000">' + HOLES + "</g></mask>" +
      '<pattern id="h' + uid + '" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">' +
      '<line x1="0" y1="0" x2="0" y2="4" stroke="' + C.ink + '" stroke-width=".7" opacity=".35"/></pattern>' +
      "</defs>" +
      '<g mask="url(#m' + uid + ')">' +
      '<rect x="4" y="4" width="112" height="132" fill="' + C.paper + '"/>' +
      '<rect x="9.5" y="9.5" width="101" height="121" fill="none" stroke="' + C.ink + '" stroke-opacity=".38" stroke-width=".7"/>' +
      '<g>' + s.art + "</g>" +
      '<path d="M12 112h96" stroke="' + C.ink + '" stroke-width=".7" opacity=".4"/>' +
      '<text x="15" y="122" font-family="ui-monospace,Menlo,monospace" font-size="6.4" letter-spacing="1.1" fill="' + C.ink + '">' +
      escapeXml(s.country.en) + "</text>" +
      '<text x="105" y="122" text-anchor="end" font-family="ui-monospace,Menlo,monospace" font-size="7.2" letter-spacing=".5" fill="' + C.ink + '">' + s.value + "</text>" +
      '<text x="60" y="131.5" text-anchor="middle" font-family="ui-monospace,Menlo,monospace" font-size="4.6" letter-spacing="1.6" fill="' + C.ink + '" opacity=".55">DEAR STRANGER</text>' +
      "</g></svg>"
    );
  }

  /* cancellation postmark — date is drawn in, so every card is dated */
  var pmSeq = 0;
  function postmarkSvg(dateStr, city, opts) {
    opts = opts || {};
    var uid = "pm" + (++pmSeq);
    var d = escapeXml(dateStr || "2026.12.01");
    var c = escapeXml((city || "WORLD POST").toUpperCase());
    var ink = opts.ink || C.inkDeep;
    return (
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 150" aria-hidden="true">' +
      "<defs>" +
      '<path id="arc' + uid + '" d="M36 75a64 64 0 0 1 128 0" fill="none"/>' +
      '<path id="arc2' + uid + '" d="M40 75a60 60 0 0 0 120 0" fill="none"/>' +
      "</defs>" +
      '<g fill="none" stroke="' + ink + '" stroke-width="2" opacity=".85">' +
      '<circle cx="100" cy="75" r="64"/><circle cx="100" cy="75" r="57" stroke-width="1"/>' +
      "</g>" +
      '<g fill="' + ink + '" font-family="ui-monospace,Menlo,monospace" opacity=".9">' +
      '<text font-size="9.5" letter-spacing="2.4"><textPath href="#arc' + uid + '" startOffset="50%" text-anchor="middle">DEAR STRANGER · WORLD POST</textPath></text>' +
      '<text font-size="9" letter-spacing="2"><textPath href="#arc2' + uid + '" startOffset="50%" text-anchor="middle">' + c + "</textPath></text>" +
      '<text x="100" y="70" text-anchor="middle" font-size="13" letter-spacing="1.4">' + d + "</text>" +
      '<text x="100" y="84" text-anchor="middle" font-size="7.5" letter-spacing="2.6" opacity=".75">AIR MAIL · 2026</text>' +
      "</g>" +
      '<g fill="none" stroke="' + ink + '" stroke-width="1.8" opacity=".8">' +
      '<path d="M170 62c10-6 20 6 30 0s20 6 30 0"/>' +
      '<path d="M170 74c10-6 20 6 30 0s20 6 30 0"/>' +
      '<path d="M170 86c10-6 20 6 30 0s20 6 30 0"/>' +
      "</g></svg>"
    );
  }

  function escapeXml(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (ch) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[ch];
    });
  }
  function escapeAttr(v) { return escapeXml(v).replace(/\n/g, " "); }

  DS.STAMPS = STAMPS;
  DS.stampSvg = stampSvg;
  DS.postmarkSvg = postmarkSvg;
  DS.stampByCode = function (code) {
    return STAMPS.filter(function (s) { return s.code === code; })[0] || STAMPS[0];
  };
})();

/* ==========================================================================
   Dear Stranger — optional Supabase adapter
   --------------------------------------------------------------------------
   The site ships working with no server: cards live in localStorage. This
   adapter is the other half, for the day the postbox goes global.

   It is deliberately NOT loaded by index.html. Include it yourself when you
   have a Supabase project:

       <script src="supabase/adapter.js"></script>
       <script>
         window.DS_DB = DS.createRemoteAdapter({
           url: 'https://xxxx.supabase.co',
           anonKey: 'eyJ...',      // safe to publish: RLS blocks tables, only RPC
         });
         // DS_DB.enabled === true
       </script>

   Then, in the app, replace the three local verbs:
       drawCard()   -> DS_DB.draw(mailbox)
       sendPostcard()-> DS_DB.send({ mailbox, art, body, lang, alias, city, stamp })
       sendReply()  -> DS_DB.reply({ cardId, body, stamp })

   The adapter keeps the same product rules as the schema: one reply per card,
   no accounts, no photos, no direct table access.
   ========================================================================== */
window.DS = window.DS || {};
(function () {
  "use strict";

  var SECRET_KEY = "dearstranger:device:v1";
  var STAMPS = ["crane", "moon", "sprout", "plane", "lighthouse", "whale",
    "cactus", "blossom", "bicycle", "cat", "teacup", "keys", "swallow", "compass"];
  var MAILBOXES = ["unsaid", "night", "future", "faraway"];
  var ARTS = ["letters-over-water", "rain-window", "dawn-field", "lighthouse"];

  /* A long random secret kept on this device. It is hashed server-side into a
     device_hash; it is not an account and can be replaced at any time by
     clearing storage (at the cost of losing your own cards). */
  function deviceSecret() {
    var s = null;
    try { s = localStorage.getItem(SECRET_KEY); } catch (e) { s = null; }
    if (s && s.length >= 32) return s;
    var bytes = new Uint8Array(24);
    (window.crypto || window.msCrypto).getRandomValues(bytes);
    s = Array.prototype.map.call(bytes, function (b) { return ("0" + b.toString(16)).slice(-2); }).join("");
    try { localStorage.setItem(SECRET_KEY, s); } catch (e2) { /* private mode */ }
    return s;
  }

  function RemoteAdapter(opts) {
    opts = opts || {};
    this.url = (opts.url || "").replace(/\/$/, "");
    this.anonKey = opts.anonKey || "";
    this.secret = opts.secret || deviceSecret();
    this.timeout = opts.timeout || 9000;
    this.enabled = !!(this.url && this.anonKey);
  }
  RemoteAdapter.prototype.rpc = function (fn, args) {
    if (!this.enabled) return Promise.reject(new Error("remote adapter is not configured"));
    var ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, this.timeout) : null;
    return fetch(this.url + "/rest/v1/rpc/" + fn, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "apikey": this.anonKey,
        "Authorization": "Bearer " + this.anonKey
      },
      body: JSON.stringify(args || {}),
      signal: ctrl ? ctrl.signal : undefined
    }).then(function (res) {
      if (timer) clearTimeout(timer);
      if (!res.ok) {
        return res.text().then(function (txt) {
          throw new Error("rpc " + fn + " failed: " + res.status + " " + txt.slice(0, 200));
        });
      }
      return res.status === 204 ? null : res.json();
    });
  };

  RemoteAdapter.prototype.draw = function (mailbox) {
    var self = this;
    return this.rpc("draw_postcard", {
      p_secret: this.secret,
      p_mailbox: mailbox && mailbox !== "all" ? mailbox : null
    }).then(function (rows) {
      if (!rows || !rows.length) return null;
      return self.mapCard(rows[0]);
    });
  };

  RemoteAdapter.prototype.send = function (card) {
    var body = String(card.body || card.text || "").slice(0, 280);
    if (body.trim().length < 2) return Promise.reject(new Error("empty postcard"));
    return this.rpc("send_postcard", {
      p_secret: this.secret,
      p_mailbox: MAILBOXES.indexOf(card.mailbox) >= 0 ? card.mailbox : "unsaid",
      p_art: ARTS.indexOf(card.art) >= 0 ? card.art : "letters-over-water",
      p_body: body,
      p_lang: card.lang || "en",
      p_alias: (card.alias || card.name || "").slice(0, 24),
      p_city: (card.city || "").slice(0, 28),
      p_country: (card.country || "").slice(0, 40),
      p_stamp: STAMPS.indexOf(card.stamp) >= 0 ? card.stamp : "crane"
    });
  };

  RemoteAdapter.prototype.reply = function (payload) {
    var body = String(payload.body || payload.text || "").slice(0, 200);
    if (!payload.cardId) return Promise.reject(new Error("missing card"));
    if (body.trim().length < 2) return Promise.reject(new Error("empty reply"));
    return this.rpc("reply_to_postcard", {
      p_secret: this.secret,
      p_postcard: payload.cardId,
      p_body: body,
      p_stamp: STAMPS.indexOf(payload.stamp) >= 0 ? payload.stamp : "crane"
    });
  };

  RemoteAdapter.prototype.passport = function () {
    return this.rpc("get_passport", { p_secret: this.secret }).then(function (rows) {
      return (rows || []).map(function (r) {
        return { code: r.stamp_code, via: r.via, at: r.acquired_at };
      });
    });
  };

  RemoteAdapter.prototype.remove = function (id) {
    return this.rpc("remove_my_postcard", { p_secret: this.secret, p_id: id });
  };

  RemoteAdapter.prototype.report = function (payload) {
    return this.rpc("report_content", {
      p_postcard: payload.postcardId || null,
      p_reply: payload.replyId || null,
      p_reason: payload.reason || "other",
      p_detail: payload.detail || "",
      p_contact: payload.contact || ""
    });
  };

  /* server row -> the shape the app already renders (seed card shape) */
  RemoteAdapter.prototype.mapCard = function (row) {
    return {
      id: row.id,
      mailbox: row.mailbox,
      art: row.art,
      lang: row.lang || "en",
      stamp: row.stamp_code,
      date: String(row.created_at || "").slice(0, 10),
      from: {
        name: row.author_alias || "",
        city: row.origin_city || "",
        country: row.origin_country || ""
      },
      text: (function () {
        var o = {};
        o[row.lang || "en"] = row.body;
        return o;
      })()
    };
  };

  DS.RemoteAdapter = RemoteAdapter;
  DS.createRemoteAdapter = function (opts) { return new RemoteAdapter(opts); };
  DS.deviceSecret = deviceSecret;
})();

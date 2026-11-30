/* DhivAI spell.js — dictionary-based Dhivehi spell check with simple suggestions. MIT.
 * Word list: siyamex/Dhivehi-Spell-Checker-Database (MIT). See THIRD_PARTY_NOTICES.md. */
(function () {
  'use strict';
  var words = null, sorted = null, byFirst = null, loading = null;
  // Common inflection endings, stripped before giving up on a word.
  var SUFFIXES = ['ތަކެއް', 'ތަކުގެ', 'ތަކުން', 'ތަކަށް', 'ތަކާއި', 'ތަކުގައި', 'ތައް', 'ތަކާ', 'ގައި', 'ގެ', 'އަށް', 'ށް', 'ން', 'އާއި', 'އާ', 'ތަކު', 'ކަމަށް', 'ކަމުގެ', 'ކަން', 'ތެރެއިން', 'އެއް', 'ވެސް', 'ތޯ', 'ހެން', 'ތީ', 'ތަ', 'ގޮތަށް', 'ކަށް', 'އިން', 'ކުރުމަށް', 'ކުރި', 'ކުރާ', 'ކުރުން', 'ވި', 'ވާ', 'ވުން', 'ވުމަށް'];

  function load() {
    if (words) return Promise.resolve(words);
    if (!loading) {
      loading = fetch('data/dhivehi-words.txt').then(function (r) {
        if (!r.ok) throw new Error('Could not load the word list');
        return r.text();
      }).then(function (t) {
        sorted = t.split('\n').filter(Boolean).sort();
        words = new Set(sorted);
        byFirst = Object.create(null);
        sorted.forEach(function (w) { (byFirst[w[0]] = byFirst[w[0]] || []).push(w); });
        return words;
      });
    }
    return loading;
  }

  function known(w) {
    if (words.has(w)) return true;
    for (var i = 0; i < SUFFIXES.length; i++) {
      var s = SUFFIXES[i];
      if (w.length > s.length + 1 && w.slice(-s.length) === s) {
        var stem = w.slice(0, -s.length);
        if (words.has(stem) || words.has(stem + 'ު') || words.has(stem.replace(/[ަ-ޯ]$/, ''))) return true;
      }
    }
    return false;
  }

  function tokens(text) { return String(text).match(/[ހ-޿]+/g) || []; }

  async function check(text) {
    await load();
    var seen = Object.create(null), unknown = [];
    tokens(text).forEach(function (w) {
      if (w.length < 2 || seen[w]) return;
      seen[w] = 1;
      if (!known(w)) unknown.push(w);
    });
    return unknown;
  }

  // ------------------------------------------------------------ suggestions
  var ALPHABET = (function () { var a = []; for (var c = 0x0780; c <= 0x07B0; c++) a.push(String.fromCharCode(c)); return a; })();
  // Letters and fili that writers commonly mix up (sound alike or short/long vowel).
  var CONFUSABLE = [
    'ތޓޠޘ', 'ދޑޛޟ', 'ސށޞޝ', 'ހޙ', 'ޒޛޡޜ', 'އޢ', 'ކޚޤ', 'ގޣ', 'ވޥ', 'ނޏ', 'ލޅ',
    'ަާ', 'ިީ', 'ުޫ', 'ެޭ', 'ޮޯ', 'ެި', 'ޮު'
  ];
  var CONF = Object.create(null);
  CONFUSABLE.forEach(function (g) {
    for (var i = 0; i < g.length; i++) CONF[g[i]] = (CONF[g[i]] || '') + g.replace(g[i], '');
  });

  // All edits at distance 1, each with a cost (lower = more likely).
  function edits1(w, cb) {
    for (var i = 0; i <= w.length; i++) {
      var a = w.slice(0, i), b = w.slice(i), c = b[0];
      if (b) cb(a + b.slice(1), isFili(c) ? 0.8 : 1);                       // delete
      if (b.length > 1) cb(a + b[1] + b[0] + b.slice(2), 0.9);              // transpose
      for (var k = 0; k < ALPHABET.length; k++) {
        var x = ALPHABET[k];
        if (b && x !== c) cb(a + x + b.slice(1), CONF[c] && CONF[c].indexOf(x) >= 0 ? 0.4 : 1); // substitute
        cb(a + x + b, isFili(x) || x === 'ް' ? 0.8 : 1);                    // insert
      }
    }
  }
  function isFili(c) { return c >= 'ަ' && c <= 'ް'; }
  // Cheap second step: only confusable substitutions on top of an edit.
  function confusions(w, cb) {
    for (var i = 0; i < w.length; i++) {
      var alts = CONF[w[i]];
      if (alts) for (var k = 0; k < alts.length; k++) cb(w.slice(0, i) + alts[k] + w.slice(i + 1));
    }
  }

  // Weighted Damerau-Levenshtein distance (confusable letters and vowel slips cost less).
  function subCost(a, b) {
    if (a === b) return 0;
    if (CONF[a] && CONF[a].indexOf(b) >= 0) return 0.4;
    if (isFili(a) && isFili(b)) return 0.7;
    return 1;
  }
  function indelCost(c) { return isFili(c) || c === 'އ' ? 0.8 : 1; }
  function distance(a, b, limit) {
    var n = a.length, m = b.length, prev2 = null, prev = new Array(m + 1), cur;
    prev[0] = 0;
    for (var j = 1; j <= m; j++) prev[j] = prev[j - 1] + indelCost(b[j - 1]);
    for (var i = 1; i <= n; i++) {
      cur = new Array(m + 1);
      cur[0] = prev[0] + indelCost(a[i - 1]);
      var rowMin = cur[0];
      for (j = 1; j <= m; j++) {
        var v = Math.min(prev[j] + indelCost(a[i - 1]), cur[j - 1] + indelCost(b[j - 1]), prev[j - 1] + subCost(a[i - 1], b[j - 1]));
        if (prev2 && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, prev2[j - 2] + 0.9);
        cur[j] = v;
        if (v < rowMin) rowMin = v;
      }
      if (rowMin > limit) return Infinity;
      prev2 = prev; prev = cur;
    }
    return prev[m];
  }

  /** Nearest dictionary words by weighted edit distance (used to top up suggestions). */
  function nearest(w, count, exclude) {
    var firsts = [w[0]].concat((CONF[w[0]] || '').split('')), pool = [];
    firsts.forEach(function (f) { if (byFirst[f]) pool = pool.concat(byFirst[f]); });
    if (pool.length < 50) pool = sorted;
    var scored = [];
    for (var span = 2; scored.length < count && span <= 6; span += 2) {
      scored = [];
      for (var i = 0; i < pool.length; i++) {
        var x = pool[i];
        if (exclude[x] !== undefined || Math.abs(x.length - w.length) > span) continue;
        var d = distance(w, x, span + 1);
        if (d !== Infinity) scored.push([x, d]);
      }
    }
    return scored.sort(function (a, b) { return a[1] - b[1]; }).slice(0, count);
  }

  /** Words starting with a prefix (for live search). */
  function prefix(q, count) {
    if (!sorted || !q) return [];
    var lo = 0, hi = sorted.length;
    while (lo < hi) { var mid = (lo + hi) >> 1; if (sorted[mid] < q) lo = mid + 1; else hi = mid; }
    var out = [];
    for (var i = lo; i < sorted.length && out.length < (count || 30) && sorted[i].indexOf(q) === 0; i++) out.push(sorted[i]);
    return out;
  }

  var MIN_SUGGESTIONS = 4;

  /** Best dictionary words for a misspelling, most likely first (always at least 4 when possible). */
  function suggest(w, max) {
    max = Math.max(max || 5, MIN_SUGGESTIONS);
    var best = Object.create(null);
    function add(x, cost) { if (words.has(x) && (best[x] === undefined || cost < best[x])) best[x] = cost; }
    var first = [];
    edits1(w, function (x, cost) { add(x, cost); first.push([x, cost]); });
    if (Object.keys(best).length < max) {
      // Two mistakes, where at least one is a confusable letter/vowel.
      first.forEach(function (e) { confusions(e[0], function (y) { add(y, e[1] + 0.5); }); });
      confusions(w, function (y) { confusions(y, function (z) { add(z, 0.9); }); });
    }
    var have = Object.keys(best).length;
    if (have < max) {
      nearest(w, max - have, best).forEach(function (p) { best[p[0]] = 2 + p[1]; });
    }
    return Object.keys(best)
      .sort(function (a, b) { return best[a] - best[b] || Math.abs(a.length - w.length) - Math.abs(b.length - w.length); })
      .slice(0, max);
  }

  // ------------------------------------------------------- personal words
  function ignored() { try { return JSON.parse(localStorage.getItem('dhivai.spell.ignore') || '[]'); } catch (e) { return []; } }
  function ignore(w) {
    var list = ignored(); if (list.indexOf(w) < 0) list.push(w);
    try { localStorage.setItem('dhivai.spell.ignore', JSON.stringify(list)); } catch (e) { /* storage blocked */ }
    if (words) words.add(w);
  }
  var baseLoad = load;
  load = function () { return baseLoad().then(function (set) { ignored().forEach(function (w) { set.add(w); }); return set; }); };

  /** Radheef (radheef.online) search page for a word. Only a link: no Radheef data is copied. */
  function radheefUrl(w) { return 'https://www.radheef.online/search?q=' + encodeURIComponent(w); }

  window.DhivSpell = {
    load: load, check: check, suggest: suggest, prefix: prefix, tokens: tokens, ignore: ignore, radheefUrl: radheefUrl,
    has: function (w) { return !!words && words.has(w); }
  };
})();

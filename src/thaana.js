/*!
 * DhivAI thaana.js — Dhivehi/Thaana utilities (written from scratch, MIT).
 * Works in the browser (window.Thaana) and in Node (require).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Thaana = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // ---------------------------------------------------------------- letters
  var SUKUN = 'ް';
  var ALIFU = 'އ';

  // Thaana consonant -> Latin
  var CONS_LATIN = {
    'ހ': 'h', 'ށ': 'sh', 'ނ': 'n', 'ރ': 'r', 'ބ': 'b', 'ޅ': 'lh', 'ކ': 'k', 'އ': '',
    'ވ': 'v', 'މ': 'm', 'ފ': 'f', 'ދ': 'dh', 'ތ': 'th', 'ލ': 'l', 'ގ': 'g', 'ޏ': 'gn',
    'ސ': 's', 'ޑ': 'd', 'ޒ': 'z', 'ޓ': 't', 'ޔ': 'y', 'ޕ': 'p', 'ޖ': 'j', 'ޗ': 'ch',
    'ޘ': 'th', 'ޙ': 'h', 'ޚ': 'kh', 'ޛ': 'dh', 'ޜ': 'z', 'ޝ': 'sh', 'ޞ': 's', 'ޟ': 'd',
    'ޠ': 't', 'ޡ': 'z', 'ޢ': "'", 'ޣ': 'gh', 'ޤ': 'q', 'ޥ': 'w', 'ޱ': 'n'
  };

  // Thaana vowel sign (fili) -> Latin
  var FILI_LATIN = {
    'ަ': 'a', 'ާ': 'aa', 'ި': 'i', 'ީ': 'ee', 'ު': 'u',
    'ޫ': 'oo', 'ެ': 'e', 'ޭ': 'ey', 'ޮ': 'o', 'ޯ': 'oa'
  };

  // Latin -> Thaana consonant (longest first matters; see LATIN_CONS_KEYS)
  var LATIN_CONS = {
    sh: 'ށ', lh: 'ޅ', dh: 'ދ', th: 'ތ', gn: 'ޏ', ch: 'ޗ', kh: 'ޚ', gh: 'ޣ',
    h: 'ހ', n: 'ނ', r: 'ރ', b: 'ބ', k: 'ކ', v: 'ވ', m: 'މ', f: 'ފ', l: 'ލ', g: 'ގ',
    s: 'ސ', d: 'ޑ', z: 'ޒ', t: 'ޓ', y: 'ޔ', p: 'ޕ', j: 'ޖ', q: 'ޤ', w: 'ވ', c: 'ކ', x: 'ކްސ'
  };
  var LATIN_CONS_KEYS = Object.keys(LATIN_CONS).sort(function (a, b) { return b.length - a.length; });

  var LATIN_VOWEL = {
    aa: 'ާ', ee: 'ީ', oo: 'ޫ', ey: 'ޭ', oa: 'ޯ',
    a: 'ަ', i: 'ި', u: 'ު', e: 'ެ', o: 'ޮ'
  };
  var LATIN_VOWEL_KEYS = Object.keys(LATIN_VOWEL).sort(function (a, b) { return b.length - a.length; });

  // ------------------------------------------------------ phonetic keyboard
  var phoneticMap = {
    q: 'ް', w: 'އ', e: 'ެ', r: 'ރ', t: 'ތ', y: 'ޔ', u: 'ު', i: 'ި', o: 'ޮ', p: 'ޕ',
    a: 'ަ', s: 'ސ', d: 'ދ', f: 'ފ', g: 'ގ', h: 'ހ', j: 'ޖ', k: 'ކ', l: 'ލ',
    z: 'ޒ', x: '×', c: 'ޗ', v: 'ވ', b: 'ބ', n: 'ނ', m: 'މ',
    Q: 'ޤ', W: 'ޢ', E: 'ޭ', R: 'ޜ', T: 'ޓ', Y: 'ޠ', U: 'ޫ', I: 'ީ', O: 'ޯ', P: '÷',
    A: 'ާ', S: 'ށ', D: 'ޑ', F: 'ﷲ', G: 'ޣ', H: 'ޙ', J: 'ޛ', K: 'ޚ', L: 'ޅ',
    Z: 'ޡ', X: 'ޘ', C: 'ޝ', V: 'ޥ', B: 'ޞ', N: 'ޏ', M: 'ޟ',
    ',': '،', ';': '؛', '?': '؟', '(': ')', ')': '(', '[': ']', ']': '[', '{': '}', '}': '{', '<': '>', '>': '<'
  };

  function typePhonetic(str) {
    var out = '';
    for (var i = 0; i < str.length; i++) {
      var ch = str[i];
      out += Object.prototype.hasOwnProperty.call(phoneticMap, ch) ? phoneticMap[ch] : ch;
    }
    return out;
  }

  // ------------------------------------------------------------- detection
  function isThaana(s) { return /[ހ-޿]/.test(String(s || '')); }
  function isThaanaLetter(c) { return c >= 'ހ' && c <= 'ޥ' || c === 'ޱ'; }
  function isFili(c) { return c >= 'ަ' && c <= 'ް'; }

  function fixPunctuation(s) {
    return String(s).replace(/,/g, '،').replace(/;/g, '؛').replace(/\?/g, '؟');
  }
  function latinPunctuation(s) {
    return String(s).replace(/،/g, ',').replace(/؛/g, ';').replace(/؟/g, '?');
  }

  // ---------------------------------------------------- Latin -> Thaana
  function tokenizeLatinWord(w) {
    var toks = [], i = 0, k, matched;
    while (i < w.length) {
      matched = false;
      for (k = 0; k < LATIN_CONS_KEYS.length && !matched; k++) {
        var c = LATIN_CONS_KEYS[k];
        if (w.substr(i, c.length) === c) {
          // "aa"-style vowels never collide with consonants; but prefer vowel digraph check first for 'e'/'o' only when they're vowels
          toks.push({ t: 'c', v: c }); i += c.length; matched = true;
        }
      }
      for (k = 0; k < LATIN_VOWEL_KEYS.length && !matched; k++) {
        var v = LATIN_VOWEL_KEYS[k];
        if (w.substr(i, v.length) === v) { toks.push({ t: 'v', v: v }); i += v.length; matched = true; }
      }
      if (!matched) { toks.push({ t: 'x', v: w[i] }); i++; }
    }
    return toks;
  }

  function latinWordToThaana(word) {
    var lower = word.toLowerCase();
    var toks = tokenizeLatinWord(lower);
    var out = '';
    for (var i = 0; i < toks.length; i++) {
      var tk = toks[i], next = toks[i + 1];
      if (tk.t === 'v') {
        out += ALIFU + LATIN_VOWEL[tk.v];
      } else if (tk.t === 'c') {
        var letter = LATIN_CONS[tk.v];
        if (next && next.t === 'v') {
          out += letter + LATIN_VOWEL[next.v]; i++;
        } else if (next && next.t === 'c' && next.v === tk.v) {
          // geminate: nn -> ން, others -> އް
          out += tk.v === 'n' ? 'ން' : ALIFU + SUKUN;
        } else if (!next && tk.v === 'h' && i > 0) {
          out += ALIFU + SUKUN; // ekeh -> އެކެއް
        } else if (letter.length > 1) {
          out += letter;
        } else {
          out += letter + SUKUN;
        }
      } else {
        out += tk.v;
      }
    }
    return out;
  }

  function latinToThaana(text) {
    return fixPunctuation(String(text).replace(/[A-Za-z']+/g, function (w) {
      return latinWordToThaana(w.replace(/'/g, ''));
    }));
  }

  // ---------------------------------------------------- Thaana -> Latin
  function thaanaToLatin(text) {
    var s = String(text), out = '';
    for (var i = 0; i < s.length; i++) {
      var c = s[i];
      if (!isThaanaLetter(c)) {
        if (isFili(c)) { out += FILI_LATIN[c] || ''; continue; }
        out += c === '،' ? ',' : c === '؛' ? ';' : c === '؟' ? '?' : c;
        continue;
      }
      var d = s[i + 1];
      var lat = CONS_LATIN[c] !== undefined ? CONS_LATIN[c] : '';
      if (d === SUKUN) {
        var after = s[i + 2];
        var wordEnd = !after || !isThaanaLetter(after);
        if (c === ALIFU || (c === 'ށ' && wordEnd)) {
          if (wordEnd) out += 'h';
          else { var nl = CONS_LATIN[after] || ''; out += nl.charAt(0); }
        } else {
          out += lat;
        }
        i++;
      } else if (d && FILI_LATIN[d]) {
        out += lat + FILI_LATIN[d];
        i++;
      } else {
        out += lat;
      }
    }
    // Capitalise sentence starts for readability
    return out.replace(/(^|[.!?]\s+)([a-z])/g, function (m, p, l) { return p + l.toUpperCase(); });
  }

  // ------------------------------------------------------- number words
  var ONES_FULL = ['ސުމެއް', 'އެކެއް', 'ދޭއް', 'ތިނެއް', 'ހަތަރެއް', 'ފަހެއް', 'ހައެއް', 'ހަތެއް', 'އަށެއް', 'ނުވައެއް'];
  var ONES_COMB = ['ސުން', 'އެއް', 'ދެ', 'ތިން', 'ހަތަރު', 'ފަސް', 'ހަ', 'ހަތް', 'އަށް', 'ނުވަ'];
  var TEENS = ['ދިހަ', 'އެގާރަ', 'ބާރަ', 'ތޭރަ', 'ސާދަ', 'ފަނަރަ', 'ސޯޅަ', 'ސަތާރަ', 'އަށާރަ', 'ނަވާރަ'];
  var TWENTIES = ['ވިހި', 'އެކާވީސް', 'ބާވީސް', 'ތޭވީސް', 'ސައުވީސް', 'ފަންސަވީސް', 'ސައްބީސް', 'ހަތާވީސް', 'އަށާވީސް', 'ނަވާވީސް'];
  var TENS = { 3: 'ތިރީސް', 4: 'ސާޅީސް', 5: 'ފަންސާސް', 6: 'ފަސްދޮޅަސް', 7: 'ހައްދިހަ', 8: 'އައްޑިހަ', 9: 'ނުވަދިހަ' };

  function below100(n, comb) {
    if (n < 10) return comb ? ONES_COMB[n] : ONES_FULL[n];
    if (n === 10) return comb ? 'ދިހަ' : 'ދިހައެއް';
    if (n < 20) return TEENS[n - 10];
    if (n < 30) return TWENTIES[n - 20];
    var t = Math.floor(n / 10), u = n % 10;
    return TENS[t] + (u ? ' ' + (comb ? ONES_COMB[u] : ONES_FULL[u]) : '');
  }

  function below1000(n, comb) {
    var h = Math.floor(n / 100), r = n % 100, parts = [];
    if (h === 1) parts.push('ސަތޭކަ');
    else if (h === 2) parts.push('ދުއިސައްތަ');
    else if (h > 2) parts.push(ONES_COMB[h] + ' ސަތޭކަ');
    if (r) parts.push(below100(r, comb));
    return parts.join(' ');
  }

  /**
   * Dhivehi words for a non-negative integer.
   * combining=true gives the form used before a noun (e.g. "ދެ ރުފިޔާ").
   */
  function numberToWords(num, combining) {
    var n = Math.floor(Math.abs(Number(num)));
    if (!isFinite(n)) throw new Error('Not a number');
    if (n === 0) return combining ? ONES_COMB[0] : ONES_FULL[0];
    var scales = [[1e9, 'ބިލިއަން'], [1e6, 'މިލިއަން'], [1e3, 'ހާސް']];
    var parts = [];
    for (var i = 0; i < scales.length; i++) {
      var q = Math.floor(n / scales[i][0]);
      if (q) {
        if (scales[i][0] === 1e3 && q === 1) parts.push('އެއްހާސް');
        else parts.push(numberToWords(q, true) + ' ' + scales[i][1]);
        n = n % scales[i][0];
      }
    }
    if (n) parts.push(below1000(n, combining));
    var res = parts.join(' ');
    return Number(num) < 0 ? 'މައިނަސް ' + res : res;
  }

  // English
  var EN_ONES = ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten',
    'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  var EN_TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
  function enBelow1000(n) {
    var h = Math.floor(n / 100), r = n % 100, out = [];
    if (h) out.push(EN_ONES[h] + ' Hundred');
    if (r) {
      var w = r < 20 ? EN_ONES[r] : EN_TENS[Math.floor(r / 10)] + (r % 10 ? '-' + EN_ONES[r % 10] : '');
      out.push(h ? 'and ' + w : w);
    }
    return out.join(' ');
  }
  function numberToWordsEn(num) {
    var n = Math.floor(Math.abs(Number(num)));
    if (n === 0) return 'Zero';
    var scales = [[1e9, 'Billion'], [1e6, 'Million'], [1e3, 'Thousand']], parts = [];
    for (var i = 0; i < scales.length; i++) {
      var q = Math.floor(n / scales[i][0]);
      if (q) { parts.push(enBelow1000(q) + ' ' + scales[i][1]); n %= scales[i][0]; }
    }
    if (n) parts.push(enBelow1000(n));
    return parts.join(' ');
  }

  function splitAmount(amount) {
    var clean = String(amount).replace(/[^0-9.\-]/g, '');
    var v = Number(clean);
    if (clean === '' || !isFinite(v) || v < 0) throw new Error('Enter a valid amount, e.g. 1250.50');
    var cents = Math.round(v * 100);
    return { rf: Math.floor(cents / 100), laari: cents % 100 };
  }

  function rufiyaaToWords(amount) {
    var a = splitAmount(amount);
    var s = numberToWords(a.rf, true) + ' ރުފިޔާ';
    if (a.laari) s += ' އާއި ' + numberToWords(a.laari, true) + ' ލާރި';
    return s;
  }

  function rufiyaaToWordsEn(amount) {
    var a = splitAmount(amount);
    var s = 'Rufiyaa ' + numberToWordsEn(a.rf);
    if (a.laari) s += ' and Laari ' + numberToWordsEn(a.laari);
    return s + ' Only';
  }

  // ----------------------------------------------------------------- dates
  var GREG_MONTHS = ['ޖަނަވަރީ', 'ފެބުރުއަރީ', 'މާރިޗު', 'އެޕްރީލް', 'މެއި', 'ޖޫން', 'ޖުލައި', 'އޮގަސްޓު', 'ސެޕްޓެމްބަރު', 'އޮކްޓޫބަރު', 'ނޮވެމްބަރު', 'ޑިސެމްބަރު'];
  var HIJRI_MONTHS = ['މުޙައްރަމް', 'ޞަފަރު', 'ރަބީޢުލްއައްވަލް', 'ރަބީޢުލްއާޚިރު', 'ޖުމާދަލްއޫލާ', 'ޖުމާދަލްއާޚިރާ', 'ރަޖަބް', 'ޝަޢުބާން', 'ރަމަޟާން', 'ޝައްވާލް', 'ޛުލްޤަޢިދާ', 'ޛުލްޙިއްޖާ'];
  var WEEKDAYS = ['އާދިއްތަ', 'ހޯމަ', 'އަންގާރަ', 'ބުދަ', 'ބުރާސްފަތި', 'ހުކުރު', 'ހޮނިހިރު'];

  /** opts: { weekday: bool, suffix: bool, style: 'long'|'short' } */
  function formatDate(date, opts) {
    opts = opts || {};
    var d = date || new Date();
    if (opts.style === 'short') {
      return pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + '/' + d.getFullYear();
    }
    var s = d.getDate() + ' ' + GREG_MONTHS[d.getMonth()] + ' ' + d.getFullYear();
    if (opts.suffix) s += ' މ.';
    if (opts.weekday) s = WEEKDAYS[d.getDay()] + '، ' + s;
    return s;
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }

  function hijriArithmetic(date) {
    var y = date.getFullYear(), m = date.getMonth() + 1, d = date.getDate();
    var a = Math.floor((14 - m) / 12), yy = y + 4800 - a, mm = m + 12 * a - 3;
    var jd = d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045;
    var l = jd - 1948440 + 10632;
    var n = Math.floor((l - 1) / 10631);
    l = l - 10631 * n + 354;
    var j = Math.floor((10985 - l) / 5316) * Math.floor((50 * l) / 17719) + Math.floor(l / 5670) * Math.floor((43 * l) / 15238);
    l = l - Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50) - Math.floor(j / 16) * Math.floor((15238 * j) / 43) + 29;
    var hm = Math.floor((24 * l) / 709);
    var hd = l - Math.floor((709 * hm) / 24);
    var hy = 30 * n + j - 30;
    return { year: hy, month: hm, day: hd };
  }

  /** Returns {year, month (1-12), day}. Uses Umm al-Qura when the runtime supports it. */
  function toHijri(date) {
    var d = date || new Date();
    var cals = ['islamic-umalqura', 'islamic'];
    for (var i = 0; i < cals.length; i++) {
      try {
        var fmt = new Intl.DateTimeFormat('en-u-ca-' + cals[i] + '-nu-latn', { year: 'numeric', month: 'numeric', day: 'numeric' });
        if (fmt.resolvedOptions().calendar !== cals[i]) continue;
        var p = {};
        fmt.formatToParts(d).forEach(function (x) { p[x.type] = x.value; });
        var r = { year: parseInt(p.year, 10), month: parseInt(p.month, 10), day: parseInt(p.day, 10) };
        if (r.year > 1300 && r.month >= 1 && r.month <= 12) return r;
      } catch (e) { /* fall through */ }
    }
    return hijriArithmetic(d);
  }

  /** opts: { weekday: bool, suffix: bool, offset: days (local moon-sighting adjustment) } */
  function formatHijri(date, opts) {
    opts = opts || {};
    var d = new Date((date || new Date()).getTime());
    if (opts.offset) d.setDate(d.getDate() + Number(opts.offset));
    var h = toHijri(d);
    var s = h.day + ' ' + HIJRI_MONTHS[h.month - 1] + ' ' + h.year;
    if (opts.suffix !== false) s += ' ހ.';
    if (opts.weekday) s = WEEKDAYS[(date || new Date()).getDay()] + '، ' + s;
    return s;
  }

  // ---------------------------------------------------------------- misc
  function countWords(text) {
    var t = String(text).trim();
    return t ? t.split(/\s+/).length : 0;
  }

  /** Map western digits to Arabic-Indic digits and back. */
  function toArabicDigits(s) { return String(s).replace(/[0-9]/g, function (d) { return String.fromCharCode(0x0660 + Number(d)); }); }
  function toWesternDigits(s) { return String(s).replace(/[٠-٩]/g, function (d) { return String(d.charCodeAt(0) - 0x0660); }); }

  // ------------------------------------------------------- speech prep
  var DIGIT_WORDS = ONES_FULL.slice(); DIGIT_WORDS[0] = 'ސުމެއް';
  function digitsOneByOne(s) { return s.split('').map(function (d) { return DIGIT_WORDS[+d]; }).join(' '); }
  function numberForSpeech(str, combining) {
    var clean = str.replace(/,/g, '');
    var parts = clean.split('.');
    var whole = parts[0].length > 12 ? digitsOneByOne(parts[0]) : numberToWords(parts[0], combining && !parts[1]);
    return parts[1] ? whole + ' ޕޮއިންޓް ' + digitsOneByOne(parts[1]) : whole;
  }

  /**
   * Turn written text into something a Dhivehi TTS model can read:
   * Thaana letters and basic punctuation only, with numbers, dates, money and Latin words spelled out.
   */
  function forSpeech(text) {
    var s = toWesternDigits(String(text));
    // Dates: 30/11/2026, 30-11-2026, 30.11.2026
    s = s.replace(/\b(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4})\b/g, function (m, d, mo, y) {
      if (+mo < 1 || +mo > 12 || +d < 1 || +d > 31) return m;
      return ' ' + numberToWords(+d) + ' ' + GREG_MONTHS[+mo - 1] + ' ' + numberToWords(+y) + ' ';
    });
    // Money: Rf 1,250.50 / MVR 100 / 100 ރ.
    s = s.replace(/\b(?:Rf\.?|MVR|Rufiyaa)\s*([\d,]+(?:\.\d{1,2})?)/gi, function (m, n) { return ' ' + rufiyaaToWords(n.replace(/,/g, '')) + ' '; });
    s = s.replace(/([\d,]+(?:\.\d{1,2})?)\s*ރ\./g, function (m, n) { return ' ' + rufiyaaToWords(n.replace(/,/g, '')) + ' '; });
    // Percentages and plain numbers
    s = s.replace(/([\d,]*\d(?:\.\d+)?)\s*%/g, function (m, n) { return ' ' + numberForSpeech(n) + ' ޕަސެންޓް '; });
    s = s.replace(/\d[\d,]*(?:\.\d+)?/g, function (n) { return ' ' + numberForSpeech(n) + ' '; });
    // Latin words: read them the way they sound
    s = s.replace(/[A-Za-z][A-Za-z']*/g, function (w) { return ' ' + latinWordToThaana(w.replace(/'/g, '')) + ' '; });
    // Symbols the models don't know
    s = s.replace(/ﷲ/g, ' އައްލާހު ').replace(/ﷺ/g, ' ޞައްލައްލާހު ޢަލައިހި ވަސައްލަމް ');
    // The Dhivehi.ai models know: space ! ' - . : ; ، ؟ and Thaana.
    s = fixPunctuation(s).replace(/؛/g, ';');
    s = s.replace(/[^ހ-ޱ\s.!'\-:;،؟]/g, ' ');
    return s.replace(/[ \t]+/g, ' ').replace(/ ?\n ?/g, '\n').replace(/ ([.!:;،؟])/g, '$1').trim();
  }

  /** Split text into sentence-sized pieces (long inputs make TTS models ramble). */
  function speechChunks(text, maxLen) {
    maxLen = maxLen || 180;
    var out = [];
    String(text).split(/(?<=[.!؟\n])\s*/).forEach(function (sent) {
      sent = sent.trim();
      while (sent.length > maxLen) {
        var cut = Math.max(sent.lastIndexOf('،', maxLen), sent.lastIndexOf(' ', maxLen));
        if (cut < maxLen / 3) cut = maxLen;
        out.push(sent.slice(0, cut + 1).trim());
        sent = sent.slice(cut + 1).trim();
      }
      if (/[ހ-ޱ]/.test(sent)) out.push(sent);
    });
    return out;
  }

  return {
    forSpeech: forSpeech, speechChunks: speechChunks,
    SUKUN: SUKUN, ALIFU: ALIFU,
    phoneticMap: phoneticMap, typePhonetic: typePhonetic,
    isThaana: isThaana, fixPunctuation: fixPunctuation, latinPunctuation: latinPunctuation,
    latinToThaana: latinToThaana, thaanaToLatin: thaanaToLatin,
    numberToWords: numberToWords, numberToWordsEn: numberToWordsEn,
    rufiyaaToWords: rufiyaaToWords, rufiyaaToWordsEn: rufiyaaToWordsEn,
    GREG_MONTHS: GREG_MONTHS, HIJRI_MONTHS: HIJRI_MONTHS, WEEKDAYS: WEEKDAYS,
    formatDate: formatDate, formatHijri: formatHijri, toHijri: toHijri, hijriArithmetic: hijriArithmetic,
    countWords: countWords, toArabicDigits: toArabicDigits, toWesternDigits: toWesternDigits
  };
});

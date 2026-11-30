/* DhivAI taskpane.js — UI wiring. MIT. */
(function () {
  'use strict';
  var T = window.Thaana;
  var $ = function (id) { return document.getElementById(id); };
  var store = {
    get: function (k, d) { try { var v = localStorage.getItem('dhivai.' + k); return v === null ? d : v; } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem('dhivai.' + k, v); } catch (e) { /* storage blocked */ } }
  };

  // ------------------------------------------------------------ helpers
  var toastTimer;
  function toast(msg, isError) {
    var el = $('toast');
    el.textContent = msg;
    el.className = 'toast' + (isError ? ' error' : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.className = 'toast hidden'; }, isError ? 6000 : 2500);
  }

  /** Wire a button to an async action with busy state + error toast. */
  function on(id, fn) {
    var b = typeof id === 'string' ? $(id) : id;
    if (!b) return;
    b.addEventListener('click', async function (e) {
      e.preventDefault();
      if (b.classList.contains('busy')) return;
      b.classList.add('busy');
      try { await fn(b); } catch (err) { console.error(err); toast(err.message || String(err), true); } finally { b.classList.remove('busy'); }
    });
  }

  // Fields with data-store="key" load their saved value and save on every change.
  document.querySelectorAll('[data-store]').forEach(function (el) {
    var k = el.dataset.store, isBox = el.type === 'checkbox', v = store.get(k, null);
    if (v !== null) { if (isBox) el.checked = v === '1'; else el.value = v; }
    var save = function () { store.set(k, isBox ? (el.checked ? '1' : '0') : el.value.trim()); };
    el.addEventListener('change', save);
    if (!isBox) el.addEventListener('input', save);
  });

  function font() { return $('font-name').value; }

  function online() { return navigator.onLine !== false; }

  /** Open a web page in the user's browser (Office dialog API when available). */
  function openUrl(url) {
    if (!online()) { toast('You are offline. Radheef needs internet.', true); return; }
    try {
      if (window.Office && Office.context && Office.context.ui && Office.context.ui.openBrowserWindow) {
        Office.context.ui.openBrowserWindow(url); return;
      }
    } catch (e) { /* fall back */ }
    window.open(url, '_blank', 'noopener');
  }
  function insertThaana(text) { return window.DW.insert(text, { thaana: true, font: font() }); }
  function insertLatin(text) { return window.DW.insert(text, { thaana: false }); }

  // --------------------------------------------------------------- tabs
  function showTab(name) {
    document.querySelectorAll('.tabs button').forEach(function (b) { b.classList.toggle('active', b.dataset.tab === name); });
    document.querySelectorAll('.panel').forEach(function (p) { p.classList.toggle('active', p.id === 'tab-' + name); });
    store.set('tab', name);
    if (name === 'ai') $('ai-setup').classList.toggle('hidden', window.DhivAI.hasKey());
  }
  document.querySelectorAll('.tabs button').forEach(function (b) { b.addEventListener('click', function () { showTab(b.dataset.tab); }); });
  document.querySelectorAll('[data-goto]').forEach(function (a) { a.addEventListener('click', function (e) { e.preventDefault(); showTab(a.dataset.goto); }); });

  // ------------------------------------------------------------- format

  on('btn-rtl', async function () { await window.DW.setDirection(true, font()); toast('Paragraph set to right-to-left'); });
  on('btn-ltr', async function () { await window.DW.setDirection(false); toast('Paragraph set to left-to-right'); });
  on('btn-font', async function () {
    var size = parseFloat($('font-size').value);
    await window.DW.applyFont(font(), size > 0 ? size : undefined, $('font-also-latin').checked);
    toast(font() + ' applied');
  });
  on('btn-punct', async function () { await window.DW.convertSelection(T.fixPunctuation); toast('Punctuation fixed'); });
  on('btn-spaces', async function () {
    await window.DW.convertSelection(function (s) { return s.replace(/[ \t ]{2,}/g, ' ').replace(/ +([،؛؟.,!?])/g, '$1').replace(/^ +| +$/gm, ''); });
    toast('Extra spaces removed');
  });
  on('btn-count', async function () {
    var r = await window.DW.getSelectionOrBody();
    var all = T.countWords(r.text), dv = (r.text.match(/[ހ-޿]+/g) || []).length;
    $('count-out').textContent = all + ' words · ' + dv + ' Dhivehi · in ' + r.scope;
  });

  // ------------------------------------------------------------- insert
  function pickedDate() {
    var v = $('date-pick').value;
    if (!v) return new Date();
    var p = v.split('-');
    return new Date(+p[0], +p[1] - 1, +p[2]);
  }
  function dateOpts() { return { weekday: $('date-weekday').checked, suffix: $('date-suffix').checked, offset: Number(store.get('hijriOffset', '0')) }; }
  function greg() { return T.formatDate(pickedDate(), dateOpts()); }
  function hijri() { var o = dateOpts(); o.weekday = o.weekday; return T.formatHijri(pickedDate(), o); }
  function updateDatePreview() { $('date-preview').textContent = greg() + '\n' + hijri(); $('date-preview').style.whiteSpace = 'pre-line'; }
  (function () { var d = new Date(); $('date-pick').value = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); })();
  ['date-pick', 'date-weekday', 'date-suffix', 'hijri-offset'].forEach(function (id) { $(id).addEventListener('change', updateDatePreview); });
  updateDatePreview();
  on('btn-date-greg', function () { return insertThaana(greg()); });
  on('btn-date-hijri', function () { return insertThaana(hijri()); });
  on('btn-date-both', function () {
    var o = dateOpts(), w = o.weekday; o.weekday = false;
    var g = T.formatDate(pickedDate(), o), h = T.formatHijri(pickedDate(), o);
    return insertThaana((w ? T.WEEKDAYS[pickedDate().getDay()] + '، ' : '') + h + ' / ' + g);
  });

  function updateRf() {
    var v = $('rf-amount').value.trim();
    if (!v) { $('rf-preview-dv').textContent = ''; $('rf-preview-en').textContent = ''; return; }
    try { $('rf-preview-dv').textContent = T.rufiyaaToWords(v); $('rf-preview-en').textContent = T.rufiyaaToWordsEn(v); }
    catch (e) { $('rf-preview-dv').textContent = ''; $('rf-preview-en').textContent = e.message; }
  }
  $('rf-amount').addEventListener('input', updateRf);
  async function amountFromSelection() {
    if ($('rf-amount').value.trim()) return $('rf-amount').value.trim();
    var t = (await window.DW.getSelectionText()).trim();
    if (!/[0-9]/.test(t)) throw new Error('Type an amount or select a number in the document');
    $('rf-amount').value = T.toWesternDigits(t).replace(/[^0-9.]/g, ''); updateRf();
    return $('rf-amount').value;
  }
  // When the amount came from a selected number, put the words after it instead of over it.
  async function insertAmount(fn, thaana) {
    var typed = !!$('rf-amount').value.trim();
    var words = fn(await amountFromSelection());
    return window.DW.insert(typed ? words : ' ' + words, { thaana: thaana, font: font(), location: typed ? 'Replace' : 'After' });
  }
  on('btn-rf-dv', function () { return insertAmount(T.rufiyaaToWords, true); });
  on('btn-rf-en', function () { return insertAmount(T.rufiyaaToWordsEn, false); });
  on('btn-num', function () {
    var v = $('num-amount').value;
    if (v === '') throw new Error('Type a number');
    return insertThaana(T.numberToWords(v));
  });

  // islands
  var ATOLL_DV = { HA: 'ހއ', HDh: 'ހދ', Sh: 'ށ', N: 'ނ', R: 'ރ', B: 'ބ', Lh: 'ޅ', K: 'ކ', AA: 'އއ', ADh: 'އދ', V: 'ވ', M: 'މ', F: 'ފ', Dh: 'ދ', Th: 'ތ', L: 'ލ', GA: 'ގއ', GDh: 'ގދ', Gn: 'ޏ', S: 'ސ' };
  var islands = window.DHIVAI_ISLANDS || [];
  var atolls = []; islands.forEach(function (r) { if (atolls.indexOf(r[0]) < 0) atolls.push(r[0]); });
  atolls.forEach(function (a) { var o = document.createElement('option'); o.value = a; o.textContent = a + '. ' + (ATOLL_DV[a] || ''); $('atoll').appendChild(o); });
  function fillIslands() {
    $('island').innerHTML = '';
    islands.filter(function (r) { return r[0] === $('atoll').value; }).forEach(function (r) {
      var o = document.createElement('option'); o.value = r[3]; o.textContent = r[2] + ' — ' + r[1]; o.dataset.dv = r[1]; o.dataset.en = r[2];
      $('island').appendChild(o);
    });
  }
  $('atoll').addEventListener('change', fillIslands);
  if (atolls.indexOf('K') >= 0) $('atoll').value = 'K';
  fillIslands();
  function selIsland() { var o = $('island').selectedOptions[0]; if (!o) throw new Error('Pick an island'); return o; }
  on('btn-island-dv', function () { return insertThaana((ATOLL_DV[$('atoll').value] || $('atoll').value) + '. ' + selIsland().dataset.dv); });
  on('btn-island-en', function () { return insertLatin($('atoll').value + '. ' + selIsland().dataset.en); });

  // symbols
  ['ﷲ', 'ﷺ', '،', '؛', '؟', '«', '»', '٪', '÷', '×', 'ރ.', 'ޖ.', 'ށ.', 'މ.', 'ހ.', 'ޝ.'].forEach(function (s) {
    var b = document.createElement('button'); b.textContent = s; b.title = 'Insert ' + s;
    on(b, function () { return insertThaana(s); });
    $('symbols').appendChild(b);
  });

  // ------------------------------------------------------------ convert
  on('btn-lat2th', async function () { await window.DW.convertSelection(T.latinToThaana); toast('Converted to Thaana'); });
  on('btn-th2lat', async function () {
    var text = await window.DW.getSelectionText();
    if (!text) throw new Error('Select some text first');
    await window.DW.insert(T.thaanaToLatin(text.replace(/\r/g, '\n')).replace(/\n$/, ''), { thaana: false });
    toast('Converted to Latin');
  });
  on('btn-phon', async function () { await window.DW.convertSelection(T.typePhonetic); toast('Converted'); });
  on('btn-digits-ar', function () { return window.DW.convertSelection(T.toArabicDigits); });
  on('btn-digits-en', function () { return window.DW.convertSelection(T.toWesternDigits); });
  $('conv-in').addEventListener('input', function () {
    var v = $('conv-in').value;
    $('conv-out').textContent = T.isThaana(v) ? T.thaanaToLatin(v) : T.latinToThaana(v);
    $('conv-out').className = 'preview' + (T.isThaana(v) ? '' : ' dv');
  });

  // ----------------------------------------------------------------- AI
  var lastAi = '';
  function showAi(text) {
    lastAi = text;
    $('ai-out').textContent = text;
    $('ai-out').dir = T.isThaana(text) ? 'rtl' : 'ltr';
    $('ai-result').classList.toggle('hidden', !text);
  }
  function aiBusy(msg) { $('ai-out').textContent = msg; $('ai-out').dir = 'ltr'; $('ai-result').classList.remove('hidden'); }
  on('btn-ai-key', function () {
    var k = $('ai-key-quick').value.trim();
    if (!/^AIza/.test(k)) throw new Error('That does not look like a Gemini key (it starts with AIza)');
    store.set('key.gemini', k); store.set('provider', 'gemini');
    $('key-gemini').value = k; $('ai-provider').value = 'gemini';
    $('ai-setup').classList.add('hidden');
    toast('AI helper is ready');
  });
  document.querySelectorAll('[data-ai]').forEach(function (b) {
    on(b, async function () {
      aiBusy('Thinking…');
      try {
        var text = await window.DW.getSelectionText();
        showAi(await window.DhivAI.runTask(b.dataset.ai, text));
      } catch (e) { showAi(''); throw e; }
    });
  });
  on('btn-ai-write', async function () {
    aiBusy('Writing…');
    try { showAi(await window.DhivAI.write($('ai-prompt').value)); } catch (e) { showAi(''); throw e; }
  });
  on('btn-ai-replace', function () { return window.DW.insert(lastAi, { location: 'Replace', font: font() }); });
  on('btn-ai-insert', function () { return window.DW.insert('\n' + lastAi, { location: 'After', font: font() }); });
  on('btn-ai-copy', async function () {
    try { await navigator.clipboard.writeText(lastAi); }
    catch (e) { var r = document.createRange(); r.selectNodeContents($('ai-out')); var s = getSelection(); s.removeAllRanges(); s.addRange(r); document.execCommand('copy'); }
    toast('Copied');
  });

  // ---------------------------------------------------------------- OCR
  $('ocr-file').addEventListener('change', function () {
    var f = $('ocr-file').files[0];
    if (!f) return;
    $('ocr-img').src = URL.createObjectURL(f);
    $('ocr-img').classList.remove('hidden');
    $('ocr-drop-text').textContent = f.name + ' · tap to change';
  });
  on('btn-ocr', async function () {
    $('ocr-result').classList.remove('hidden');
    $('ocr-out').textContent = 'Reading…';
    try {
      var text = await window.DhivOCR.recognize($('ocr-file').files[0], $('ocr-engine').value, function (p) { $('ocr-out').textContent = p; });
      $('ocr-out').textContent = text.trim();
      $('ocr-out').dir = T.isThaana(text) ? 'rtl' : 'ltr';
      if (!text.trim()) $('ocr-out').textContent = 'No text found.';
    } catch (e) { $('ocr-result').classList.add('hidden'); throw e; }
  });
  on('btn-ocr-insert', function () { return window.DW.insert($('ocr-out').innerText.trim(), { font: font() }); });

  // -------------------------------------------------------------- spell
  var flagged = [];
  on('btn-spell', async function () {
    $('spell-out').innerHTML = '<p class="spell-summary">Checking…</p>';
    var r = await window.DW.getSelectionOrBody();
    var unknown = await window.DhivSpell.check(r.text);
    var box = $('spell-out');
    box.innerHTML = '';
    if (!unknown.length) { box.innerHTML = '<div class="card">✓ No spelling mistakes found.</div>'; return; }
    var head = document.createElement('p'); head.className = 'spell-summary';
    head.textContent = unknown.length + ' possible mistake' + (unknown.length > 1 ? 's' : '') + ' · tap a suggestion to fix';
    box.appendChild(head);
    var rows = [];
    unknown.forEach(function (w) {
      var row = document.createElement('div'); row.className = 'spell-item';
      var top = document.createElement('div'); top.className = 'spell-top';
      var a = document.createElement('a'); a.href = '#'; a.className = 'w'; a.textContent = w; a.title = 'Find in document';
      a.addEventListener('click', function (e) { e.preventDefault(); window.DW.findAndSelect(w).catch(function (err) { toast(err.message, true); }); });
      top.appendChild(a);
      var tools = document.createElement('span');
      var look = document.createElement('button'); look.textContent = 'Radheef'; look.title = 'Look up ' + w + ' on radheef.online';
      look.addEventListener('click', function () { openUrl(window.DhivSpell.radheefUrl(w)); });
      var ign = document.createElement('button'); ign.textContent = 'Ignore'; ign.title = 'It is correct: remember this word';
      on(ign, async function () { window.DhivSpell.ignore(w); await window.DW.highlightWords([w], null); row.remove(); });
      tools.appendChild(look); tools.appendChild(ign);
      top.appendChild(tools);
      row.appendChild(top);
      var sug = document.createElement('div'); sug.className = 'spell-sug';
      var list = window.DhivSpell.suggest(w, 5);
      if (!list.length) { sug.innerHTML = '<span class="muted">No suggestions</span>'; }
      list.forEach(function (s) { sug.appendChild(fixButton(w, s, row)); });
      row.appendChild(sug);
      box.appendChild(row);
      row._tools = tools; row._ign = ign;
      rows.push({ w: w, row: row });
    });
    flagged = unknown;
    await window.DW.highlightWords(unknown, 'Yellow');
    if (window.RadheefOfficial.signedIn() && online()) officialSpell(rows);
  });

  function fixButton(w, s, row) {
    var b = document.createElement('button'); b.textContent = s; b.className = 'dv'; b.title = 'Replace every "' + w + '" with "' + s + '"';
    on(b, async function () {
      var n = await window.DW.replaceWord(w, s);
      toast('Replaced ' + n + ' × ' + w + ' → ' + s);
      row.remove();
      if ($('spell-open-radheef').checked && online()) openUrl(window.DhivSpell.radheefUrl(s));
    });
    return b;
  }

  // Official Radheef help for flagged words: is it in Radheef, and if not, close official words.
  // Automatic for the first few words only, so a long document doesn't use up the person's allowance.
  var OFFICIAL_AUTO = 8;
  async function officialSpell(rows) {
    for (var i = 0; i < rows.length; i++) {
      if (i < OFFICIAL_AUTO) {
        var ok = await officialCheck(rows[i].w, rows[i].row);
        if (!ok) break; // signed out, offline or allowance reached: stop asking
      } else {
        (function (item) {
          var ask = document.createElement('button'); ask.textContent = 'Ask Radheef'; ask.title = 'Check this word in the official Radheef';
          on(ask, async function () { ask.remove(); await officialCheck(item.w, item.row); });
          item.row._tools.insertBefore(ask, item.row._tools.firstChild);
        })(rows[i]);
      }
    }
  }

  async function officialCheck(w, row) {
    if (!row.isConnected) return true;
    var line = document.createElement('div'); line.className = 'spell-rad';
    line.innerHTML = '<span class="lbl">Radheef: checking…</span>';
    row.appendChild(line);
    var R = window.RadheefOfficial;
    try {
      var r = await R.exact(w);
      if (!R.notFound(r)) {
        line.innerHTML = '<span class="lbl">✓ This word is in Radheef, so it is probably correct.</span>';
        row._ign.classList.add('primary');
        return true;
      }
      var close = R.entries(await R.close(w)).map(function (e) { return e.word; }).filter(function (x) { return x !== w; }).slice(0, 5);
      line.innerHTML = '<span class="lbl">' + (close.length ? 'Radheef suggests:' : 'Not in Radheef, and no close words.') + '</span>';
      close.forEach(function (s) { line.appendChild(fixButton(w, s, row)); });
      return true;
    } catch (e) {
      line.remove();
      if (e.code === 'limit' || e.code === 'signed_out' || e.code === 'offline') { toast(e.message, true); return false; }
      toast('Radheef: ' + e.message, true);
      return true;
    }
  }
  on('btn-spell-clear', async function () {
    if (flagged.length) await window.DW.highlightWords(flagged, null);
    flagged = []; $('spell-out').innerHTML = '';
  });

  // ---------------------------------------------------------- dictionary
  var dq = $('dict-q'), dictTimer, dictWord = '';
  dq.addEventListener('keydown', function (e) {
    if (!$('dict-phonetic').checked || e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1) return;
    var m = T.phoneticMap[e.key];
    if (!m || /[(){}\[\]<>]/.test(e.key)) return;
    e.preventDefault();
    var s = dq.selectionStart, en = dq.selectionEnd;
    dq.value = dq.value.slice(0, s) + m + dq.value.slice(en);
    dq.selectionStart = dq.selectionEnd = s + m.length;
    dictInput();
  });
  dq.addEventListener('input', dictInput);
  dq.addEventListener('keyup', function (e) { if (e.key === 'Enter') lookUp(dq.value.trim()); });
  $('dict-phonetic').addEventListener('change', function () { dq.dir = $('dict-phonetic').checked ? 'rtl' : 'auto'; dq.focus(); });

  async function dictInput() {
    // Paste, autocorrect and some keyboards skip keydown: convert any Latin letters here too.
    if ($('dict-phonetic').checked && /[A-Za-z]/.test(dq.value)) {
      var pos = dq.selectionStart, before = dq.value.slice(0, pos);
      dq.value = T.typePhonetic(dq.value);
      dq.selectionStart = dq.selectionEnd = T.typePhonetic(before).length;
    }
    var q = dq.value.trim();
    clearTimeout(dictTimer);
    var box = $('dict-matches');
    if (!q) { box.innerHTML = ''; return; }
    if (T.isThaana(q)) {
      await window.DhivSpell.load();
      var list = window.DhivSpell.prefix(q, 40), label = '';
      if (!list.length) { list = window.DhivSpell.suggest(q, 8); label = 'No words start with that. Did you mean:'; }
      renderMatches(list, label);
    } else {
      box.innerHTML = '<span class="muted">Press Enter to search Radheef in English.</span>';
    }
    if (official()) {
      // Ask the official Radheef once the person pauses (one search per pause, to respect the allowance).
      dictTimer = setTimeout(function () { officialSearch(q); }, 650);
      return;
    }
    // Show the meaning of what is typed after a short pause.
    dictTimer = setTimeout(function () { lookUp(q); }, 700);
  }

  /** list: words, or {word, slug} entries from the official Radheef. */
  function renderMatches(list, label, isOfficial) {
    var box = $('dict-matches');
    box.innerHTML = '';
    if (label) { var h = document.createElement('span'); h.className = 'muted'; h.textContent = label; box.appendChild(h); }
    list.forEach(function (item) {
      var w = typeof item === 'string' ? item : item.word, slug = typeof item === 'string' ? null : item.slug;
      var b = document.createElement('button'); b.textContent = w;
      b.className = (w === dictWord ? 'on ' : '') + (isOfficial ? 'rad' : '');
      b.addEventListener('click', function () { dq.value = w; lookUp(w, slug); markMatch(); });
      box.appendChild(b);
    });
  }

  // ------------------------------------------------ official Radheef (signed in)
  var R = window.RadheefOfficial;
  function official() { return dictSource === 'academy' && R.signedIn(); }
  var searchSeq = 0, meaningSeq = 0;

  async function officialSearch(q) {
    var my = ++searchSeq;
    try {
      var english = !T.isThaana(q);
      var r = english ? await R.english(q) : await R.search(q);
      if (my !== searchSeq) return;
      var list = R.entries(r).slice(0, 20);
      if (list.length) renderMatches(list, 'Official Radheef', true);
      else if (english) renderMatches([], 'No Dhivehi words found for “' + q + '” in Radheef.');
      // For Thaana with no official match, keep DhivAI's own matches on screen.
    } catch (e) { officialError(e); }
  }

  function renderMeaningText(el, text) {
    // Show Radheef's text exactly as supplied. Only light formatting marks (**bold**, # headings) are rendered.
    el.innerHTML = '';
    String(text).split('\n').forEach(function (line) {
      var div = document.createElement('div');
      var m = line.match(/^#{1,6}\s+(.*)$/);
      var content = m ? m[1] : line;
      content.split(/(\*\*[^*]+\*\*)/).forEach(function (part) {
        if (/^\*\*[^*]+\*\*$/.test(part)) { var b = document.createElement('b'); b.textContent = part.slice(2, -2); div.appendChild(b); }
        else div.appendChild(document.createTextNode(part));
      });
      if (m) div.style.fontWeight = '700';
      if (!T.isThaana(content) && /[A-Za-z]/.test(content)) { div.dir = 'ltr'; div.style.textAlign = 'left'; }
      el.appendChild(div);
    });
  }

  async function officialMeaning(w, slug) {
    var my = ++meaningSeq;
    var body = $('rad-meaning-body');
    $('rad-meaning').classList.remove('hidden');
    $('rad-meaning-more').classList.add('hidden');
    body.innerHTML = '<span class="muted">Looking up in Radheef…</span>';
    $('rad-accessed').textContent = 'Accessed ' + new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    try {
      var r = slug ? await R.word(slug) : await R.exact(w);
      if (my !== meaningSeq) return;
      if (R.notFound(r)) {
        body.innerHTML = '';
        var p = document.createElement('div'); p.className = 'muted';
        p.textContent = '“' + w + '” is not in Radheef. If it is a real word, you can propose it to the Academy at app.radheef.mv.';
        body.appendChild(p);
        $('rad-meaning-more').classList.remove('hidden');
        return;
      }
      renderMeaningText(body, r.text || '');
    } catch (e) { if (my === meaningSeq) { $('rad-meaning').classList.add('hidden'); officialError(e); } }
  }

  on('btn-rad-close', async function () {
    var r = await R.close(dictWord);
    var list = R.entries(r).slice(0, 12);
    renderMatches(list, list.length ? 'Close words in Radheef' : 'No close words in Radheef.', true);
  });

  function officialError(e) {
    if (e.code === 'signed_out') updateRadheefUI();
    toast(e.message || String(e), true);
  }

  function updateRadheefUI() {
    var academy = dictSource === 'academy', signed = R.signedIn();
    $('rad-signin').classList.toggle('hidden', !academy || signed);
    $('rad-account').classList.toggle('hidden', !academy || !signed);
    $('dict-mv').classList.toggle('hidden', src().embed || (academy && signed));
    $('btn-dict-copy').classList.toggle('hidden', src().embed || (academy && signed));
    if (!academy || !signed) $('rad-meaning').classList.add('hidden');
  }

  on('btn-rad-signin', async function () {
    await R.signIn();
    toast('Signed in to the official Radheef');
    updateRadheefUI();
    if (dq.value.trim()) officialSearch(dq.value.trim());
  });
  // A sign-in that came back to this window (no pop-up available) is finished here.
  R.resume().then(function (done) {
    if (!done) return;
    toast('Signed in to the official Radheef');
    showTab('dict');
    updateRadheefUI();
  }).catch(function (e) { toast(e.message || String(e), true); });
  $('btn-rad-signout').addEventListener('click', async function (e) {
    e.preventDefault();
    await R.signOut();
    updateRadheefUI();
    toast('Signed out of Radheef');
  });
  document.querySelectorAll('[data-url]').forEach(function (a) {
    a.addEventListener('click', function (e) { e.preventDefault(); openUrl(a.dataset.url); });
  });
  function markMatch() {
    document.querySelectorAll('#dict-matches button').forEach(function (b) { b.classList.toggle('on', b.textContent === dictWord); });
  }

  // Dictionary sources.
  // - academy: the official Radheef. Signed in with Dhivehi ID, meanings come through the Academy's
  //   own service (mcp.radheef.io) and show here; otherwise it opens in the browser with the word copied.
  // - radheef.online: shown inside the panel.
  // - dhivehi.mv: desktop-only page with no word links, so it opens in the browser.
  var SOURCES = {
    academy: { name: 'the official Radheef', url: function () { return 'https://app.radheef.mv/'; }, embed: false,
      credit: 'Radheef © The Academy of Dhivehi Language' },
    radheef: { name: 'radheef.online', url: function (w) { return window.DhivSpell.radheefUrl(w); }, embed: true,
      credit: 'Meanings from radheef.online' },
    dhivehimv: { name: 'dhivehi.mv', url: function () { return 'https://dhivehi.mv/tools/dictionary/'; }, embed: false,
      credit: 'Dictionary by dhivehi.mv' }
  };
  var dictSource = store.get('dict.source', 'academy');
  if (!SOURCES[dictSource]) dictSource = 'academy';
  function src() { return SOURCES[dictSource]; }
  function setSource(id) {
    dictSource = id; store.set('dict.source', id);
    document.querySelectorAll('[data-src]').forEach(function (b) { b.classList.toggle('on', b.dataset.src === id); });
    var external = !src().embed;
    $('btn-dict-copy').classList.toggle('hidden', !external);
    $('dict-mv').classList.toggle('hidden', !external);
    $('btn-mv-open').textContent = 'Look up on ' + src().name + ' ↗';
    $('dict-mv-note').textContent = 'Opens ' + src().name + ' in your browser with the word copied. Paste it into its search box (Ctrl+V).';
    $('dict-credit').textContent = src().credit;
    frameWord = null;
    updateRadheefUI();
    showMeaning();
  }
  document.querySelectorAll('[data-src]').forEach(function (b) { b.addEventListener('click', function () { setSource(b.dataset.src); }); });
  function sourceUrl(w) { return src().url(w); }
  async function copyWord(w) {
    var ok = false;
    try { await navigator.clipboard.writeText(w); ok = true; } catch (e) {
      // Office's web view may block the async clipboard; fall back to a hidden textarea.
      var ta = document.createElement('textarea');
      ta.value = w; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { ok = document.execCommand('copy'); } catch (e2) { ok = false; }
      ta.remove();
    }
    if (ok) toast('Copied “' + w + '”. Paste it into the search box.');
    else toast('Copy failed. Select the word and copy it.', true);
  }

  var frameWord = '';
  function lookUp(w, slug) {
    clearTimeout(dictTimer);
    if (!w) return;
    dictWord = w;
    $('dict-word').textContent = w;
    $('dict-current').classList.remove('hidden');
    markMatch();
    if (official() && online()) { officialMeaning(w, slug); return; }
    showMeaning();
  }
  function showMeaning() {
    var offline = !online();
    $('dict-offline').classList.toggle('hidden', !offline || !dictWord);
    var external = !src().embed;
    $('dict-frame-wrap').classList.toggle('hidden', offline || external || !dictWord);
    if (offline || external) return;
    if (dictWord && frameWord !== dictWord) {
      frameWord = dictWord;
      $('dict-frame').src = window.DhivSpell.radheefUrl(dictWord);
    }
  }

  on('btn-dict-sel', async function () {
    var t = (await window.DW.getSelectionText()).trim().split(/\s+/)[0] || '';
    if (!t) throw new Error('Select a word in the document first');
    dq.value = t; await dictInput(); lookUp(t);
  });
  on('btn-dict-insert', function () { return window.DW.insert(dictWord, { font: font() }); });
  $('btn-dict-open').addEventListener('click', function () { openUrl(sourceUrl(dictWord)); });
  $('btn-dict-copy').addEventListener('click', function () { copyWord(dictWord); });
  $('btn-mv-open').addEventListener('click', async function () {
    if (dictWord) await copyWord(dictWord);
    openUrl(sourceUrl(dictWord));
  });
  $('link-fonts').addEventListener('click', function (e) { e.preventDefault(); openUrl('https://dhivehi.mv/fonts/'); });
  setSource(dictSource);

  // ---------------------------------------------------------- read aloud
  function ttsStatus(msg) { $('tts-status').textContent = msg || ''; }
  function updateTtsHint() {
    var ok = window.DhivTTS.configured();
    $('tts-controls').classList.toggle('hidden', !ok);
    $('btn-dict-listen').classList.toggle('hidden', !ok);
  }
  $('tts-url').addEventListener('input', updateTtsHint);
  async function speak(text) {
    try {
      await window.DhivTTS.speak(text, function (i, n, chunk) { ttsStatus((n > 1 ? (i + 1) + '/' + n + '  ' : '') + chunk); });
    } finally { ttsStatus(''); }
  }
  on('btn-tts-read', async function () {
    var t = await window.DW.getSelectionText();
    if (!t.trim()) throw new Error('Select the Dhivehi text to read');
    await speak(t);
  });
  $('btn-tts-stop').addEventListener('click', function () { window.DhivTTS.stop(); ttsStatus(''); });
  on('btn-dict-listen', function () { return speak(dictWord); });
  on('btn-tts-test', async function () {
    if (!$('tts-url').value.trim()) throw new Error('Enter the voice server address first');
    await speak('ހެލޯ! މިއީ ދިވެހި އަޑު. 2026');
    toast('Voice server works');
  });
  updateTtsHint();

  // ------------------------------------------------------------ offline
  function updateOnline() {
    $('offline-bar').classList.toggle('hidden', online());
    showMeaning();
  }
  window.addEventListener('online', updateOnline);
  window.addEventListener('offline', updateOnline);
  updateOnline();
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    navigator.serviceWorker.register('sw.js').then(function () {
      // Warm the word list so spell check and the dictionary are ready offline.
      window.DhivSpell.load().catch(function () {});
    }).catch(function (e) { console.warn('Offline cache unavailable:', e); });
  }

  // --------------------------------------------------------------- boot
  var startTab = store.get('tab', 'format');
  showTab(document.querySelector('.tabs [data-tab="' + startTab + '"]') ? startTab : 'format');
  if (window.Office && Office.onReady) {
    Office.onReady(function (info) {
      if (info.host !== Office.HostType.Word) toast('Open this add-in inside Microsoft Word', true);
    });
  }
})();

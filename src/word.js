/* DhivAI word.js — Word document helpers (MIT). Exposes window.DW. */
(function () {
  'use strict';
  var W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';

  // Child element order from the WordprocessingML schema (needed so Word accepts our OOXML).
  var PPR_ORDER = ['pStyle', 'keepNext', 'keepLines', 'pageBreakBefore', 'framePr', 'widowControl', 'numPr',
    'suppressLineNumbers', 'pBdr', 'shd', 'tabs', 'suppressAutoHyphens', 'kinsoku', 'wordWrap', 'overflowPunct',
    'topLinePunct', 'autoSpaceDE', 'autoSpaceDN', 'bidi', 'adjustRightInd', 'snapToGrid', 'spacing', 'ind',
    'contextualSpacing', 'mirrorIndents', 'suppressOverlap', 'jc', 'textDirection', 'textAlignment',
    'textboxTightWrap', 'outlineLvl', 'divId', 'cnfStyle', 'rPr', 'sectPr', 'pPrChange'];
  var RPR_ORDER = ['ins', 'del', 'moveFrom', 'moveTo', 'rStyle', 'rFonts', 'b', 'bCs', 'i', 'iCs', 'caps', 'smallCaps',
    'strike', 'dstrike', 'outline', 'shadow', 'emboss', 'imprint', 'noProof', 'snapToGrid', 'vanish', 'webHidden',
    'color', 'spacing', 'w', 'kern', 'position', 'sz', 'szCs', 'highlight', 'u', 'effect', 'bdr', 'shd', 'fitText',
    'vertAlign', 'rtl', 'cs', 'em', 'lang', 'eastAsianLayout', 'specVanish', 'oMath', 'rPrChange'];

  function kids(parent, name) {
    var out = [];
    for (var n = parent.firstChild; n; n = n.nextSibling) {
      if (n.nodeType === 1 && n.namespaceURI === W && n.localName === name) out.push(n);
    }
    return out;
  }
  function kid(parent, name) { return kids(parent, name)[0] || null; }

  function ensure(parent, name, order) {
    var el = kid(parent, name);
    if (el) return el;
    el = parent.ownerDocument.createElementNS(W, 'w:' + name);
    var idx = order.indexOf(name), before = null;
    for (var n = parent.firstChild; n; n = n.nextSibling) {
      if (n.nodeType === 1 && n.namespaceURI === W && order.indexOf(n.localName) > idx) { before = n; break; }
    }
    parent.insertBefore(el, before);
    return el;
  }
  function ensureFirst(parent, name) {
    var el = kid(parent, name);
    if (el) return el;
    el = parent.ownerDocument.createElementNS(W, 'w:' + name);
    parent.insertBefore(el, parent.firstChild);
    return el;
  }
  function remove(parent, name) { kids(parent, name).forEach(function (n) { parent.removeChild(n); }); }
  function setW(el, attr, val) { el.setAttributeNS(W, 'w:' + attr, val); }
  function delW(el, attr) { el.removeAttributeNS(W, attr); }

  function runText(r) {
    var t = '';
    r.getElementsByTagNameNS(W, 't').length && Array.prototype.forEach.call(r.getElementsByTagNameNS(W, 't'), function (x) { t += x.textContent; });
    return t;
  }

  function styleRun(rPr, o, hasThaana) {
    if (o.font) {
      var f = ensure(rPr, 'rFonts', RPR_ORDER);
      setW(f, 'cs', o.font); delW(f, 'cstheme');
      if (o.alsoLatin) { setW(f, 'ascii', o.font); setW(f, 'hAnsi', o.font); delW(f, 'asciiTheme'); delW(f, 'hAnsiTheme'); }
    }
    if (o.sizePt) {
      var hp = String(Math.round(o.sizePt * 2));
      setW(ensure(rPr, 'szCs', RPR_ORDER), 'val', hp);
      if (o.alsoLatin) setW(ensure(rPr, 'sz', RPR_ORDER), 'val', hp);
    } else {
      var sz = kid(rPr, 'sz');
      if (sz && !kid(rPr, 'szCs') && hasThaana) setW(ensure(rPr, 'szCs', RPR_ORDER), 'val', sz.getAttributeNS(W, 'val'));
    }
    if (o.rtl === true && hasThaana) {
      ensure(rPr, 'rtl', RPR_ORDER);
      setW(ensure(rPr, 'lang', RPR_ORDER), 'bidi', 'dv-MV');
    } else if (o.rtl === false) {
      remove(rPr, 'rtl');
    }
  }

  /**
   * Transform an OOXML package string.
   * o = { rtl: true|false|undefined, font: 'Faruma', alsoLatin: bool, sizePt: number, paragraphs: bool }
   */
  function transformOoxml(xml, o) {
    var doc = new DOMParser().parseFromString(xml, 'application/xml');
    if (doc.getElementsByTagName('parsererror').length) throw new Error('Could not read the selection');
    // Only touch the main document part, not styles/numbering.
    var parts = doc.getElementsByTagNameNS('http://schemas.microsoft.com/office/2006/xmlPackage', 'part');
    var bodies = [];
    for (var i = 0; i < parts.length; i++) {
      var name = parts[i].getAttributeNS('http://schemas.microsoft.com/office/2006/xmlPackage', 'name') || parts[i].getAttribute('pkg:name');
      if (name === '/word/document.xml') bodies.push(parts[i]);
    }
    if (!bodies.length) bodies = [doc.documentElement];

    bodies.forEach(function (root) {
      if (o.paragraphs !== false && o.rtl !== undefined) {
        Array.prototype.forEach.call(root.getElementsByTagNameNS(W, 'p'), function (p) {
          var pPr = ensureFirst(p, 'pPr');
          if (o.rtl) { var b = ensure(pPr, 'bidi', PPR_ORDER); delW(b, 'val'); } else remove(pPr, 'bidi');
          kids(pPr, 'jc').forEach(function (jc) {
            var v = jc.getAttributeNS(W, 'val');
            if (v === 'left' || v === 'right' || v === 'start' || v === 'end') pPr.removeChild(jc);
          });
          // paragraph mark formatting
          var mark = ensure(pPr, 'rPr', PPR_ORDER);
          styleRun(mark, o, !!o.rtl);
        });
      }
      Array.prototype.forEach.call(root.getElementsByTagNameNS(W, 'r'), function (r) {
        var hasThaana = window.Thaana.isThaana(runText(r));
        styleRun(ensureFirst(r, 'rPr'), o, hasThaana || (o.rtl && !/[A-Za-z]/.test(runText(r))));
      });
    });
    return new XMLSerializer().serializeToString(doc);
  }

  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

  /** Build a minimal OOXML package with RTL Thaana paragraphs. */
  function thaanaPackage(text, font) {
    font = esc(font || 'Faruma');
    var paras = String(text).split(/\r\n|\r|\n/).map(function (line) {
      return '<w:p><w:pPr><w:bidi/><w:rPr><w:rFonts w:cs="' + font + '"/><w:rtl/><w:lang w:bidi="dv-MV"/></w:rPr></w:pPr>' +
        '<w:r><w:rPr><w:rFonts w:ascii="' + font + '" w:hAnsi="' + font + '" w:cs="' + font + '"/><w:rtl/><w:lang w:bidi="dv-MV"/></w:rPr>' +
        '<w:t xml:space="preserve">' + esc(line) + '</w:t></w:r></w:p>';
    }).join('');
    return '<pkg:package xmlns:pkg="http://schemas.microsoft.com/office/2006/xmlPackage">' +
      '<pkg:part pkg:name="/_rels/.rels" pkg:contentType="application/vnd.openxmlformats-package.relationships+xml"><pkg:xmlData>' +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>' +
      '</pkg:xmlData></pkg:part>' +
      '<pkg:part pkg:name="/word/document.xml" pkg:contentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"><pkg:xmlData>' +
      '<w:document xmlns:w="' + W + '"><w:body>' + paras + '</w:body></w:document>' +
      '</pkg:xmlData></pkg:part></pkg:package>';
  }

  // Run a Word batch, explaining clearly when Office.js is unavailable (e.g. offline before it was ever cached).
  function run(fn) {
    if (typeof window.Word === 'undefined' || !window.Word.run) {
      return Promise.reject(new Error(typeof window.Office === 'undefined'
        ? "Word's add-in library couldn't load. Open DhivAI once while online so it can be saved for offline use."
        : 'Open this add-in inside Microsoft Word.'));
    }
    return window.Word.run(fn);
  }

  function api13() {
    return Office.context.requirements && Office.context.requirements.isSetSupported('WordApi', '1.3');
  }

  /** The selection, or (with WordApi 1.3) the selection grown to whole paragraphs. */
  function paragraphRange(context) {
    var sel = context.document.getSelection();
    if (!api13()) return sel;
    var ps = sel.paragraphs;
    return ps.getFirst().getRange('Whole').expandTo(ps.getLast().getRange('Whole'));
  }

  /** Replace a range with transformed OOXML and drop the stray empty paragraph Word sometimes leaves. */
  async function rewriteRange(context, range, o) {
    var ox = range.getOoxml();
    var before = null;
    if (api13()) { before = context.document.body.paragraphs; before.load('items'); }
    await context.sync();
    var newRange = range.insertOoxml(transformOoxml(ox.value, o), 'Replace');
    await context.sync();
    if (api13() && before) {
      var after = context.document.body.paragraphs; after.load('items');
      await context.sync();
      if (after.items.length === before.items.length + 1) {
        var next = newRange.paragraphs.getLast().getNextOrNullObject();
        next.load('text,isNullObject');
        await context.sync();
        if (!next.isNullObject && next.text === '') { next.delete(); await context.sync(); }
      }
    }
    return newRange;
  }

  // ------------------------------------------------------------------ API
  var DW = {
    transformOoxml: transformOoxml,
    thaanaPackage: thaanaPackage,

    getSelectionText: function () {
      return run(async function (context) {
        var sel = context.document.getSelection();
        sel.load('text');
        await context.sync();
        return sel.text || '';
      });
    },

    /** Selection text, or whole document text when nothing is selected. */
    getSelectionOrBody: function () {
      return run(async function (context) {
        var sel = context.document.getSelection();
        sel.load('text');
        await context.sync();
        if (sel.text && sel.text.trim()) return { text: sel.text, scope: 'selection' };
        var body = context.document.body; body.load('text');
        await context.sync();
        return { text: body.text, scope: 'document' };
      });
    },

    setDirection: function (rtl, font) {
      return run(async function (context) {
        await rewriteRange(context, paragraphRange(context), { rtl: rtl, font: rtl ? font : undefined });
      });
    },

    applyFont: function (font, sizePt, alsoLatin) {
      return run(async function (context) {
        var sel = context.document.getSelection();
        sel.load('text');
        await context.sync();
        var range = sel.text ? sel : paragraphRange(context);
        await rewriteRange(context, range, { rtl: true, font: font, sizePt: sizePt, alsoLatin: alsoLatin, paragraphs: true });
      });
    },

    /**
     * Insert text at the selection.
     * opts: { location: 'Replace'|'After', thaana: bool, font }
     */
    insert: function (text, opts) {
      opts = opts || {};
      var loc = opts.location || 'Replace';
      var thaana = opts.thaana !== undefined ? opts.thaana : window.Thaana.isThaana(text);
      return run(async function (context) {
        var sel = context.document.getSelection();
        var range;
        if (thaana) {
          range = sel.insertOoxml(thaanaPackage(text, opts.font), loc);
        } else {
          range = sel.insertText(text, loc);
        }
        await context.sync();
        if (thaana && api13()) {
          // Make the surrounding paragraph RTL when it is mostly Thaana.
          var ps = range.paragraphs; ps.load('items/text');
          await context.sync();
          for (var i = 0; i < ps.items.length; i++) {
            var t = ps.items[i].text, th = (t.match(/[ހ-޿]/g) || []).length, la = (t.match(/[A-Za-z]/g) || []).length;
            if (th > la) {
              await rewriteRange(context, ps.items[i].getRange('Whole'), { rtl: true, paragraphs: true });
            }
          }
        }
        range.select('End');
        await context.sync();
      });
    },

    /** Replace selected text via a converter function (keeps paragraph breaks). */
    convertSelection: async function (fn) {
      var text = await DW.getSelectionText();
      if (!text) throw new Error('Select some text first');
      var out = fn(text.replace(/\r/g, '\n')).replace(/\n$/, '');
      await DW.insert(out, { location: 'Replace' });
      return out;
    },

    /** Find a word in the document and select it. */
    findAndSelect: function (word) {
      return run(async function (context) {
        var res = context.document.body.search(word, { matchWholeWord: true });
        res.load('items');
        await context.sync();
        if (!res.items.length) throw new Error('Not found');
        res.items[0].select();
        await context.sync();
      });
    },

    highlightWords: function (words, color) {
      return run(async function (context) {
        var lists = words.slice(0, 200).map(function (w) {
          var r = context.document.body.search(w, { matchWholeWord: true }); r.load('items'); return r;
        });
        await context.sync();
        lists.forEach(function (r) { r.items.forEach(function (it) { it.font.highlightColor = color; }); });
        await context.sync();
      });
    },

    replaceWord: function (from, to) {
      return run(async function (context) {
        var res = context.document.body.search(from, { matchWholeWord: true });
        res.load('items');
        await context.sync();
        res.items.forEach(function (it) { it.insertText(to, 'Replace'); });
        await context.sync();
        return res.items.length;
      });
    }
  };

  window.DW = DW;
})();

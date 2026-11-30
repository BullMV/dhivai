/* DhivAI ocr.js — image to Dhivehi text. Gemini / Cloud Vision with the user's key, Tesseract.js fallback. MIT. */
(function () {
  'use strict';
  // Bundled locally so OCR works offline (Tesseract.js 5.1.1, Apache-2.0; div/eng data from tessdata, Apache-2.0).
  function local(p) { return new URL('vendor/tesseract/' + p, location.href).href; }
  var TESSERACT_URL = local('tesseract.min.js');
  var tessWorker = null;

  function fileToBase64(file) {
    return new Promise(function (resolve, reject) {
      var r = new FileReader();
      r.onload = function () { resolve(String(r.result).split(',')[1]); };
      r.onerror = function () { reject(new Error('Could not read the image')); };
      r.readAsDataURL(file);
    });
  }

  var OCR_PROMPT = 'Transcribe all text in this image exactly as written. The text is mostly Dhivehi in Thaana script and may contain English and numbers. ' +
    'Keep line breaks and reading order (Thaana reads right to left). Output only the transcribed text, nothing else.';

  async function viaGemini(file) {
    var data = await fileToBase64(file);
    return window.DhivAI.gemini([{ text: OCR_PROMPT }, { inline_data: { mime_type: file.type || 'image/png', data: data } }],
      { temperature: 0, system: 'You are a precise OCR engine for Dhivehi (Thaana) and English documents.' });
  }

  async function viaClaude(file) {
    var data = await fileToBase64(file);
    var type = /^image\/(png|jpeg|gif|webp)$/.test(file.type) ? file.type : 'image/png';
    return window.DhivAI.claude([
      { type: 'image', source: { type: 'base64', media_type: type, data: data } },
      { type: 'text', text: OCR_PROMPT }
    ], { system: 'You are a precise OCR engine for Dhivehi (Thaana) and English documents.' });
  }

  async function viaVision(file) {
    var key = window.DhivAI.settings().visionKey;
    if (!key) throw new Error('Add a Google Vision key in AI → AI options, or use Gemini.');
    var data = await fileToBase64(file);
    var res = await fetch('https://vision.googleapis.com/v1/images:annotate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': key },
      body: JSON.stringify({ requests: [{ image: { content: data }, features: [{ type: 'DOCUMENT_TEXT_DETECTION' }], imageContext: { languageHints: ['dv', 'en'] } }] })
    });
    var j = await res.json();
    if (!res.ok || (j.responses && j.responses[0] && j.responses[0].error)) {
      throw new Error((j.error && j.error.message) || (j.responses[0].error.message) || 'Vision request failed');
    }
    var a = j.responses[0];
    return (a.fullTextAnnotation && a.fullTextAnnotation.text) || '';
  }

  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      if (window.Tesseract) return resolve();
      var s = document.createElement('script');
      s.src = src; s.onload = resolve; s.onerror = function () { reject(new Error('Could not load the offline OCR engine')); };
      document.head.appendChild(s);
    });
  }

  var progressCb = null, workers = {};
  function getWorker(lang) {
    if (!workers[lang]) {
      workers[lang] = window.Tesseract.createWorker(lang, 1 /* LSTM only */, {
        workerPath: local('worker.min.js'),
        corePath: local('core/'),
        langPath: local('lang'),
        cacheMethod: 'none',
        logger: function (m) { if (progressCb && m.status) progressCb(m.status + (m.progress ? ' ' + Math.round(m.progress * 100) + '%' : '')); }
      });
      workers[lang].catch(function () { delete workers[lang]; });
    }
    return workers[lang];
  }
  // Mixing 'div+eng' makes Tesseract read Thaana as English, so read Dhivehi first and fall back to English.
  async function viaTesseract(file, onProgress) {
    await loadScript(TESSERACT_URL);
    progressCb = onProgress;
    var dv = (await (await getWorker('div')).recognize(file)).data;
    var chars = dv.text.replace(/\s/g, ''), thaana = (chars.match(/[ހ-޿]/g) || []).length;
    if (chars && thaana / chars.length >= 0.5) return dv.text;          // mostly Thaana: trust the Dhivehi model
    var en = (await (await getWorker('eng')).recognize(file)).data;
    return en.confidence >= 60 || !thaana ? en.text : dv.text;
  }

  /** engine: auto | gemini | vision | tesseract */
  async function recognize(file, engine, onProgress) {
    if (!file) throw new Error('Choose an image first');
    var s = window.DhivAI.settings();
    var online = navigator.onLine !== false;
    if (!online && engine !== 'tesseract') {
      if (engine === 'auto' && onProgress) onProgress('Offline: using the built-in OCR engine…');
      if (engine !== 'auto') throw new Error('You are offline. Choose "Tesseract" to read the image without internet.');
      return viaTesseract(file, onProgress);
    }
    if (engine === 'gemini') return viaGemini(file);
    if (engine === 'vision') return viaVision(file);
    if (engine === 'tesseract') return viaTesseract(file, onProgress);
    if (s.provider === 'claude' && s.claudeKey) return viaClaude(file);
    if (s.geminiKey) return viaGemini(file);
    if (s.visionKey) return viaVision(file);
    return viaTesseract(file, onProgress);
  }

  window.DhivOCR = { recognize: recognize };
})();

/* DhivAI tts.js — "Read aloud" through a Dhivehi voice server the user runs themselves. MIT.
 *
 * DhivAI ships no voice models. Compatible with DhivehiTTS-http (github.com/ashraq1455/DhivehiTTS-http),
 * which serves the Dhivehi.ai models at GET /predict/?text=…&voice=female|male&speed=0.9 and returns WAV.
 * Any other server works with a URL template containing {text}, {voice} and {speed}.
 */
(function () {
  'use strict';
  var T = window.Thaana;

  function settings() {
    var g = function (k, d) { try { return localStorage.getItem('dhivai.' + k) || d; } catch (e) { return d; } };
    return { url: g('tts.url', '').trim(), voice: g('tts.voice', 'female'), speed: parseFloat(g('tts.speed', '0.9')) || 0.9 };
  }
  function configured() { return !!settings().url; }

  function buildUrl(s, text) {
    var base = s.url;
    if (!/^https?:\/\//i.test(base)) base = 'http://' + base;
    if (base.indexOf('{text}') >= 0) {
      return base.replace('{text}', encodeURIComponent(text)).replace('{voice}', encodeURIComponent(s.voice)).replace('{speed}', String(s.speed));
    }
    return base.replace(/\/+$/, '').replace(/\/predict$/, '') + '/predict/?text=' + encodeURIComponent(text) +
      '&voice=' + encodeURIComponent(s.voice) + '&speed=' + s.speed;
  }

  var session = 0, current = null;

  function stop() {
    session++;
    if (current) { try { current.pause(); current.removeAttribute('src'); current.load(); } catch (e) { /* ignore */ } }
    current = null;
  }

  function load(url) {
    var a = new Audio();
    a.preload = 'auto';
    a.src = url;
    return a;
  }

  function playOne(audio, id) {
    return new Promise(function (resolve, reject) {
      if (id !== session) return resolve(false);
      current = audio;
      audio.onended = function () { resolve(true); };
      audio.onerror = function () {
        reject(new Error('The voice server did not answer. Check that it is running at ' + settings().url + ' (Format → Read aloud → Voice setup).'));
      };
      var p = audio.play();
      if (p && p.catch) p.catch(function (e) { if (e && e.name !== 'AbortError') reject(e); });
    });
  }

  /**
   * Read text aloud. onProgress(index, total, chunkText) is called before each piece.
   * Resolves when finished or stopped.
   */
  async function speak(text, onProgress) {
    var s = settings();
    if (!s.url) throw new Error('Read aloud needs a Dhivehi voice server. Set it up in Format → Read aloud → Voice setup.');
    var chunks = T.speechChunks(T.forSpeech(text));
    if (!chunks.length) throw new Error('No Dhivehi text to read. Select some Thaana text first.');
    stop();
    var id = session;
    var next = load(buildUrl(s, chunks[0]));
    for (var i = 0; i < chunks.length; i++) {
      if (id !== session) return false;
      var cur = next;
      next = i + 1 < chunks.length ? load(buildUrl(s, chunks[i + 1])) : null; // fetch the next piece while this one plays
      if (onProgress) onProgress(i, chunks.length, chunks[i]);
      var ok = await playOne(cur, id);
      if (!ok) return false;
    }
    current = null;
    return true;
  }

  window.DhivTTS = { settings: settings, configured: configured, speak: speak, stop: stop, buildUrl: buildUrl };
})();

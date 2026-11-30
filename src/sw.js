/* DhivAI service worker — keeps the add-in working offline. MIT.
 * - Everything DhivAI ships is saved on install (cache first, refreshed in the background).
 * - Office.js from Microsoft's CDN is network first, with the last copy kept for offline use.
 * - AI, OCR and Radheef requests are never cached; they simply need internet.
 */
'use strict';
var VERSION = 'dhivai-v9';
var SHELL = [
  'taskpane.html', 'taskpane.css', 'taskpane.js', 'thaana.js', 'word.js', 'ai.js', 'ocr.js', 'spell.js', 'tts.js', 'radheef.js', 'auth.html',
  'data/islands.js', 'data/dhivehi-words.txt',
  'vendor/tesseract/tesseract.min.js', 'vendor/tesseract/worker.min.js',
  'vendor/tesseract/core/tesseract-core-lstm.wasm.js', 'vendor/tesseract/core/tesseract-core-simd-lstm.wasm.js',
  'vendor/tesseract/lang/div.traineddata.gz', 'vendor/tesseract/lang/eng.traineddata.gz',
  '../assets/fonts/NotoSansThaana-Regular.ttf', '../assets/fonts/NotoSansThaana-Bold.ttf',
  '../assets/icons/icon-16.png', '../assets/icons/icon-32.png', '../assets/icons/icon-64.png', '../assets/icons/icon-80.png'
];
var OFFICE_CDN = 'https://appsforoffice.microsoft.com/';
var RUNTIME = VERSION + '-office';

self.addEventListener('install', function (event) {
  event.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(SHELL); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (event) {
  event.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k.indexOf(VERSION) !== 0; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

function stripSearch(req) { var u = new URL(req.url); u.search = ''; return u.href; }

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);

  if (url.origin === self.location.origin) {
    // Cache first, update in the background (stale-while-revalidate).
    event.respondWith(caches.open(VERSION).then(function (cache) {
      return cache.match(stripSearch(req)).then(function (hit) {
        var net = fetch(req).then(function (res) {
          if (res && res.ok) cache.put(stripSearch(req), res.clone());
          return res;
        }).catch(function () { return hit || new Response('Offline', { status: 503, statusText: 'Offline' }); });
        if (hit) { event.waitUntil(net.catch(function () {})); return hit; }
        return net;
      });
    }));
    return;
  }

  if (req.url.indexOf(OFFICE_CDN) === 0) {
    // Network first so Office updates arrive; last good copy when offline.
    event.respondWith(caches.open(RUNTIME).then(function (cache) {
      return fetch(req).then(function (res) {
        if (res && (res.ok || res.type === 'opaque')) cache.put(req, res.clone());
        return res;
      }).catch(function () {
        return cache.match(req).then(function (hit) { return hit || Response.error(); });
      });
    }));
  }
  // Everything else (AI APIs, Radheef) goes straight to the network.
});

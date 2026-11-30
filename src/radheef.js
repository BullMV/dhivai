/* DhivAI radheef.js — the official Radheef dictionary (The Academy of Dhivehi Language) through its
 * MCP service at mcp.radheef.io. MIT (this code only; Radheef's content belongs to the Academy).
 *
 * Each person signs in with their own Dhivehi ID (OAuth 2.1 + PKCE, dynamic client registration).
 * Their token stays in this add-in's local storage on their computer. DhivAI has no server and no
 * shared key, and acts only as that person's own agent.
 *
 * Following the Radheef access terms (https://radheef.io/terms):
 *  - one lookup at a time, only when the person asks (no list-all, no crawling);
 *  - answers are kept in memory for the current task only, never saved or added to DhivAI's word list;
 *  - meanings are shown exactly as supplied, credited "Radheef — The Academy of Dhivehi Language".
 */
(function () {
  'use strict';

  var PROTOCOL = '2025-06-18';
  var SCOPE = 'dict:read';
  var KEY = 'dhivai.radheef.';

  function ls(k, v) {
    try {
      if (arguments.length === 1) return localStorage.getItem(KEY + k);
      if (v === null) localStorage.removeItem(KEY + k); else localStorage.setItem(KEY + k, v);
    } catch (e) { return null; }
  }
  // Overridable only for local testing (same-origin storage): dhivai.radheef.base
  function base() { return (ls('base') || 'https://mcp.radheef.io').replace(/\/+$/, ''); }
  function mcpUrl() { return base() + '/mcp'; }
  function redirectUri() { return new URL('auth.html', location.href.split(/[?#]/)[0]).href; }

  // ------------------------------------------------------------- helpers
  function b64url(bytes) {
    var s = ''; for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function randomString(n) { var a = new Uint8Array(n); crypto.getRandomValues(a); return b64url(a); }
  async function sha256(text) { return b64url(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)))); }
  function form(obj) { return Object.keys(obj).filter(function (k) { return obj[k] != null; }).map(function (k) { return encodeURIComponent(k) + '=' + encodeURIComponent(obj[k]); }).join('&'); }
  function err(msg, code) { var e = new Error(msg); if (code) e.code = code; return e; }
  function offline() { return navigator.onLine === false; }

  var metaPromise = null;
  function metadata() {
    if (!metaPromise) {
      metaPromise = fetch(base() + '/.well-known/oauth-authorization-server').then(function (r) {
        if (!r.ok) throw err('Radheef sign-in is not available right now (' + r.status + ').');
        return r.json();
      }).catch(function (e) { metaPromise = null; throw e; });
    }
    return metaPromise;
  }

  // ---------------------------------------------------- client + tokens
  async function ensureClient(meta, redirect) {
    var saved = null;
    try { saved = JSON.parse(ls('client') || 'null'); } catch (e) { saved = null; }
    if (saved && saved.client_id && saved.redirect === redirect && saved.base === base()) return saved.client_id;
    var res = await fetch(meta.registration_endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        client_name: 'DhivAI (Microsoft Word add-in)',
        client_uri: new URL('../', redirect).href,
        redirect_uris: [redirect],
        grant_types: ['authorization_code', 'refresh_token'],
        response_types: ['code'],
        token_endpoint_auth_method: 'none',
        scope: SCOPE
      })
    });
    var body = await res.json().catch(function () { return {}; });
    if (!res.ok || !body.client_id) throw err('Could not register DhivAI with Radheef: ' + (body.error_description || body.error || res.status));
    ls('client', JSON.stringify({ client_id: body.client_id, redirect: redirect, base: base() }));
    return body.client_id;
  }

  function loadToken() { try { return JSON.parse(ls('token') || 'null'); } catch (e) { return null; } }
  function saveToken(t, prev) {
    var tok = {
      access_token: t.access_token,
      refresh_token: t.refresh_token || (prev && prev.refresh_token) || null,
      expires_at: t.expires_in ? Date.now() + t.expires_in * 1000 : null
    };
    ls('token', JSON.stringify(tok));
    return tok;
  }

  async function tokenRequest(params) {
    var meta = await metadata();
    var res = await fetch(meta.token_endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'Accept': 'application/json' },
      body: form(params)
    });
    var body = await res.json().catch(function () { return {}; });
    // A registration Radheef no longer knows: forget it so the next sign-in registers once more.
    if (body.error === 'invalid_client') ls('client', null);
    if (!res.ok || !body.access_token) throw err(body.error_description || body.error || ('Sign-in failed (' + res.status + ')'), body.error);
    return body;
  }

  var refreshing = null;
  async function refresh(tok) {
    if (!tok || !tok.refresh_token) { signOutLocal(); throw err('Your Radheef sign-in has ended. Sign in again.', 'signed_out'); }
    if (!refreshing) {
      var client = JSON.parse(ls('client') || '{}');
      refreshing = tokenRequest({ grant_type: 'refresh_token', refresh_token: tok.refresh_token, client_id: client.client_id, resource: mcpUrl() })
        .then(function (t) { return saveToken(t, tok); })
        .catch(function (e) { signOutLocal(); throw err('Your Radheef sign-in has ended. Sign in again.', 'signed_out'); })
        .finally(function () { refreshing = null; });
    }
    return refreshing;
  }

  async function accessToken(force) {
    var tok = loadToken();
    if (!tok) throw err('Sign in with Dhivehi ID to use the official Radheef.', 'signed_out');
    if (force || (tok.expires_at && Date.now() > tok.expires_at - 60000)) tok = await refresh(tok);
    return tok.access_token;
  }

  // ------------------------------------------------------------ sign-in
  /** Opens the sign-in window: an Office dialog in Word, a popup in a normal browser. */
  function openAuthWindow(authorizeUrl) {
    var start = new URL('auth.html', location.href.split(/[?#]/)[0]);
    start.searchParams.set('start', authorizeUrl);
    return new Promise(function (resolve, reject) {
      var ui = window.Office && Office.context && Office.context.ui;
      if (ui && ui.displayDialogAsync) {
        ui.displayDialogAsync(start.href, { height: 75, width: 40, promptBeforeOpen: false }, function (res) {
          if (res.status !== Office.AsyncResultStatus.Succeeded) return reject(err('Could not open the sign-in window: ' + res.error.message));
          var dlg = res.value, done = false;
          dlg.addEventHandler(Office.EventType.DialogMessageReceived, function (a) {
            done = true; dlg.close();
            try { resolve(JSON.parse(a.message)); } catch (e) { reject(err('Sign-in returned an unexpected answer.')); }
          });
          dlg.addEventHandler(Office.EventType.DialogEventReceived, function (a) {
            if (!done) reject(err(a.error === 12006 ? 'Sign-in was cancelled.' : 'The sign-in window had a problem (' + a.error + ').'));
          });
        });
        return;
      }
      var w = window.open(start.href, 'dhivai-radheef-signin', 'width=520,height=720');
      if (!w) { location.href = start.href; return; } // no pop-ups: sign in in this window, resume() finishes
      if (w === window || w.closed === undefined) return;
      var timer = setInterval(function () {
        if (w.closed) { clearInterval(timer); window.removeEventListener('message', onMsg); reject(err('Sign-in was cancelled.')); }
      }, 700);
      function onMsg(e) {
        if (e.origin !== location.origin || !e.data || e.data.type !== 'dhivai-auth') return;
        clearInterval(timer); window.removeEventListener('message', onMsg); resolve(e.data);
      }
      window.addEventListener('message', onMsg);
    });
  }

  async function signIn() {
    if (offline()) throw err('You are offline. Signing in to Radheef needs internet.');
    var meta = await metadata();
    var redirect = redirectUri();
    var clientId = await ensureClient(meta, redirect);
    var verifier = randomString(48), state = randomString(16);
    var url = meta.authorization_endpoint + '?' + form({
      response_type: 'code', client_id: clientId, redirect_uri: redirect, scope: SCOPE, state: state,
      code_challenge: await sha256(verifier), code_challenge_method: 'S256', resource: mcpUrl()
    });
    // Kept briefly so sign-in can finish even if the browser had to use this same window (no pop-up).
    ls('pending', JSON.stringify({ verifier: verifier, state: state, client_id: clientId, redirect: redirect, at: Date.now() }));
    var r;
    try { r = await openAuthWindow(url); }
    catch (e) {
      // Cancelled without an answer twice in a row: the registration may be stale, so register afresh next time.
      var fails = Number(ls('fails') || 0) + 1;
      if (fails >= 2) { ls('client', null); fails = 0; }
      ls('fails', String(fails));
      throw e;
    }
    ls('fails', null);
    return finish(r);
  }

  async function finish(r) {
    var p = null;
    try { p = JSON.parse(ls('pending') || 'null'); } catch (e) { p = null; }
    ls('pending', null);
    if (!p || Date.now() - p.at > 15 * 60 * 1000) throw err('Sign-in took too long. Please try again.');
    var meta = await metadata();
    if (r.error) throw err(r.error === 'access_denied' ? 'Sign-in was cancelled.' : (r.error_description || r.error));
    if (!r.code || r.state !== p.state) throw err('Sign-in did not complete. Please try again.');
    if (r.iss && meta.issuer && r.iss !== meta.issuer) throw err('Sign-in answered from an unexpected server. Stopped for safety.');
    var tok = await tokenRequest({ grant_type: 'authorization_code', code: r.code, redirect_uri: p.redirect, client_id: p.client_id, code_verifier: p.verifier, resource: mcpUrl() });
    saveToken(tok);
    session = null; initPromise = null; tools = null;
    return true;
  }

  /** Finish a sign-in that returned to this window instead of a pop-up. Returns true if one was finished. */
  async function resume() {
    var raw = ls('result');
    if (!raw) return false;
    ls('result', null);
    var r; try { r = JSON.parse(raw); } catch (e) { return false; }
    await finish(r);
    return true;
  }

  function signOutLocal() { ls('token', null); session = null; initPromise = null; tools = null; }
  async function signOut() {
    var tok = loadToken();
    signOutLocal();
    try { // revoke on the server too (best effort)
      var meta = await metadata(), client = JSON.parse(ls('client') || '{}');
      if (tok && meta.revocation_endpoint) {
        await fetch(meta.revocation_endpoint, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: form({ token: tok.refresh_token || tok.access_token, client_id: client.client_id }) });
      }
    } catch (e) { /* already signed out locally */ }
  }

  function signedIn() { return !!loadToken(); }

  // ---------------------------------------------------------- MCP calls
  var session = null, initPromise = null, tools = null, seq = 0;

  /** Read a JSON-RPC answer from a JSON or text/event-stream response. */
  async function readRpc(res, id) {
    var type = res.headers.get('content-type') || '';
    var text = await res.text();
    if (type.indexOf('text/event-stream') >= 0) {
      var found = null;
      text.split(/\r?\n\r?\n/).forEach(function (evt) {
        var data = evt.split(/\r?\n/).filter(function (l) { return l.indexOf('data:') === 0; }).map(function (l) { return l.slice(5).replace(/^ /, ''); }).join('\n');
        if (!data) return;
        try { var msg = JSON.parse(data); if (msg && (msg.id === id || (id == null && !found))) found = msg; } catch (e) { /* not JSON */ }
      });
      return found;
    }
    if (!text) return null;
    try { return JSON.parse(text); } catch (e) { throw err('Radheef sent an unexpected answer.'); }
  }

  async function post(body, retried) {
    if (offline()) throw err('You are offline. The official Radheef needs internet.', 'offline');
    var token = await accessToken(false);
    var headers = { 'Content-Type': 'application/json', 'Accept': 'application/json, text/event-stream', 'Authorization': 'Bearer ' + token };
    if (session) headers['Mcp-Session-Id'] = session;
    if (body.method !== 'initialize') headers['MCP-Protocol-Version'] = PROTOCOL;
    var res = await fetch(mcpUrl(), { method: 'POST', headers: headers, body: JSON.stringify(body) });
    if (res.status === 401 && !retried) { await accessToken(true); return post(body, true); }
    if (res.status === 401) { signOutLocal(); throw err('Your Radheef sign-in has ended. Sign in again.', 'signed_out'); }
    if (res.status === 404 && session && !retried && body.method !== 'initialize') {
      session = null; initPromise = null; await init(); return post(body, true); // session expired
    }
    if (res.status === 429) throw err('You have reached your Radheef allowance for now. Try again later.', 'limit');
    if (!res.ok && res.status !== 202) {
      var t = ''; try { t = (await res.text()).slice(0, 200); } catch (e) { /* ignore */ }
      throw err('Radheef could not answer (' + res.status + ')' + (t ? ': ' + t : ''));
    }
    var sid = res.headers.get('mcp-session-id');
    if (sid) session = sid;
    if (body.id == null) return null;
    var msg = await readRpc(res, body.id);
    if (!msg) throw err('Radheef sent no answer.');
    if (msg.error) throw err(msg.error.message || 'Radheef reported an error.', msg.error.code);
    return msg.result;
  }

  function init() {
    if (!initPromise) {
      initPromise = (async function () {
        await post({ jsonrpc: '2.0', id: ++seq, method: 'initialize', params: {
          protocolVersion: PROTOCOL, capabilities: {}, clientInfo: { name: 'DhivAI', version: '0.1.0' } } });
        await post({ jsonrpc: '2.0', method: 'notifications/initialized' });
      })().catch(function (e) { initPromise = null; throw e; });
    }
    return initPromise;
  }

  async function listTools() {
    if (tools) return tools;
    await init();
    var r = await post({ jsonrpc: '2.0', id: ++seq, method: 'tools/list', params: {} });
    tools = {};
    (r && r.tools || []).forEach(function (t) { tools[t.name] = t; });
    return tools;
  }

  // Build arguments from the tool's own schema, so DhivAI keeps working if parameter names change.
  var PREFERRED = ['query', 'q', 'word', 'term', 'text', 'headword', 'slug', 'input', 'search'];
  function buildArgs(tool, value, extra) {
    var schema = (tool && tool.inputSchema) || {}, props = schema.properties || {}, req = schema.required || [];
    var args = {}, key = null;
    if (extra && extra.slug && props.slug) key = 'slug';
    if (!key) for (var i = 0; i < PREFERRED.length && !key; i++) if (props[PREFERRED[i]]) key = PREFERRED[i];
    if (!key) key = req.filter(function (k) { return !props[k] || props[k].type === 'string'; })[0] || Object.keys(props)[0] || 'query';
    args[key] = value;
    Object.keys(props).forEach(function (k) {
      if (k === key) return;
      var p = props[k];
      if (extra && extra.english && /^(script|lang|language)$/.test(k)) args[k] = 'en';
      else if (extra && extra.mode && Array.isArray(p.enum)) {
        var hit = p.enum.filter(function (v) { return String(v).toLowerCase().indexOf(extra.mode) >= 0; })[0];
        if (hit) args[k] = hit;
      } else if (extra && extra.limit && /^(limit|max|count|max_results)$/.test(k)) args[k] = extra.limit;
    });
    return args;
  }

  async function call(name, value, extra) {
    var all = await listTools();
    var tool = all[name];
    if (!tool) throw err('This Radheef feature is not available (' + name + ').');
    var r = await post({ jsonrpc: '2.0', id: ++seq, method: 'tools/call', params: { name: name, arguments: buildArgs(tool, value, extra) } });
    var text = (r && r.content || []).filter(function (c) { return c.type === 'text'; }).map(function (c) { return c.text; }).join('\n\n');
    var data = r && r.structuredContent;
    if (!data && text) { try { data = JSON.parse(text); } catch (e) { data = null; } }
    if (r && r.isError && /allowance|limit|quota|too many/i.test(text)) throw err(text, 'limit');
    return { text: text, data: data, isError: !!(r && r.isError) };
  }

  // ------------------------------------------------- result helpers
  var WORD_KEYS = ['headword', 'word', 'title', 'term', 'lemma', 'dv', 'thaana', 'name'];
  var SLUG_KEYS = ['slug', 'id', 'key', 'word_id'];
  /** Pull {word, slug} pairs out of a search answer, whatever its exact shape. */
  function entries(result) {
    var out = [], seen = {};
    (function walk(v, depth) {
      if (!v || depth > 5) return;
      if (Array.isArray(v)) { v.forEach(function (x) { walk(x, depth + 1); }); return; }
      if (typeof v === 'string') return;
      if (typeof v === 'object') {
        var w = null, s = null;
        WORD_KEYS.forEach(function (k) { if (!w && typeof v[k] === 'string' && /[ހ-޿A-Za-z]/.test(v[k])) w = v[k]; });
        SLUG_KEYS.forEach(function (k) { if (!s && (typeof v[k] === 'string' || typeof v[k] === 'number')) s = String(v[k]); });
        if (w && !seen[w + '|' + s]) { seen[w + '|' + s] = 1; out.push({ word: w, slug: s }); }
        Object.keys(v).forEach(function (k) { if (typeof v[k] === 'object') walk(v[k], depth + 1); });
      }
    })(result.data, 0);
    if (!out.length && result.text) {
      // Plain-text answers: Thaana words, one per line or list item.
      (result.text.match(/[ހ-ޱ]+/g) || []).forEach(function (w) { if (!seen[w]) { seen[w] = 1; out.push({ word: w, slug: null }); } });
    }
    return out;
  }

  function notFound(result) {
    if (result.isError) return true;
    var t = (result.text || '').toLowerCase();
    if (/not found|no (entry|entries|match|results)|isn't in|is not in|ނުފެނުނު/.test(t)) return true;
    if (result.data && typeof result.data === 'object' && (result.data.found === false || result.data.exists === false)) return true;
    return false;
  }

  var api = {
    signedIn: signedIn,
    signIn: signIn,
    resume: resume,
    signOut: signOut,
    listTools: listTools,
    call: call,
    entries: entries,
    notFound: notFound,
    search: function (q, english) { return call(english ? 'search_words' : 'search_words', q, english ? { english: true, mode: 'start' } : { mode: 'start' }); },
    word: function (slug) { return call('get_word', slug, { slug: true }); },
    exact: function (w) { return call('exact_word', w); },
    english: function (w) { return call('english_to_dhivehi', w); },
    close: function (w) { return call('close_matches', w); },
    attribution: 'Radheef — The Academy of Dhivehi Language',
    homepage: 'https://radheef.mv',
    _buildArgs: buildArgs
  };
  window.RadheefOfficial = api;
})();

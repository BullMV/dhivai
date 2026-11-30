/* DhivAI ai.js — bring-your-own-key AI helper (Gemini default, Claude optional). MIT. */
(function () {
  'use strict';

  var SYSTEM = [
    'You are DhivAI, an expert editor and translator for Dhivehi (the language of the Maldives), written in Thaana script.',
    'Write natural, correct modern Dhivehi in Thaana (not Latin transliteration) unless asked for English.',
    'Use Dhivehi punctuation (، ؛ ؟) in Dhivehi text.',
    'Return ONLY the resulting text. No explanations, no quotes, no markdown, no headings unless the task needs them.'
  ].join(' ');

  var TASKS = {
    improve: 'Improve the clarity, flow and word choice of this text. Keep its language and meaning:',
    grammar: 'Correct all spelling, grammar and punctuation mistakes in this text. Change nothing else:',
    formal: 'Rewrite this text in a formal, official register suitable for government or business documents. Keep its language:',
    simplify: 'Rewrite this text in simple, easy-to-read language. Keep its language:',
    summarize: 'Summarize this text in a few sentences, in the same language as the text:',
    to_dv: 'Translate this text into natural Dhivehi (Thaana script):',
    to_en: 'Translate this text into natural English:',
    letter: 'Turn this into a properly formatted official Maldivian letter in Dhivehi (with reference line, date line, salutation, body and closing). Use placeholders like [ނަން] where details are missing:'
  };

  function settings() {
    var g = function (k, d) { try { return localStorage.getItem('dhivai.' + k) || d; } catch (e) { return d; } };
    return {
      provider: g('provider', 'gemini'),
      geminiKey: g('key.gemini', ''),
      geminiModel: g('model.gemini', 'gemini-2.5-flash'),
      claudeKey: g('key.claude', ''),
      claudeModel: g('model.claude', 'claude-sonnet-5-5'),
      visionKey: g('key.vision', '')
    };
  }

  function hasKey() {
    var s = settings();
    return s.provider === 'claude' ? !!s.claudeKey : !!s.geminiKey;
  }

  async function readError(res) {
    var t = '';
    try { var j = await res.json(); t = (j.error && (j.error.message || j.error.type)) || JSON.stringify(j); } catch (e) { t = res.statusText; }
    if (res.status === 400 && /API key/i.test(t)) t = 'The API key was rejected. Check it in AI → AI options.';
    if (res.status === 401 || res.status === 403) t = 'The API key was rejected (' + res.status + '). Check it in AI → AI options.';
    if (res.status === 429) t = 'Rate limit reached. Wait a minute and try again. (' + t + ')';
    return new Error(t);
  }

  /** parts: array of {text} or {inline_data:{mime_type,data}} */
  async function gemini(parts, opts) {
    var s = settings();
    if (!s.geminiKey) throw new Error('Add your free Gemini key on the AI tab first.');
    var url = 'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(s.geminiModel) + ':generateContent';
    var res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': s.geminiKey },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: (opts && opts.system) || SYSTEM }] },
        contents: [{ role: 'user', parts: parts }],
        generationConfig: { temperature: (opts && opts.temperature) != null ? opts.temperature : 0.4 }
      })
    });
    if (!res.ok) throw await readError(res);
    var j = await res.json();
    var c = j.candidates && j.candidates[0];
    if (!c || !c.content) throw new Error('No answer (' + ((c && c.finishReason) || (j.promptFeedback && j.promptFeedback.blockReason) || 'empty') + ')');
    return c.content.parts.map(function (p) { return p.text || ''; }).join('').trim();
  }

  /** content: string or Claude content blocks */
  async function claude(content, opts) {
    var s = settings();
    if (!s.claudeKey) throw new Error('Add your Claude key in AI → AI options first.');
    var res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': s.claudeKey,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true'
      },
      body: JSON.stringify({
        model: s.claudeModel,
        max_tokens: 4096,
        system: (opts && opts.system) || SYSTEM,
        messages: [{ role: 'user', content: content }]
      })
    });
    if (!res.ok) throw await readError(res);
    var j = await res.json();
    return (j.content || []).filter(function (b) { return b.type === 'text'; }).map(function (b) { return b.text; }).join('').trim();
  }

  function requireOnline() {
    if (navigator.onLine === false) throw new Error('You are offline. The AI helper needs internet. Spell check, conversion, dates and the other tools still work.');
  }

  async function ask(prompt, opts) {
    requireOnline();
    return settings().provider === 'claude' ? claude(prompt, opts) : gemini([{ text: prompt }], opts);
  }

  function clean(s) {
    // Strip accidental code fences / surrounding quotes.
    return String(s).replace(/^```[a-z]*\n?|\n?```$/g, '').replace(/^["“](.*)["”]$/s, '$1').trim();
  }

  async function runTask(task, text) {
    if (!TASKS[task]) throw new Error('Unknown task');
    if (!text || !text.trim()) throw new Error('Select some text in the document first.');
    return clean(await ask(TASKS[task] + '\n\n' + text));
  }

  async function write(instruction) {
    if (!instruction || !instruction.trim()) throw new Error('Describe what to write.');
    return clean(await ask('Write the following. If the request does not say which language, write in Dhivehi (Thaana).\n\n' + instruction, { temperature: 0.7 }));
  }

  window.DhivAI = { settings: settings, hasKey: hasKey, gemini: gemini, claude: claude, ask: ask, runTask: runTask, write: write, TASKS: TASKS };
})();

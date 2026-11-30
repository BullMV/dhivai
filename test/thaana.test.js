const test = require('node:test');
const assert = require('node:assert/strict');
const T = require('../src/thaana.js');

test('latinToThaana', () => {
  assert.equal(T.latinToThaana('dhivehi'), 'ދިވެހި');
  assert.equal(T.latinToThaana('raajje'), 'ރާއްޖެ');
  assert.equal(T.latinToThaana('ekeh'), 'އެކެއް');
  assert.equal(T.latinToThaana('thaana'), 'ތާނަ');
  assert.equal(T.latinToThaana('kanna'), 'ކަންނަ');
  assert.equal(T.latinToThaana('dhivehi, raajje?'), 'ދިވެހި، ރާއްޖެ؟');
});

test('thaanaToLatin', () => {
  assert.equal(T.thaanaToLatin('ދިވެހި ރާއްޖެ'), 'Dhivehi raajje');
  assert.equal(T.thaanaToLatin('އެކެއް'), 'Ekeh');
  assert.equal(T.thaanaToLatin('އައްމާ'), 'Ammaa');
  assert.equal(T.thaanaToLatin('ދިވެހި، 2026'), 'Dhivehi, 2026');
});

test('round trip of common words', () => {
  for (const w of ['dhivehi', 'raajje', 'thaana', 'maale', 'ammaa', 'ekeh']) {
    assert.equal(T.thaanaToLatin(T.latinToThaana(w)).toLowerCase(), w);
  }
});

test('typePhonetic', () => {
  assert.equal(T.typePhonetic('divehi'), 'ދިވެހި');
  assert.equal(T.typePhonetic('rAwqje'), 'ރާއްޖެ');
  assert.equal(T.typePhonetic('Sa,'), 'ށަ،');
});

test('numberToWords', () => {
  assert.equal(T.numberToWords(0), 'ސުމެއް');
  assert.equal(T.numberToWords(1), 'އެކެއް');
  assert.equal(T.numberToWords(2, true), 'ދެ');
  assert.equal(T.numberToWords(15), 'ފަނަރަ');
  assert.equal(T.numberToWords(26), 'ސައްބީސް');
  assert.equal(T.numberToWords(31), 'ތިރީސް އެކެއް');
  assert.equal(T.numberToWords(100), 'ސަތޭކަ');
  assert.equal(T.numberToWords(200), 'ދުއިސައްތަ');
  assert.equal(T.numberToWords(350), 'ތިން ސަތޭކަ ފަންސާސް');
  assert.equal(T.numberToWords(1000), 'އެއްހާސް');
  assert.equal(T.numberToWords(2026), 'ދެ ހާސް ސައްބީސް');
  assert.equal(T.numberToWords(3000000, true), 'ތިން މިލިއަން');
});

test('rufiyaa words', () => {
  assert.equal(T.rufiyaaToWords('1250.50'), 'އެއްހާސް ދުއިސައްތަ ފަންސާސް ރުފިޔާ އާއި ފަންސާސް ލާރި');
  assert.equal(T.rufiyaaToWords(2), 'ދެ ރުފިޔާ');
  assert.equal(T.rufiyaaToWords('MVR 1,000'), 'އެއްހާސް ރުފިޔާ');
  assert.equal(T.rufiyaaToWordsEn(1250.5), 'Rufiyaa One Thousand Two Hundred and Fifty and Laari Fifty Only');
  assert.equal(T.rufiyaaToWordsEn('0.05'), 'Rufiyaa Zero and Laari Five Only');
  assert.throws(() => T.rufiyaaToWords('abc'));
});

test('dates', () => {
  const d = new Date(2026, 10, 30); // Monday 30 Nov 2026
  assert.equal(T.formatDate(d), '30 ނޮވެމްބަރު 2026');
  assert.equal(T.formatDate(d, { weekday: true, suffix: true }), 'ހޯމަ، 30 ނޮވެމްބަރު 2026 މ.');
  assert.equal(T.formatDate(d, { style: 'short' }), '30/11/2026');
  const h = T.toHijri(d);
  assert.equal(h.year, 1448);
  assert.equal(h.month, 6);
  assert.ok(h.day === 19 || h.day === 20);
  assert.match(T.formatHijri(d), /ޖުމާދަލްއާޚިރާ 1448 ހ\.$/);
  // Arithmetic fallback agrees within a day
  const a = T.hijriArithmetic(d);
  assert.equal(a.year, 1448); assert.equal(a.month, 6);
  // Known anchor: 1 Muharram 1446 = 7 July 2024 (Umm al-Qura)
  const m = T.toHijri(new Date(2024, 6, 7));
  assert.deepEqual([m.year, m.month], [1446, 1]);
});

test('misc helpers', () => {
  assert.equal(T.isThaana('hello'), false);
  assert.equal(T.isThaana('hello ދިވެހި'), true);
  assert.equal(T.fixPunctuation('a, b; c?'), 'a، b؛ c؟');
  assert.equal(T.toArabicDigits('2026'), '٢٠٢٦');
  assert.equal(T.toWesternDigits('٢٠٢٦'), '2026');
  assert.equal(T.countWords(' one  two\nthree '), 3);
});

test('forSpeech spells out numbers, dates, money and Latin', () => {
  assert.equal(T.forSpeech('މިއަދަކީ 30/11/2026'), 'މިއަދަކީ ތިރީސް ނޮވެމްބަރު ދެ ހާސް ސައްބީސް');
  assert.equal(T.forSpeech('Rf 1,250.50 ދައްކާ'), 'އެއްހާސް ދުއިސައްތަ ފަންސާސް ރުފިޔާ އާއި ފަންސާސް ލާރި ދައްކާ');
  assert.equal(T.forSpeech('އަގު 15% އިތުރުވި'), 'އަގު ފަނަރަ ޕަސެންޓް އިތުރުވި');
  assert.equal(T.forSpeech('2.5 ކިލޯ'), 'ދޭއް ޕޮއިންޓް ފަހެއް ކިލޯ');
  assert.equal(T.forSpeech('ސަލާމް? ހެލޯ؛'), 'ސަލާމް؟ ހެލޯ;');
  assert.doesNotMatch(T.forSpeech('Microsoft Word ގައި (ލިޔުން) #1'), /[A-Za-z0-9()#]/);
});

test('speechChunks splits long text into pieces', () => {
  const chunks = T.speechChunks('ދިވެހި ރާއްޖެ. ސަރުކާރު! ' + 'ދިވެހި '.repeat(60));
  assert.deepEqual(chunks.slice(0, 2), ['ދިވެހި ރާއްޖެ.', 'ސަރުކާރު!']);
  assert.ok(chunks.every((c) => c.length <= 181));
  assert.deepEqual(T.speechChunks('hello. 123'), []);
});

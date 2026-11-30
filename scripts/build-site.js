#!/usr/bin/env node
// Builds the static website for hosting (GitHub Pages or any HTTPS host) into _site/.
//   node scripts/build-site.js https://you.github.io/dhivai
// The hosted manifest.xml gets the real address in place of https://localhost:3000.
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, '_site');
const base = (process.argv[2] || process.env.SITE_URL || '').replace(/\/+$/, '');
if (!/^https?:\/\/[^/]+/.test(base)) {
  console.error('Usage: node scripts/build-site.js https://your-site-address');
  process.exit(1);
}
if (!base.startsWith('https://') && !/^http:\/\/localhost(:\d+)?/.test(base)) {
  console.error('Word only loads add-ins over HTTPS. Use an https:// address.');
  process.exit(1);
}

function copyDir(from, to) {
  fs.mkdirSync(to, { recursive: true });
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    if (entry.name.startsWith('.')) continue;
    const a = path.join(from, entry.name), b = path.join(to, entry.name);
    if (entry.isDirectory()) copyDir(a, b); else fs.copyFileSync(a, b);
  }
}
function fill(text) { return text.split('{{BASE}}').join(base); }

fs.rmSync(OUT, { recursive: true, force: true });
copyDir(path.join(ROOT, 'src'), path.join(OUT, 'src'));
copyDir(path.join(ROOT, 'assets'), path.join(OUT, 'assets'));

// Hosted manifest: every localhost address becomes the site address.
const manifest = fs.readFileSync(path.join(ROOT, 'manifest.xml'), 'utf8').split('https://localhost:3000').join(base);
if (manifest.includes('localhost:3000')) throw new Error('manifest.xml still mentions localhost:3000');
fs.writeFileSync(path.join(OUT, 'manifest.xml'), manifest);

for (const page of ['index.html', 'privacy.html', 'support.html', 'terms.html', 'robots.txt', 'sitemap.xml']) {
  fs.writeFileSync(path.join(OUT, page), fill(fs.readFileSync(path.join(ROOT, 'site', page), 'utf8')));
}
for (const doc of ['LICENSE', 'THIRD_PARTY_NOTICES.md']) fs.copyFileSync(path.join(ROOT, doc), path.join(OUT, doc));
fs.writeFileSync(path.join(OUT, '.nojekyll'), ''); // serve files as-is (no Jekyll processing)

let files = 0, bytes = 0;
(function count(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) count(p); else { files++; bytes += fs.statSync(p).size; }
  }
})(OUT);
console.log('Built _site for ' + base + ': ' + files + ' files, ' + (bytes / 1048576).toFixed(1) + ' MB');
console.log('Manifest: ' + base + '/manifest.xml');

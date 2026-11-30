#!/usr/bin/env node
// Draws the DhivAI icon (same shapes as assets/icons/icon.svg) to a PNG of any size, with no dependencies.
//   node scripts/make-icon.js 300 assets/store/icon-300.png
'use strict';
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const size = Number(process.argv[2] || 300);
const out = process.argv[3] || path.join(__dirname, '..', 'assets', 'store', 'icon-' + size + '.png');
const S = size / 128, SS = 4; // icon units → pixels, 4×4 supersampling for smooth edges
const GREEN = [11, 110, 79], WHITE = [255, 255, 255];

function inRoundRect(x, y) { // rect 0..128, radius 22
  const r = 22, cx = Math.min(Math.max(x, r), 128 - r), cy = Math.min(Math.max(y, r), 128 - r);
  return x >= 0 && y >= 0 && x <= 128 && y <= 128 && (x - cx) ** 2 + (y - cy) ** 2 <= r * r;
}
function inDot(x, y) { return (x - 64) ** 2 + (y - 33) ** 2 <= 8.5 ** 2; }
function inArc(x, y) { // lower half-circle, centre (64,70), radius 26, stroke 11 with round caps
  const d = Math.hypot(x - 64, y - 70);
  if (y >= 70 && Math.abs(d - 26) <= 5.5) return true;
  return Math.hypot(x - 38, y - 70) <= 5.5 || Math.hypot(x - 90, y - 70) <= 5.5;
}

const raw = Buffer.alloc((size * 4 + 1) * size);
for (let py = 0; py < size; py++) {
  raw[py * (size * 4 + 1)] = 0; // filter: none
  for (let px = 0; px < size; px++) {
    let a = 0, w = 0;
    for (let sy = 0; sy < SS; sy++) for (let sx = 0; sx < SS; sx++) {
      const x = (px + (sx + 0.5) / SS) / S, y = (py + (sy + 0.5) / SS) / S;
      if (inRoundRect(x, y)) { a++; if (inDot(x, y) || inArc(x, y)) w++; }
    }
    const n = SS * SS, o = py * (size * 4 + 1) + 1 + px * 4;
    const t = a ? w / a : 0;
    for (let c = 0; c < 3; c++) raw[o + c] = Math.round(GREEN[c] * (1 - t) + WHITE[c] * t);
    raw[o + 3] = Math.round(255 * a / n);
  }
}

function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(zlib.crc32 ? zlib.crc32(td) >>> 0 : crc32(td));
  return Buffer.concat([len, td, crc]);
}
function crc32(buf) {
  let c, crc = 0xffffffff;
  for (let n = 0; n < buf.length; n++) { c = (crc ^ buf[n]) & 0xff; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; crc = (crc >>> 8) ^ c; }
  return (crc ^ 0xffffffff) >>> 0;
}
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4); ihdr[8] = 8; ihdr[9] = 6; // 8-bit RGBA
const png = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, png);
console.log('Wrote ' + out + ' (' + size + '×' + size + ', ' + png.length + ' bytes)');

// Art 2026-12-03 (Clean-Pass Marke): one sign for app icon, splash, boot screen and main menu.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { CONFIG } from '../src/config.js';

const root = new URL('../', import.meta.url);
const file = (p) => readFileSync(new URL(p, root));

/** PNG header: width, height, color type (2 = RGB without alpha). */
function pngHead(buf) {
  assert.equal(buf.toString('ascii', 1, 4), 'PNG');
  return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20), depth: buf[24], type: buf[25] };
}

/** Mean RGB of an 8-bit RGB PNG without interlace (enough to compare two scales of one picture). */
function meanRgb(buf) {
  const { w, h, depth, type } = pngHead(buf);
  assert.equal(depth, 8);
  assert.equal(type, 2);
  const parts = [];
  for (let o = 8; o < buf.length;) {
    const len = buf.readUInt32BE(o);
    if (buf.toString('ascii', o + 4, o + 8) === 'IDAT') parts.push(buf.subarray(o + 8, o + 8 + len));
    o += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(parts));
  const stride = w * 3;
  let prev = Buffer.alloc(stride);
  const sum = [0, 0, 0];
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)];
    const line = Buffer.from(raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1)));
    for (let i = 0; i < stride; i++) {
      const a = i >= 3 ? line[i - 3] : 0;
      const b = prev[i];
      const c = i >= 3 ? prev[i - 3] : 0;
      const p = a + b - c;
      const pr = Math.abs(p - a) <= Math.abs(p - b) && Math.abs(p - a) <= Math.abs(p - c) ? a : Math.abs(p - b) <= Math.abs(p - c) ? b : c;
      const add = [0, a, b, (a + b) >> 1, pr][f];
      line[i] = (line[i] + add) & 255;
      sum[i % 3] += line[i];
    }
    prev = line;
  }
  return sum.map((v) => v / (w * h));
}

test('app icons are opaque squares made from the one source (App Store needs no alpha)', () => {
  const src = file(CONFIG.brand.source);
  assert.deepEqual(pngHead(src), { w: 1024, h: 1024, depth: 8, type: 2 });
  const ref = meanRgb(src);
  for (const n of [512, 180]) {
    const buf = file(`icon-${n}.png`);
    assert.deepEqual(pngHead(buf), { w: n, h: n, depth: 8, type: 2 });
    meanRgb(buf).forEach((v, i) => assert.ok(Math.abs(v - ref[i]) < 3, `icon-${n} channel ${i}: ${v} vs ${ref[i]}`));
  }
});

test('boot screen and main menu show the same sign as the app icon', () => {
  const html = file('index.html').toString();
  assert.match(html, new RegExp(`<div id="boot"><img src="${CONFIG.brand.mark}"`));
  assert.match(html, /rel="apple-touch-icon" href="icon-180\.png"/);
  assert.ok(CONFIG.brand.radius > 0.2 && CONFIG.brand.radius < 0.25);
  const ui = file('src/ui.js').toString();
  assert.match(ui, /class: 'title-mark', src: CONFIG\.brand\.mark/);
});

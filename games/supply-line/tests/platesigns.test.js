// ART Z „Schilder auf der Platte“ (Art 13.12.): one pill form, outside the thing, never on a building, ≤ 3 texts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { placeSigns, chipAt, buildingSignAt } from '../src/platesigns.js';

const hit = (r, a) => !(r.right <= a.left || r.left >= a.right || r.bottom <= a.top || r.top >= a.bottom);
const box = (x, y, n = 48) => ({ left: x - n / 2, top: y - n / 2, right: x + n / 2, bottom: y + n / 2 });
const opts = (o = {}) => ({ boxes: [], avoid: [], view: { left: 0, top: 0, right: 1180, bottom: 820 }, home: { x: 400, y: 400 },
  tile: 48, zoom: 1, measure: (s) => s.length * 7, open: null, ...o });
const sign = (x, y, kind = 'tip', key = `${x}|${y}`) => ({ text: '🔥 5 zugleich · Armbrust war 54 % leer – erst Bolzen', mark: '🔥', kind, x, y, r: 24, key });

test('ART Z2: the sign stands outside its thing, away from the HQ, with a line to the thing', () => {
  const [p] = placeSigns([sign(600, 400)], opts({ boxes: [box(400, 400, 96), box(600, 400)] }));
  assert.ok(!p.chip);
  assert.ok(p.rect.left > 600 + 24, 'right of the tower, the HQ is left of it');
  assert.equal(p.rect.bottom - p.rect.top, CONFIG.mapSigns.font + 2 * CONFIG.mapSigns.padY + 2, '13 px text in its pill');
  assert.ok(p.line && Math.abs(p.line.x1 - 624) < 1, 'the line starts at the edge of the tower');
});

test('ART Z2: never over HQ, towers or works – the sign turns to the next free side', () => {
  // a tower row right of the flamer and above/below: only the left side (towards the HQ) is free
  const boxes = [box(400, 400, 96)];
  for (let x = 648; x <= 1100; x += 48) for (const y of [352, 400, 448]) boxes.push(box(x, y));
  for (let x = 552; x <= 600; x += 48) for (const y of [352, 448, 304, 496]) boxes.push(box(x, y));
  const [p] = placeSigns([sign(600, 400)], opts({ boxes, measure: () => 60 }));
  assert.ok(boxes.every((b) => (b.left <= 600 && b.right >= 600 && b.top <= 400 && b.bottom >= 400) || !hit(p.rect, b)), JSON.stringify(p.rect));
});

test('ART Z2: signs never lie on cards or on each other, and a thing off screen has no sign', () => {
  const card = { left: 830, top: 300, right: 1166, bottom: 716 };
  const out = placeSigns([sign(600, 400), sign(610, 410, 'lack'), sign(1500, 400)], opts({ avoid: [card] }));
  assert.equal(out.length, 2);
  for (const p of out) assert.ok(!hit(p.rect, card));
  assert.ok(!hit(out[0].rect, out[1].rect));
});

test('ART Z3/Z4: below zoom 0.7 every sign is a chip; at most 3 texts, ranked ♥ > lack > tip > good', () => {
  const far = placeSigns([sign(300, 300), sign(500, 300, 'lack')], opts({ zoom: CONFIG.mapSigns.chipZoom - 0.05 }));
  assert.ok(far.every((p) => p.chip && p.rect.right - p.rect.left === CONFIG.mapSigns.chip));
  const kinds = ['good', 'tip', 'lack', 'loss', 'tip'];
  const out = placeSigns(kinds.map((k, i) => sign(150 + i * 200, 200 + (i % 2) * 300, k)), opts({ home: { x: 600, y: 760 } }));
  assert.deepEqual(out.map((p) => p.sign.kind), ['loss', 'lack', 'tip', 'tip', 'good']);
  assert.deepEqual(out.map((p) => p.chip), [false, false, false, true, true]);
  assert.equal(chipAt(out, (out[4].rect.left + out[4].rect.right) / 2, out[4].rect.top + 2), out[4].sign.key);
  assert.equal(chipAt(out, out[0].rect.left + 2, out[0].rect.top + 2), null, 'a text sign is no chip');
  const open = placeSigns([sign(300, 300, 'tip', 'fire')], opts({ zoom: 0.5, open: 'fire' }));
  assert.ok(!open[0].chip, 'a tapped chip shows its text');
});

test('ART Z2/Z3: a chip in a packed base goes up to chipSteps out and still lies on no building', () => {
  const boxes = [box(200, 200, 96)];
  for (let x = 504; x <= 696; x += 48) for (let y = 296; y <= 488; y += 48) if (x !== 600 || y !== 392) boxes.push(box(x, y)); // 5 × 5 tiles
  const [p] = placeSigns([sign(600, 392)], opts({ boxes, zoom: 0.69, tile: 48 }));
  assert.ok(p.chip);
  assert.ok(boxes.every((b) => (b.left <= 600 && b.right >= 600 && b.top <= 392 && b.bottom >= 392) || !hit(p.rect, b)), JSON.stringify(p.rect));
});

test('ART Z (Art 13.12.): the ghost sign at the finger stands above the ghost, comes first and is never a chip', () => {
  const ghost = { ...sign(600, 500, 'good', 'ghost'), text: '✓ Trifft Nord + Süd', mark: '✓', hold: true, up: true };
  const many = [sign(300, 300, 'loss', 'a'), sign(500, 200, 'loss', 'b'), sign(800, 300, 'loss', 'c'), ghost];
  for (const zoom of [1, CONFIG.mapSigns.chipZoom - 0.1]) {
    const out = placeSigns(many, opts({ zoom, home: { x: 600, y: 200 } }));
    const p = out.find((q) => q.sign.key === 'ghost');
    assert.equal(out[0], p, 'placed first');
    assert.ok(!p.chip, `text at zoom ${zoom}`);
    assert.ok(p.rect.bottom <= 500 - 24, 'above the ghost although the HQ is above it');
  }
});

test('POLISH (QA 16.12., Gletscher W20): a tap on the ⚠ sign of an empty tower – chip or text – names that tower', () => {
  const dry = (x, y, id) => ({ ...sign(x, y, 'lack', `dry${id}`), id });
  for (const zoom of [1, CONFIG.mapSigns.chipZoom - 0.05]) {
    const out = placeSigns([dry(300, 300, 7), sign(700, 300)], opts({ zoom }));
    const [a, b] = out;
    assert.equal(buildingSignAt(out, (a.rect.left + a.rect.right) / 2, (a.rect.top + a.rect.bottom) / 2), 7);
    assert.equal(buildingSignAt(out, (b.rect.left + b.rect.right) / 2, (b.rect.top + b.rect.bottom) / 2), null, 'a sign without building');
  }
});

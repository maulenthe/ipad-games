// Clean-Pass 2026-12-03 (Hauptmenü): every menu button is name + one line, the difficulty stands only at its switch.
import test from 'node:test';
import assert from 'node:assert/strict';
import { titleButtons } from '../src/titleview.js';

const base = {
  cont: null, last: null, next: { id: 'kohlental', name: 'Kohlental' }, diffName: 'Normal',
  stars: { got: 4, max: 15 }, talents: { points: 0, spent: 0, free: 0 },
};

test('a fresh menu: Neues Spiel is the main button, no difficulty in the lines', () => {
  const b = titleButtons(base);
  assert.deepEqual(b.map((x) => x.id), ['next', 'campaign', 'commander']);
  assert.equal(b[0].primary, true);
  assert.equal(b[0].sub, 'Kohlental');
  assert.equal(b[1].sub, '4 von 15 Sternen');
  assert.equal(b[1].star, true);
  for (const x of b) assert.ok(!x.sub.includes('Normal'), x.sub);
  assert.equal(b[2].sub, 'Jeder Stern gibt 1 Talentpunkt');
});

test('a running match: Weiterspielen is the one main button', () => {
  const b = titleButtons({ ...base, cont: 'Kohlental · Welle 3/14 · Normal', last: null });
  assert.deepEqual(b.map((x) => x.id), ['cont', 'next', 'campaign', 'commander']);
  assert.deepEqual(b.filter((x) => x.primary).map((x) => x.id), ['cont']);
});

test('the commander line says one thing: free points, or points spent', () => {
  const free = titleButtons({ ...base, talents: { points: 5, spent: 3, free: 2 } }).at(-1);
  assert.equal(free.sub, '2 TP frei');
  assert.equal(free.tone, 'free');
  const spent = titleButtons({ ...base, talents: { points: 5, spent: 5, free: 0 } }).at(-1);
  assert.equal(spent.sub, '5 TP verteilt');
  assert.equal(spent.tone, '');
});

test('every button has the same fields', () => {
  const b = titleButtons({ ...base, cont: 'x', last: 'y' });
  for (const x of b) assert.deepEqual(Object.keys(x).sort(), ['id', 'label', 'primary', 'star', 'sub', 'tone']);
});

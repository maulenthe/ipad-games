// Limits of the balance (FEEDBACK.md v0.2 "Dein Tal", release check v0.3): a game of 20 attacks takes about 18 minutes.
// Comparisons between variants use 64 seeds; numbers and their history stand in RELEASE.md (node tests/measure.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import { play } from './bots.js';

const games = (bot, opt, n = 32) => Array.from({ length: n }, (_, i) => play(bot, (i + 1) * 7919, undefined, undefined, opt));
const median = (l) => [...l].sort((a, b) => a - b)[l.length >> 1];
const won = (l) => l.filter((s) => s.phase === 'won').length, times = (l) => median(l.map((s) => s.t));
const FULL = 18.4 * 60, ALL = ['gold', 'marsh', 'clear', 'depot'];

test('Ein Turm, eine Linie und warten fällt in unter 8 Minuten', () => {
  for (const s of games('warten', {}, 20)) { assert.equal(s.phase, 'lost'); assert.ok(s.t < 480 && s.t > 180, `${s.t}`); }
});
test('Nur Wirtschaft fällt im ersten Drittel', () => {
  for (const s of games('wirt')) { assert.equal(s.phase, 'lost'); assert.ok(s.t < FULL / 3, `${s.t}`); }
});
test('Nur Türme ohne Wirtschaft fällt, im Mittel in der zweiten Hälfte', () => {
  const l = games('tuerme'); assert.equal(won(l), 0); assert.ok(times(l) > FULL / 2 && times(l) < FULL, `${times(l)}`);
});
const good = games('gut', {}, 64);
test('Der gute Bot mischt und gewinnt 24 bis 40 von 64 (12 bis 20 von 32), knapp', () => {
  const l = good.filter((s) => s.phase === 'won');
  assert.ok(l.length >= 24 && l.length <= 40, `${l.length} von 64`);
  assert.ok(median(l.map((s) => s.gate)) < 18); assert.ok(l.every((s) => s.t < 20 * 60));
});
test('Turm-Standorte: Die Mischung schlägt nur Hügel und nur flaches Land', () => {
  const hills = won(games('gut', { flat: false }, 64)), flat = won(games('gut', { hills: false }, 64));
  assert.ok(won(good) > hills && won(good) > flat && hills >= 4 && flat >= 1, `Mischung ${won(good)}, Hügel ${hills}, flach ${flat}`);
});
test('Türme am Weg sind eine echte Wahl: erlaubt ist nicht schlechter als verboten, bevorzugt ist schlechter', () => {
  const never = won(games('gut', { risk: false }, 64)), always = won(games('gut', { riskWeight: 1.3 }, 64));
  assert.ok(won(good) >= never, `erlaubt ${won(good)}, verboten ${never}`); assert.ok(always < won(good), `bevorzugt ${always}`);
});
test('Ertragsorte: Sägewerk und Mine halten allein 2 Minuten länger als keiner, die sichere Mühle 1 Minute', () => {
  const none = times(games('gut', { yards: [] }, 16));
  for (const [y, more] of [['mill', 60], ['saw', 120], ['mine', 120]]) { const t = times(games('gut', { yards: [y] }, 16)); assert.ok(t > none + more, `${y}: ${t} gegen ${none}`); }
});
test('Besondere Wahl: Jede lohnt sich als erste, keine ist Pflicht', () => {
  for (const k of ALL) { // this one first, the others by strength
    const n = won(games('gut', { special: [k, ...['clear', 'gold', 'depot', 'marsh'].filter((x) => x !== k)] }));
    assert.ok(n >= 6 && n <= 29, `zuerst ${k}: ${n} von 32`);
  }
  for (const k of ALL) { // three of four, this one never
    const n = won(games('gut', { special: ALL.filter((x) => x !== k), ban: [k] }));
    assert.ok(n >= 3, `ohne ${k}: ${n} von 32`);
  }
});

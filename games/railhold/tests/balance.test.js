// Limits from FEEDBACK.md (v0.2 "Dein Tal"): a game of 20 attacks takes about 18 minutes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { play } from './bots.js';

const games = (bot, opt, n = 32) => Array.from({ length: n }, (_, i) => play(bot, (i + 1) * 7919, undefined, undefined, opt));
const median = (l) => [...l].sort((a, b) => a - b)[l.length >> 1];
const won = (l) => l.filter((s) => s.phase === 'won').length, times = (l) => median(l.map((s) => s.t));
const FULL = 18.4 * 60;

test('Ein Turm, eine Linie und warten fällt in unter 8 Minuten', () => {
  for (const s of games('warten', {}, 20)) { assert.equal(s.phase, 'lost'); assert.ok(s.t < 480 && s.t > 180, `${s.t}`); }
});
test('Nur Wirtschaft fällt im ersten Drittel', () => {
  for (const s of games('wirt')) { assert.equal(s.phase, 'lost'); assert.ok(s.t < FULL / 3, `${s.t}`); }
});
test('Nur Türme ohne Wirtschaft fällt, im Mittel in der zweiten Hälfte', () => {
  const l = games('tuerme'); assert.equal(won(l), 0); assert.ok(times(l) > FULL / 2 && times(l) < FULL, `${times(l)}`);
});
const good = games('gut');
test('Der gute Bot mischt und gewinnt 12 bis 20 von 32, knapp', () => {
  const l = good.filter((s) => s.phase === 'won');
  assert.ok(l.length >= 12 && l.length <= 20, `${l.length} von 32`);
  assert.ok(median(l.map((s) => s.gate)) < 18); assert.ok(l.every((s) => s.t < 20 * 60));
});
test('Turm-Standorte: Hügel und flaches Land lohnen sich beide, die Mischung ist am besten', () => {
  const hills = won(games('gut', { flat: false })), flat = won(games('gut', { hills: false }));
  assert.ok(hills >= 2 && flat >= 2, `Hügel ${hills}, flach ${flat}`); assert.ok(won(good) > Math.max(hills, flat));
});
test('Ertragsorte: jeder der drei hält allein mindestens 2 Minuten länger als keiner', () => {
  const none = times(games('gut', { yards: [] }, 16));
  for (const y of ['mill', 'saw', 'mine']) { const t = times(games('gut', { yards: [y] }, 16)); assert.ok(t > none + 120, `${y}: ${t} gegen ${none}`); }
});
test('Besondere Wahl: Goldader, Fluten und Roden sind als erste Wahl ähnlich stark', () => {
  for (const special of [['marsh', 'clear', 'gold', 'depot'], ['clear', 'marsh', 'gold', 'depot'], ['depot', 'clear', 'marsh', 'gold']]) { const n = won(games('gut', { special })); assert.ok(n >= 7 && n <= 25, `${special[0]}: ${n}`); }
});

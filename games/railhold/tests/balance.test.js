// Limits from VISION.md (v0.1 runs 15 minutes with two wares).
import test from 'node:test';
import assert from 'node:assert/strict';
import { play } from './bots.js';

const games = (bot) => Array.from({ length: 20 }, (_, i) => play(bot, (i + 1) * 7919));
const median = (l) => [...l].sort((a, b) => a - b)[l.length >> 1];

test('Eine Linie ziehen und warten fällt in unter 8 Minuten', () => {
  for (const s of games('warten')) { assert.equal(s.phase, 'lost'); assert.ok(s.t < 480 && s.t > 180, `${s.t}`); }
});
test('Alles verbinden, aber nie umbauen: verliert fast immer (höchstens 2 von 20), im Mittel vor Minute 13', () => {
  const l = games('starr');
  assert.ok(l.filter((s) => s.phase === 'won').length <= 2); assert.ok(median(l.map((s) => s.t)) < 780);
});
test('Der gute Bot gewinnt meistens, aber knapp', () => {
  const won = games('gut').filter((s) => s.phase === 'won');
  assert.ok(won.length >= 12 && won.length <= 19, `${won.length} von 20`);
  assert.ok(won.every((s) => s.t < 16 * 60)); assert.ok(median(won.map((s) => s.gate)) < 20);
});

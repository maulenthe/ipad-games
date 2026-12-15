// QA 07.12. (Frostsee W8, SOFORT): „Die Vorschau sagt ‚baue Flak‘, die Flak bleibt leer, die Welle kostet alle 17 ♥.“
// The forecast now names towers that stand the whole wave empty and the reason at their maker; the pop after the build
// says „+0 ♥ · Flak ohne Munition“; the danger line of the flyers names no build.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { EN } from '../src/lang/en.js';
import { forecastRun, emptyIds } from '../src/sim/forecast.js';
import { emptyLine, livesCause } from '../src/wavebar.js';
import { emptyJump, forecastJump, jumpHead } from '../src/forecastjump.js';
import { playBot } from './helpers.js';
import { FLAK_F, FLAK_F_NOSTEER } from './bots-frost.js';

const OPTS = { mapId: 'frostsee', rules: 'campaign', spend: true };

function buildPhase(bot, w) {
  let snap = null;
  playBot(bot, { ...OPTS, untilWave: w + 1, each: (s) => {
    if (!snap && s.wave === w && s.phase === 'build' && s.countdown < 2) snap = JSON.parse(JSON.stringify(s));
  } });
  return snap;
}

test('Frostsee before W8 without ★: the flak stays empty – the cause is the iron at the flak works', () => {
  const s = buildPhase(FLAK_F_NOSTEER, 7);
  const f = forecastRun(s);
  const flak = s.buildings.find((b) => b.type === 'flak');
  assert.ok(f.lives > 0);
  assert.ok(f.emptyIds.includes(flak.id), JSON.stringify(f.list));
  assert.deepEqual({ type: f.empty.type, maker: f.empty.maker, good: f.empty.good }, { type: 'flak', maker: 'flakworks', good: 'iron' });
  assert.equal(emptyLine(f.empty), 'Flak leer – Flakwerk bekommt zu wenig Eisen');
  assert.equal(livesCause(f, undefined), 'Flak leer – Flakwerk bekommt zu wenig Eisen', 'not „Türme 17 % der Zeit leer“');
  // The pop of a new flak in this forecast.
  const pop = emptyJump({ wave: f.wave, lives: f.lives }, f, flak.id, 'flak');
  assert.deepEqual([pop.text, pop.sub, pop.level], ['+0 ♥', 'Flak ohne Munition', 'down']);
});

test('with ★ on the flak works the flak gets its shrapnel – no empty tower, no empty pop', () => {
  const s = buildPhase(FLAK_F, 7);
  const f = forecastRun(s);
  const flak = s.buildings.find((b) => b.type === 'flak');
  assert.ok(!f.emptyIds?.includes(flak.id));
  assert.equal(emptyJump({ wave: f.wave, lives: 9 }, f, flak.id, 'flak'), null);
});

test('empty: from CONFIG.forecast.emptyShare of the wave; the other causes in words', () => {
  const c = { list: [{ id: 1, secs: 100 }, { id: 2, secs: 79 }, { id: 3, secs: 80 }] };
  assert.deepEqual(emptyIds(c, 100), [1, 3], `share ${CONFIG.forecast.emptyShare}`);
  assert.deepEqual(emptyIds(c, 0), []);
  assert.equal(emptyLine(null), null);
  assert.equal(emptyLine({ type: 'flak', maker: 'flakworks', none: true }), 'Flak leer – kein Flakwerk im Netz');
  assert.equal(emptyLine({ type: 'crossbow', maker: 'boltshop', good: null }), 'Armbrust leer – Nachschub kommt nicht an');
  // A pop that is not about an empty tower stays the ♥ answer.
  assert.equal(emptyJump({ wave: 8, lives: 5 }, { wave: 8, lives: 2, emptyIds: [] }, 7, 'flak'), null);
  assert.equal(forecastJump({ wave: 8, lives: 5 }, { wave: 8, lives: 2 }).text, '+3 ♥');
  assert.equal(emptyJump({ wave: 8, lives: 5 }, { wave: 8, lives: 2, emptyIds: [7] }, 7, 'flak').text, '+3 ♥');
  for (const k of ['{tower} leer – {maker} bekommt zu wenig {good}', '{tower} leer – kein {maker} im Netz', '{tower} leer – Nachschub kommt nicht an', '{tower} ohne Munition', ' und ']) {
    assert.ok(EN.text[k], `EN: ${k}`);
  }
});

test('the preview head names the empty tower only when the cause line names the same (POLISH QA 15.12., Gletscher W9)', () => {
  const pop = emptyJump({ wave: 9, lives: 0 }, { wave: 9, lives: 0, emptyIds: [7] }, 7, 'flak');
  assert.equal(jumpHead(pop, { empty: { type: 'flak' } }), pop.badge);
  assert.equal(jumpHead(pop, { empty: { type: 'mortar' } }), '+0 ♥');
  assert.equal(jumpHead(pop, null), pop.badge);
  assert.equal(jumpHead({ text: '+5 ♥' }, { empty: { type: 'mortar' } }), '+5 ♥');
});

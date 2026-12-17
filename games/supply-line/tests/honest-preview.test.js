// QA 17.12. (Kohlental W10, Rostfluss W1) and Art 17.12. (Eisenkessel W5): the first match says only true things.
// „knapp“ only when the range holds 0 ♥, no „mehr als je zuvor“ in wave 1, a button names the gold it lacks, the air
// line says when its goal is still measured, and a front name stays above the build bar.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { forecastHead } from '../src/wavebar.js';
import { threatLine } from '../src/hints.js';
import { createFreshMarks } from '../src/freshmarks.js';
import { buildGo, airGuardLine } from '../src/supplypreview.js';
import { createFrontMarks } from '../src/frontmarks.js';
import { getMap } from '../src/sim/map.js';
import { tr } from '../src/i18n.js';

test('„knapp“ only when the range holds 0 ♥ (QA 17.12., Kohlental W10: „knapp · −7 bis −8 ♥“)', () => {
  assert.equal(forecastHead({ lives: 8, low: 7 }, 20), 'Prognose: −7 bis −8 ♥');
  assert.equal(forecastHead({ lives: 2, low: 0 }, 20), 'Prognose: knapp · 0 bis −2 ♥');
  assert.equal(forecastHead({ lives: 16, low: 3, fatal: true }, 16), 'Prognose: knapp · Niederlage möglich');
  assert.equal(tr('en', 'Prognose: {text}', { text: '−7 bis −8 ♥' }).startsWith('Forecast: '), true);
});

test('wave 1: a new runner is no „mehr als je zuvor“; a surge still is (QA 17.12., Rostfluss W1)', () => {
  const s = createState(1, 'rostfluss', 'normal', 'campaign');
  const fresh = createFreshMarks({ state: () => s, advise: () => false });
  const [row] = fresh.mark([{ type: 'runner', count: 8 }]);
  assert.equal(row.fresh, true);
  assert.doesNotMatch(row.line, /je zuvor/, row.line);
  assert.match(threatLine(s, 'runner', false, true), /^mehr als je zuvor/);
  assert.doesNotMatch(threatLine(s, 'runner', false, false), /je zuvor/);
});

test('a button whose build the gold does not pay names the gap, grey (QA 17.12., Kohlental W10 with 89 gold)', () => {
  const s = createState(1, 'kohlental', 'normal', 'campaign');
  const cost = CONFIG.buildings.crossbow.cost;
  s.gold = cost - 10;
  assert.deepEqual(buildGo(s, 'crossbow'), { go: 'Armbrust › · fehlt 10 Gold', poor: true });
  s.gold = cost;
  assert.deepEqual(buildGo(s, 'crossbow'), { go: 'Armbrust ›' });
  assert.equal(tr('en', '{name} › · fehlt {n} Gold', { name: 'Crossbow', n: 10 }), 'Crossbow › · 10 gold short');
});

test('the air line says the goal is measured instead of jumping (QA 17.12., Kohlental after W10)', () => {
  const s = createState(1, 'kohlental', 'normal', 'campaign');
  const air = { type: 'flyer', arrive: { hp: 68, max: 68 } };
  assert.equal(airGuardLine(s, air, null, true, true), 'Luftschutz 0 · Ziel rechnet …');
  assert.equal(airGuardLine(s, air), 'Luftschutz 0 · Flieger kommen mit 68 von 68 HP an', 'need unknown and not measured: as before');
  assert.equal(tr('en', 'Ziel rechnet …'), 'goal computing …');
});

test('a front name stays in the band above the build bar (Art 17.12., Eisenkessel W5: „lfront“)', () => {
  const map = getMap('eisenkessel');
  const T = 32;
  const drawn = [];
  const ctx = { measureText: (s) => ({ width: s.length * 8 }), fillText: (s, x, y) => drawn.push({ s, y }), strokeText() {} };
  const { drawPierNames } = createFrontMarks(ctx, { zoom: () => 1, gapPill() {} });
  const south = map.piers.findIndex((p) => p.name === 'Südfront');
  // camera centred on the south label; the build bar covers the lower 200 px of a 820 px view
  const cam = { x: map.piers[south].label[0] * T, y: map.piers[south].label[1] * T - 100, zoom: 1, viewW: 1180, viewH: 820 };
  const box = { top: 60, bottom: 620 };
  drawPierNames(map, [], T, cam, box);
  const y = drawn.find((d) => d.s === 'Südfront').y;
  const screenY = (y - cam.y) * cam.zoom + cam.viewH / 2;
  assert.ok(screenY <= box.bottom, `on screen at ${screenY}, bar from ${box.bottom}`);
  drawn.length = 0;
  drawPierNames(map, [], T, cam, null);
  assert.equal(drawn.find((d) => d.s === 'Südfront').y, map.piers[south].label[1] * T, 'without a band: as before');
});

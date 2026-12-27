import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CONFIG, GAME, SAVE_VERSION } from '../src/config.js';
import { createGame } from '../src/sim/state.js';
import { careerLevels, cleanCareer, recordWin, starsFor } from '../src/sim/levels.js';
import { serialize, deserialize } from '../src/sim/save-format.js';
import { applyAction } from '../src/sim/actions.js';
import { bandOpen, bandRadius, fitLevel, onArc, seatAngle, seatStep } from '../src/view.js';
import { run } from './helpers.js';

test('stars of the old career stay and keep their levels open', () => {
  const old = { step: 5, unlockedScenario: 2, stars: { scenario: 3, network: 1 }, freeCompanyBest: 12 };
  assert.deepEqual(cleanCareer(old), { stars: { scenario: 3, network: 1 }, unlockedScenario: 2, learned: true, tips: {}, fast: false, intro: [] });
  assert.equal(cleanCareer({ unlockedScenario: 99, stars: { scenario: 'x', free: 3 } }).unlockedScenario, CONFIG.levels.length - 1);
  assert.deepEqual(cleanCareer(null), { stars: {}, unlockedScenario: 0, learned: false, tips: {}, fast: false, intro: [] });
  // Blind test 2: the sentences of the guided flight that were said stay said after a restart of the app.
  assert.deepEqual(cleanCareer({ intro: ['goal', 'lose', 'nonsense', 7] }).intro, ['goal', 'lose']);
  assert.equal(cleanCareer({ fast: true }).fast, true, 'the speed the player left with stays');
  assert.deepEqual(cleanCareer({ learned: true, tips: { cash: true, nonsense: true } }).tips, { cash: true });
});

test('a win opens the next level and never lowers stars', () => {
  let c = recordWin(cleanCareer({}), 'scenario', 2);
  assert.equal(careerLevels(c).next, 'network');
  c = recordWin(c, 'scenario', 1);
  assert.equal(c.stars.scenario, 2);
  assert.deepEqual(careerLevels(c).levels.map((l) => l.open), [true, true, false, false, false, false]);
  for (const level of CONFIG.levels) c = recordWin(c, level.id, 3);
  assert.deepEqual([careerLevels(c).next, careerLevels(c).done, careerLevels(c).stars], [null, 6, 18]);
});

test('stars follow the fullest ring', () => {
  assert.deepEqual([0, 0.29, 0.3, 0.59, 0.6, 0.99].map(starsFor), [3, 3, 2, 2, 1, 1]);
});

test('running games of the old economy expire, new ones survive saving exactly', () => {
  assert.equal(deserialize(JSON.stringify({ saveVersion: 33, cash: 5, routes: [] })), null);
  assert.throws(() => deserialize('{}'));
  assert.throws(() => deserialize(JSON.stringify({ ...createGame(), saveVersion: SAVE_VERSION + 1 })));
  const a = createGame('alpine', 5);
  applyAction(a, { type: 'openRoute', a: 'ZRH', b: 'PAR' }); run(a, 20);
  const b = deserialize(serialize(a));
  run(a, 20); run(b, 20);
  assert.equal(serialize(a), serialize(b));
});

test('every level fits the iPad screens: airports clear of the bars and of each other', () => {
  for (const level of [CONFIG.intro, ...CONFIG.levels]) for (const [w, h] of [[1180, 660], [1180, 820], [1366, 1024], [1133, 744]]) {
    const fit = fitLevel(level, w, h);
    assert.ok(fit.ox <= 0 && fit.oy <= 0 && fit.ox + CONFIG.map.w * fit.k >= w && fit.oy + CONFIG.map.h * fit.k >= h, 'the painting covers the screen');
    const at = Object.values(fit.at);
    for (const [i, p] of at.entries()) {
      assert.ok(p.y > 125 && p.y < h - 115 && p.x > 100 && p.x < w - 100, `${level.id} ${w}×${h}`);
      for (const q of at.slice(i + 1)) assert.ok(Math.hypot(p.x - q.x, p.y - q.y) > 100, `${level.id} ${w}×${h}: zu eng`);
    }
  }
});

test('shapes are unique within a level, versions agree', () => {
  for (const level of CONFIG.levels) {
    const shapes = level.cities.map(([id]) => CONFIG.cities[id].shape);
    assert.equal(new Set(shapes).size, shapes.length, level.id);
  }
  assert.equal(JSON.parse(readFileSync(new URL('../meta.json', import.meta.url))).version, GAME.version);
});

test('the cities lie on the painting as on the globe: west stays west, north stays north', () => {
  const all = Object.entries(CONFIG.cities);
  for (const [x, a] of all) for (const [y, b] of all) {
    if (b.lon - a.lon > 3.5) assert.ok(b.at[0] > a.at[0], `${x} lies west of ${y}`);
    if (a.lat - b.lat > 2.5) assert.ok(a.at[1] < b.at[1], `${x} lies north of ${y}`);
  }
});

test('travellers stand in groups of five around the airport, evenly, and the circle is used up exactly when the hall is full', () => {
  const TAU = Math.PI * 2;
  for (const hall of [10, 14, 16, 22, 26]) {
    const at = Array.from({ length: hall }, (_, i) => seatAngle(0, i, hall));
    const step = seatStep(hall);
    for (let i = 1; i < hall; i++) {
      const gap = at[i] - at[i - 1];
      assert.ok(Math.abs(gap - (i % CONFIG.airport.group ? step : step * 1.7)) < 1e-9, `hall ${hall}, seat ${i}`);
    }
    assert.ok(at[hall - 1] - at[0] < TAU - step, 'the last traveller does not stand on the first');
    assert.ok(TAU - (at[hall - 1] - at[0]) < step * 2.5, 'no hole in the full circle');
    assert.ok(bandRadius(hall) * step * 0.42 >= 5.5, `hall ${hall}: travellers stay readable`);
  }
  assert.ok(bandRadius(CONFIG.airport.hall) * seatStep(CONFIG.airport.hall) * 0.42 >= 8, 'the hall of every level start shows travellers at full size');
});

test('full airports never cover their neighbours: two bigger halls side by side fit in every level on every screen', () => {
  const outer = (hall) => bandRadius(hall) + 15;
  for (const level of CONFIG.levels) for (const [w, h] of [[1180, 660], [1180, 820], [1366, 1024], [1133, 744]]) {
    const at = Object.values(fitLevel(level, w, h).at);
    let near = Infinity;
    for (const [i, p] of at.entries()) for (const q of at.slice(i + 1)) near = Math.min(near, Math.hypot(p.x - q.x, p.y - q.y));
    const perk = CONFIG.airport.hall + CONFIG.perks.hall.hall; // one reward "bigger halls"
    assert.ok(near >= 2 * outer(perk), `${level.id} ${w}×${h}: ${Math.round(near)} px between neighbours, two halls of ${perk} need ${2 * outer(perk)}`);
    // A fully extended airport beside one with one terminal (levels with building, on the screens of the app).
    if (level.build && h >= 744) assert.ok(near >= outer(CONFIG.airport.hall + 2 * CONFIG.build.terminal.hall) + outer(CONFIG.airport.hall + CONFIG.build.terminal.hall), `${level.id} ${w}×${h}`);
  }
});

test('a short route stays in view: the circles at both ends open towards it, all others stay closed', () => {
  const level = CONFIG.levels[1]; const fit = fitLevel(level, 1180, 820);
  assert.equal(fit.near.BER, 'CPH'); assert.equal(fit.near.CPH, 'BER');
  assert.equal(bandOpen({ routes: [] }, fit, 'BER', 10).gap, 0, 'no route, no opening');
  const state = { routes: [{ a: 'BER', b: 'CPH' }] };
  for (const [id, to] of [['BER', 'CPH'], ['CPH', 'BER']]) for (const hall of [10, 14, 18]) {
    const { start, gap } = bandOpen(state, fit, id, hall);
    assert.ok(gap > 0);
    const p = fit.at[id]; const at = onArc(fit, id, to, bandRadius(hall) / Math.hypot(fit.at[to].x - p.x, fit.at[to].y - p.y));
    const line = Math.atan2(at.y - p.y, at.x - p.x);
    for (let i = 0; i < hall; i++) {
      const off = Math.abs(Math.atan2(Math.sin(seatAngle(start, i, hall, gap) - line), Math.cos(seatAngle(start, i, hall, gap) - line)));
      assert.ok(off * bandRadius(hall) > 18, `${id}, hall ${hall}: traveller ${i} stands ${(off * bandRadius(hall)).toFixed(0)} px beside the route`);
    }
  }
  assert.equal(bandOpen({ routes: [{ a: 'WAW', b: 'BER' }] }, fit, 'WAW', 10).gap, 0);
});

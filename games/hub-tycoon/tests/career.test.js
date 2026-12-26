import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CONFIG, GAME, SAVE_VERSION } from '../src/config.js';
import { createGame } from '../src/sim/state.js';
import { careerLevels, cleanCareer, recordWin, starsFor } from '../src/sim/levels.js';
import { serialize, deserialize } from '../src/sim/save-format.js';
import { tutorial } from '../src/tutorial.js';
import { applyAction } from '../src/sim/actions.js';
import { fitLevel, seatAngle } from '../src/view.js';
import { run } from './helpers.js';

test('stars of the old career stay and keep their levels open', () => {
  const old = { step: 5, unlockedScenario: 2, stars: { scenario: 3, network: 1 }, freeCompanyBest: 12 };
  assert.deepEqual(cleanCareer(old), { stars: { scenario: 3, network: 1 }, unlockedScenario: 2, learned: false });
  assert.equal(cleanCareer({ unlockedScenario: 99, stars: { scenario: 'x', free: 3 } }).unlockedScenario, CONFIG.levels.length - 1);
  assert.deepEqual(cleanCareer(null), { stars: {}, unlockedScenario: 0, learned: false });
});

test('a win opens the next level and never lowers stars', () => {
  let c = recordWin(cleanCareer({}), 'scenario', 2);
  assert.equal(careerLevels(c).next, 'network');
  c = recordWin(c, 'scenario', 1);
  assert.equal(c.stars.scenario, 2);
  assert.deepEqual(careerLevels(c).levels.map((l) => l.open), [true, true, false, false, false, false]);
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

test('the tutorial leads from the first route to the first moved aircraft', () => {
  const s = createGame('scenario');
  assert.equal(tutorial(s).wait, true);
  assert.deepEqual(tutorial(s).cities, ['BER', 'PAR']);
  applyAction(s, { type: 'openRoute', a: 'BER', b: 'PAR' });
  run(s, 16);
  assert.match(tutorial(s).text, /München ist neu/);
  applyAction(s, { type: 'openRoute', a: 'BER', b: 'MUC' });
  run(s, 19);
  applyAction(s, { type: 'openRoute', a: 'PAR', b: 'LON' });
  const lesson = tutorial(s);
  assert.match(lesson.text, /kein Flugzeug/);
  assert.ok(applyAction(s, { type: 'movePlane', plane: lesson.plane, route: lesson.route }).ok);
});

test('every level fits the iPad screens: airports clear of the bars and of each other', () => {
  for (const level of CONFIG.levels) for (const [w, h] of [[1180, 660], [1180, 820], [1366, 1024]]) {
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
  const all = Object.values(CONFIG.cities);
  for (const a of all) for (const b of all) {
    if (b.lon - a.lon > 3.5) assert.ok(b.at[0] > a.at[0], `${a.name} liegt westlich von ${b.name}`);
    if (a.lat - b.lat > 2.5) assert.ok(a.at[1] < b.at[1], `${a.name} liegt nördlich von ${b.name}`);
  }
});

test('the paper around an airport closes exactly when the hall is full', () => {
  for (const hall of [10, 14, 18]) {
    const seats = Array.from({ length: hall }, (_, i) => ((seatAngle(0, i, hall) / (Math.PI * 2)) * hall + hall) % hall);
    assert.deepEqual(seats.map(Math.round).sort((x, y) => x - y), [...Array(hall).keys()]);
  }
});

// Airport building (level 5 and 6): counts only for one airport, costs money, and pays off.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG, SAVE_VERSION } from '../src/config.js';
import { createGame, groundTime, hallOf } from '../src/sim/state.js';
import { applyAction, buildPrice } from '../src/sim/actions.js';
import { deserialize, serialize } from '../src/sim/save-format.js';
import { play, activeMove, noBuildMove } from './bots.js';
import { quiet, run } from './helpers.js';

const rich = () => { const s = quiet(createGame('hub', 3)); s.cash = 1000; return s; };

test('a terminal gives seats at this airport only and costs money', () => {
  const s = rich();
  const price = buildPrice(s, 'terminal');
  assert.ok(applyAction(s, { type: 'build', city: 'MUC', what: 'terminal' }).ok);
  assert.equal(s.cash, 1000 - price);
  assert.equal(hallOf(s, 'MUC'), CONFIG.airport.hall + CONFIG.build.terminal.hall);
  assert.equal(hallOf(s, 'LON'), CONFIG.airport.hall);
  assert.ok(buildPrice(s, 'terminal') > price, 'the next step is dearer');
  for (const id of ['MUC', 'LON']) s.cities[id].waiting = Array(14).fill('ROM');
  run(s, 2);
  assert.equal(s.cities.MUC.ring, 0);
  assert.ok(s.cities.LON.ring > 0);
});

test('a second runway halves the time on the ground, only there', () => {
  const s = rich();
  applyAction(s, { type: 'build', city: 'MUC', what: 'runway' });
  const time = (at) => groundTime(s, { type: 'prop', at });
  assert.equal(time('MUC'), time('LON') * CONFIG.build.runway.ground);
});

test('building says no: finished, too dear, other level, unknown', () => {
  const s = rich();
  assert.ok(applyAction(s, { type: 'build', city: 'MUC', what: 'runway' }).ok);
  assert.match(applyAction(s, { type: 'build', city: 'MUC', what: 'runway' }).reason, /fertig/);
  s.cash = 0;
  assert.match(applyAction(s, { type: 'build', city: 'MUC', what: 'terminal' }).reason, /fehlen/);
  assert.equal(applyAction(s, { type: 'build', city: 'MUC', what: 'toString' }).ok, false);
  assert.equal(applyAction(s, { type: 'build', city: 'XXX', what: 'terminal' }).ok, false);
  assert.equal(applyAction(createGame('alpine'), { type: 'build', city: 'ZRH', what: 'terminal' }).ok, false);
});

test('a running game of version 34 goes on', () => {
  const s = createGame('alpine', 5);
  applyAction(s, { type: 'openRoute', a: 'ZRH', b: 'PAR' }); run(s, 10);
  const old = JSON.parse(serialize(s));
  old.saveVersion = 34; delete old.built;
  for (const id in old.cities) { delete old.cities[id].terminal; delete old.cities[id].runway; }
  const back = deserialize(JSON.stringify(old));
  assert.equal(back.saveVersion, SAVE_VERSION);
  run(back, 30); run(s, 30);
  assert.equal(back.delivered, s.delivered);
  assert.equal(hallOf(back, 'ZRH'), CONFIG.airport.hall);
});

test('building pays: the same player earns clearly fewer stars without it', () => {
  for (const level of CONFIG.levels.filter((l) => l.build)) {
    const stars = (move) => Array.from({ length: 12 }, (_, i) => play(level.id, i + 1, move).state.over.stars).reduce((a, b) => a + b);
    const [built, without] = [stars(activeMove), stars(noBuildMove)];
    assert.ok(built >= without + 3, `${level.id}: ${built} zu ${without}`);
  }
});

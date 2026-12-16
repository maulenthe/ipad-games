// Probe Luftweg (QA-Spaß 04.12., Frostsee): flyers and air ships cut the corner over the frozen lake.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { getMap, routeLen, pointOnPath, gatesOf, entriesOf, TERRAIN } from '../src/sim/map.js';
import { airLegs, drawAirway } from '../src/airview.js';
import { run } from './helpers.js';

test('Frostsee has an air route after the ground routes; it is no lane and has no gate of its own', () => {
  const map = getMap('frostsee');
  assert.ok(map.air, 'air route');
  assert.equal(map.airRoute, map.routes.length, 'stands after the ground routes');
  assert.equal(gatesOf(map).length, 1, 'one exit gate');
  assert.equal(entriesOf(map).length, 1, 'one entrance');
  assert.ok(routeLen(map, map.airRoute) < routeLen(map, 0) - 10, 'the shortcut saves more than 10 tiles');
  const end = pointOnPath(map, routeLen(map, map.airRoute), {}, map.airRoute);
  const exit = pointOnPath(map, routeLen(map, 0), {}, 0);
  assert.ok(Math.hypot(end.x - exit.x, end.y - exit.y) < 1e-6, 'it ends at the gate of the main lane');
  assert.equal(getMap('messingkueste').air, null, 'other maps: no air route');
});

test('the air leg crosses the frozen lake, off the lanes', () => {
  const map = getMap('frostsee');
  const legs = airLegs(map);
  assert.equal(legs.length, 1);
  const l = legs[0];
  let water = 0;
  for (let s = 0; s <= 1; s += 0.05) {
    const c = Math.floor(l.x0 + (l.x1 - l.x0) * s);
    const r = Math.floor(l.y0 + (l.y1 - l.y0) * s);
    if (map.terrainAt(c, r) === TERRAIN.water) water++;
  }
  assert.ok(water >= 5, `${water} samples over the ice`);
});

test('flyers and air ships take the air route, the ground keeps its lane', () => {
  const s = createState(1, 'frostsee', 'normal', 'campaign');
  s.wave = 7; // wave 8: flyers, air ships and runners
  assert.ok(applyAction(s, { type: 'startWave' }).ok);
  run(s, 30);
  const map = getMap('frostsee');
  const air = s.enemies.filter((e) => CONFIG.enemies[e.type].air);
  const ground = s.enemies.filter((e) => !CONFIG.enemies[e.type].air);
  assert.ok(air.length > 0 && ground.length > 0);
  assert.ok(air.every((e) => e.route === map.airRoute));
  assert.ok(ground.every((e) => e.route === 0));
});

test('drawAirway: a dashed line and flyer rhombs on Frostsee, nothing elsewhere', () => {
  const calls = { stroke: 0, fill: 0, dash: 0 };
  const ctx = new Proxy({}, {
    get(t, k) {
      if (k in t) return t[k];
      if (k === 'stroke') return () => { calls.stroke++; };
      if (k === 'fill') return () => { calls.fill++; };
      if (k === 'setLineDash') return (d) => { if (d.length) calls.dash++; };
      return () => {};
    },
    set(t, k, v) { t[k] = v; return true; },
  });
  const s = createState(1, 'frostsee', 'normal', 'campaign');
  drawAirway(ctx, s, getMap('frostsee'), 32, 1, 0);
  assert.equal(calls.stroke, 1);
  assert.equal(calls.dash, 1);
  assert.ok(calls.fill >= 4, `${calls.fill} rhombs`);
  const k = createState(1, 'kohlental', 'normal', 'classic');
  const before = calls.stroke;
  drawAirway(ctx, k, getMap('kohlental'), 32, 1, 0);
  assert.equal(calls.stroke, before);
});

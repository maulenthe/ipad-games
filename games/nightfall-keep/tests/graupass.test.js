import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState, SAVE_VERSION } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { inspectSite } from '../src/sim/placement.js';
import { groundAt, siteBonus } from '../src/sim/terrain.js';
import { synergyBonus } from '../src/sim/synergies.js';
import { farmSupport, buildCostOf } from '../src/sim/rules.js';
import { pointOnPath } from '../src/sim/map.js';
import { runNight } from './helpers.js';
import { deserialize, serialize } from '../src/sim/save-format.js';

const T = CONFIG.campaigns.graupass.terrain;
const TAU = Math.PI * 2;

/** Nearest valid spot for a building around a point; `want` filters spots (e.g. hill only). */
function spot(state, type, near, maxR = 200, want = () => true) {
  for (let r = 0; r <= maxR; r += 12) {
    for (let a = 0; a < 24; a++) {
      const x = near.x + Math.cos(a / 24 * TAU) * r, y = near.y + Math.sin(a / 24 * TAU) * r;
      const { site } = inspectSite(state, type, x, y);
      if (site && want(site)) return site;
    }
  }
  return null;
}

const place = (state, type, site) => site && applyAction(state, { type: 'place', building: type, x: site.x, y: site.y }).ok;
const front = (path) => pointOnPath(path, path.length - 190);

/** A sensible village: a wall across every road, towers on the hills near the roads, houses behind. */
const villageBot = {
  day(state) {
    for (const slot of state.slots) {
      if (slot.building?.ruined) applyAction(state, { type: 'rebuild', slot: slot.id });
    }
    const attacked = state.wave.attacks.map(({ pathId }) => state.paths[pathId]);
    for (const path of attacked) {
      if (path.walls.some(({ slot }) => state.slots[slot].building)) continue;
      const p = front(path);
      applyAction(state, { type: 'buildWallLine', start: { x: p.x - p.uy * 60, y: p.y + p.ux * 60 }, end: { x: p.x + p.uy * 60, y: p.y - p.ux * 60 } });
    }
    for (const path of attacked) {
      const p = front(path);
      const near = state.slots.filter(s => s.building?.type === 'archer' && Math.hypot(s.x - p.x, s.y - p.y) < 200).length;
      for (let i = near; i < Math.min(3, state.night + 1) && state.gold >= buildCostOf(state, 'archer'); i++) {
        const onHill = spot(state, 'archer', p, 170, s => siteBonus(T, 'archer', s.x, s.y).active);
        if (!place(state, 'archer', onHill ?? spot(state, 'archer', p, 170))) break;
      }
    }
    const houses = () => state.slots.filter(s => s.building?.type === 'house').length;
    while (houses() < 2 * state.night && houses() < 8 && state.gold >= buildCostOf(state, 'house') + 10) {
      if (!place(state, 'house', spot(state, 'house', { x: -40, y: -140 }, 260))) break;
    }
  },
};

test('NK 3.0 Graupass has no fixed slots and two open roads', () => {
  const state = createState(1, 'normal', 'graupass');
  assert.equal(state.slots.length, 0);
  assert.equal(state.paths.length, 2);
  assert.deepEqual(state.paths.map(p => state.regions[p.sourceId].key).sort(), ['e1', 'w1']);
});

test('the ground decides: water, rock and forest block, the road stays free', () => {
  const state = createState(1, 'normal', 'graupass');
  assert.equal(groundAt(T, 300, -500), 'water');
  assert.match(inspectSite(state, 'house', 300, -60).reason, /Bach/);
  assert.match(inspectSite(state, 'house', 208, -262).reason, /Felsen/);
  assert.match(inspectSite(state, 'house', -262, -305).reason, /Wald/);
  assert.match(inspectSite(state, 'house', -150, 10).reason, /Straße/);
  assert.match(inspectSite(state, 'house', -10, -400).reason, /Dorf/);
  assert.ok(inspectSite(state, 'house', -60, -120).site);
});

test('the site gives the bonus: tower on a hill, farm on open meadow, lumber camp at the forest', () => {
  const state = createState(1, 'normal', 'graupass');
  const hill = inspectSite(state, 'archer', -150, -165).site;
  assert.ok(hill);
  assert.ok(applyAction(state, { type: 'place', building: 'archer', x: hill.x, y: hill.y }).ok);
  const tower = state.slots.find(s => s.building?.type === 'archer');
  assert.equal(synergyBonus(state, tower, 'range'), T.hillRange);
  const plain = { ...tower, x: -60, y: -120 };
  assert.equal(synergyBonus(state, plain, 'range'), 0);

  assert.equal(siteBonus(T, 'farm', -60, 120).active, true);
  assert.equal(siteBonus(T, 'farm', 40, 250).active, false); // forest too close
  assert.ok(applyAction(state, { type: 'place', building: 'farm', x: -60, y: 120 }).ok);
  assert.equal(farmSupport(state).food, CONFIG.buildings.farm.food + T.meadowFood);

  assert.match(inspectSite(state, 'lumber', -60, -120).reason, /Waldrand/);
  const edge = inspectSite(state, 'lumber', -160, -230).site;
  assert.equal(edge?.kind, 'feature');
  assert.ok(applyAction(state, { type: 'place', building: 'lumber', x: edge.x, y: edge.y }).ok);
  assert.equal(buildCostOf(state, 'palisade'), Math.ceil(CONFIG.buildings.palisade.cost * CONFIG.buildings.lumber.wallCostFactor));
});

test('Graupass bot test: passive falls, a walled village with towers holds five nights', () => {
  for (const difficulty of ['easy', 'normal']) for (const seed of [1, 3, 7]) {
    const passive = createState(seed, difficulty, 'graupass');
    while (passive.phase === 'day') runNight(passive);
    assert.equal(passive.phase, 'lost', `passive ${difficulty} ${seed}`);
    assert.ok(passive.night <= 3, `passive falls early, night ${passive.night}`);

    const good = createState(seed, difficulty, 'graupass');
    while (good.phase === 'day') { villageBot.day(good); runNight(good); }
    assert.equal(good.phase, 'won', `village ${difficulty} ${seed} fell in night ${good.night}`);
    assert.ok(good.slots.filter(s => s.building).length >= 10);
    assert.deepEqual(deserialize(serialize(good)), good);
  }
});

test('a gate goes on a Graupass road; old maps still need a forest', () => {
  const probe = createState(1, 'normal', 'graupass');
  const p = front(probe.paths[0]);
  assert.ok(applyAction(probe, { type: 'place', building: 'gate', x: p.x, y: p.y }).ok);
  const classic = createState(1, 'normal', 'short');
  const slot = classic.slots.find(s => s.kind === 'wall');
  assert.equal(applyAction(classic, { type: 'build', slot: slot.id, building: 'gate' }).ok, false);
});

test('v19 Graupass saves keep every building at its world position as a free site', () => {
  const old = createState(1, 'normal', 'short');
  old.campaign = 'graupass';
  old.saveVersion = 19;
  const house = old.slots.find(s => s.kind === 'build');
  assert.ok(applyAction(old, { type: 'build', slot: house.id, building: 'house' }).ok);
  const json = JSON.parse(serialize(old));
  json.saveVersion = 19;
  const loaded = deserialize(JSON.stringify(json));
  assert.equal(loaded.saveVersion, SAVE_VERSION);
  const moved = loaded.slots[house.id];
  assert.deepEqual([moved.x, moved.y, moved.building.type, moved.free], [house.x, house.y, 'house', true]);
  assert.ok(loaded.slots.every(s => s.free));
  assert.equal(loaded.paths.length, 2);
});

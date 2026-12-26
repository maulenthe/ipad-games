// NK 3.0: every map is grown terrain with free building. No hex regions, no build slots.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { inspectSite } from '../src/sim/placement.js';
import { groundAt } from '../src/sim/terrain.js';
import { synergyBonus } from '../src/sim/synergies.js';
import { attackEntrance, nightViewBounds, pointOnPath, villageBounds } from '../src/sim/map.js';
import { deserialize, serialize } from '../src/sim/save-format.js';
import { createSaver } from '../src/engine/save.js';
import { advance, buildTarget, campaignUnlocked, guideStep } from '../src/tutorial.js';
import { front, openAll, place } from './helpers.js';
import { suggestWallLine } from '../src/sim/wall-line.js';
import { freeRow, belowCovers, offscreenAttacks } from '../src/attack-view.js';
import { THEME } from '../src/theme.js';

const MAPS = Object.keys(CONFIG.campaigns);
const T = CONFIG.campaigns.graupass.terrain;

test('every map starts without regions or slots: only its own starting village and its roads', () => {
  for (const id of MAPS) {
    const state = createState(1, 'normal', id);
    const profile = CONFIG.campaigns[id];
    assert.equal(state.regions, undefined);
    assert.equal(state.slots.length, (profile.start ?? []).length, id);
    assert.ok(state.slots.every(s => s.building && !s.building.ruined));
    assert.equal(state.stats.built, 0, 'the starting village is a gift');
    assert.equal(state.gold, CONFIG.economy.startGold + (profile.startingGoldBonus ?? 0));
    assert.deepEqual(state.paths.map(p => p.name), profile.terrain.roads.map(r => r.name));
    for (const path of state.paths) {
      assert.deepEqual(path.pts.at(-1), { x: 0, y: 0 }, 'roads end at the keep');
      assert.ok(Math.hypot(path.pts[0].x, path.pts[0].y) > profile.terrain.buildRadius * 2, 'enemies appear far outside');
    }
  }
});

test('roads stay clear: no forest, rock or mountain on them and exactly one bridge at most', () => {
  for (const id of MAPS) {
    const state = createState(1, 'normal', id);
    const terrain = CONFIG.campaigns[id].terrain;
    for (const path of state.paths) {
      let crossings = 0; let wet = false;
      for (let d = 0; d <= path.length; d += 5) {
        const { x, y } = pointOnPath(path, d);
        const ground = groundAt(terrain, x, y);
        assert.ok(ground !== 'forest' && ground !== 'rock', `${id} ${path.name} at ${Math.round(x)},${Math.round(y)}: ${ground}`);
        for (const [mx, my, r] of [...terrain.mountains, ...(terrain.ore ?? [])]) assert.ok(Math.hypot(x - mx, y - my) > r);
        if (ground === 'water' && !wet) crossings++;
        wet = ground === 'water';
      }
      assert.ok(crossings <= 1, `${id} ${path.name}`);
    }
  }
});

test('the maps differ: own roads, own village ground, own resources', () => {
  const key = id => { const t = CONFIG.campaigns[id].terrain; return t.roads.map(r => r.name).join() + '|' + t.buildRadius + '|' + JSON.stringify(t.river.pts); };
  assert.equal(new Set(MAPS.map(key)).size, MAPS.length);
  assert.equal(createState(1, 'normal', 'short').slots.filter(s => s.building.type === 'house').length, 2);
  assert.equal(createState(1, 'normal', 'citadel').slots[0].building.type, 'archer');
});

test('the ground decides: water, rock and forest block, the road stays free', () => {
  const state = createState(1, 'normal', 'graupass');
  assert.equal(groundAt(T, 300, -500), 'water');
  assert.match(inspectSite(state, 'house', 300, -60).reason, /Bach/);
  assert.match(inspectSite(state, 'house', 208, -262).reason, /Felsen/);
  assert.match(inspectSite(state, 'house', -262, -305).reason, /Wald/);
  assert.match(inspectSite(state, 'house', -170, 10).reason, /Straße/);
  assert.match(inspectSite(state, 'house', -10, -400).reason, /draußen/);
  assert.match(inspectSite(state, 'house', 5, -60).reason, /Burg/);
  assert.ok(inspectSite(state, 'house', -90, -150).site);
  assert.ok(place(state, 'house', { x: -90, y: -150 }));
  assert.match(inspectSite(state, 'house', -70, -150).reason, /Abstand/);
});

test('the site gives the bonus: a tower on a hill shoots further', () => {
  const state = createState(1, 'normal', 'graupass');
  const tower = place(state, 'archer', { x: -150, y: -165 });
  assert.equal(synergyBonus(state, tower, 'range'), T.hillRange);
  assert.equal(synergyBonus(state, { ...tower, x: -20, y: -120 }, 'range'), 0);
});

test('walls snap onto any road inside the village', () => {
  const state = openAll(createState(1, 'normal', 'short'));
  state.gold = 500;
  for (const path of state.paths) {
    const p = front(path);
    const result = applyAction(state, { type: 'place', building: 'palisade', x: p.x + 12, y: p.y - 9 });
    assert.ok(result.ok, result.reason);
    const slot = state.slots[result.slot];
    assert.equal(slot.pathId, path.id);
    assert.ok(Math.abs(slot.d - (path.length - CONFIG.placement.frontDistance)) < 16);
    assert.deepEqual(state.paths[path.id].walls.map(w => w.slot), [slot.id]);
  }
  assert.match(inspectSite(state, 'palisade', -100, 200).reason, /Straße/);
});

test('clean start: a save from before NK 3.0 is refused as outdated and the game starts fresh', () => {
  const old = { saveVersion: 20, campaign: 'short', regions: [], slots: [] };
  assert.throws(() => deserialize(JSON.stringify(old)), err => err.outdated === true && /neues Dorf/.test(err.message));
  const store = new Map([['nightfall-keep:save', JSON.stringify(old)]]);
  globalThis.window = { localStorage: { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: k => store.delete(k) } };
  try {
    const saver = createSaver('nightfall-keep');
    assert.equal(saver.load(), null);
    assert.equal(saver.outdated, true);
    const fresh = createState(5, 'normal', 'short');
    assert.ok(saver.save(fresh));
    const again = createSaver('nightfall-keep');
    assert.deepEqual(again.load(), fresh);
    assert.equal(again.outdated, false);
  } finally { delete globalThis.window; }
});

test('an attack outside the view gets its label on the edge where its road comes in', () => {
  const state = createState(4, 'normal', 'graupass');
  const top = 70;
  const { x, y } = attackEntrance(state.paths[state.wave.attacks[0].pathId]);
  // Look far to the left of the entrance: the road comes in from the right edge.
  const camera = { x: x - 2000, y, zoom: 1, viewW: 1180, viewH: 820 };
  const [edge] = offscreenAttacks(state, camera, top);
  assert.equal(edge.arrow, '→');
  assert.equal(edge.alignX, 1);
  assert.equal(edge.left, camera.viewW - THEME.attackEdge.margin);
  assert.ok(Math.abs(edge.top - camera.viewH / 2) < 1, 'level with the road');
  // Below the view: the label sits on the bottom edge, above the buttons.
  const below = offscreenAttacks(state, { ...camera, x, y: y - 2000 }, top)[0];
  assert.equal(below.arrow, '↓');
  assert.equal(below.top, camera.viewH - THEME.attackEdge.bottomPadding);
  assert.equal(below.alignY, 1);
});

test('map signs never cover each other: the first keeps its place, the next steps to the nearest free row', () => {
  const taken = [];
  assert.equal(freeRow(taken, 0, 0, 200, 30, 6), 0, 'the first sign stays');
  assert.equal(freeRow(taken, 40, 10, 200, 30, 6), 46, 'an overlapping sign steps down one row');
  assert.equal(freeRow(taken, 300, 0, 80, 30, 6), 0, 'a sign beside them stays');
  assert.equal(freeRow(taken, 0, 0, 200, 30, 6), -36, 'the third steps up when down is taken');
  assert.equal(freeRow(taken, 0, 30, 200, 30, 6, 20), 102, 'never above the HUD edge, past the taken rows');
  assert.equal(taken.length, 5 * 4);
});

test('QA 15.12.: a map sign under a HUD box (goal box, scout card) moves just below it; a free sign stays', () => {
  const box = [100, 0, 400, 200];
  assert.equal(belowCovers(box, 250, 150, 120, 30, 6), 200 + 6 + 15, 'under the box: just below its bottom edge');
  assert.equal(belowCovers(box, 600, 150, 120, 30, 6), 150, 'beside the box: stays');
  assert.equal(belowCovers(box, 250, 300, 120, 30, 6), 300, 'below the box: stays');
  assert.equal(belowCovers([...box, 0, 210, 500, 300], 250, 150, 120, 30, 6), 300 + 6 + 15, 'a second box below the first: below both');
});

test('the day view frames the village, the night view adds every attack entrance', () => {
  const state = createState(1, 'normal', 'endless');
  const terrain = CONFIG.campaigns.endless.terrain;
  const day = villageBounds(terrain);
  assert.ok(day.maxX < terrain.buildRadius && day.maxX > terrain.buildRadius * 0.7);
  const night = nightViewBounds(state, terrain);
  for (const { pathId } of state.wave.attacks) {
    const { x, y } = attackEntrance(state.paths[pathId]);
    assert.ok(x >= night.minX && x <= night.maxX && y >= night.minY && y <= night.maxY);
  }
});

test('the guide leads through house, tower, night and the first council decree', () => {
  const state = createState(1, 'normal', 'short');
  const meta = { step: 0, seen: [], records: {} };
  assert.equal(campaignUnlocked(meta, 'citadel'), false);
  for (const type of ['house', 'archer']) {
    assert.equal(guideStep(meta).building, type);
    const site = buildTarget(state, type);
    assert.ok(site && applyAction(state, { type: 'place', building: type, x: site.x, y: site.y }).ok);
    assert.equal(advance(meta, 'startNight'), false, 'other actions do not advance');
    assert.ok(advance(meta, type));
  }
  const tower = state.slots.at(-1);
  const road = state.paths[state.wave.attacks[0].pathId];
  assert.ok(Math.hypot(tower.x - front(road).x, tower.y - front(road).y) < CONFIG.buildings.archer.range, 'the tower covers the attacked road');
  for (const event of ['startNight', 'watchNight', 'buyDecree']) assert.ok(advance(meta, event));
  assert.equal(guideStep(meta), undefined);
  assert.equal(campaignUnlocked(meta, 'citadel'), true);
});

test('the campaign is a path: each map opens after the one before it is won', () => {
  const order = CONFIG.campaignOrder;
  assert.deepEqual([...order].sort(), MAPS.filter(id => id !== 'endless').sort(), 'every campaign map is on the path');
  const meta = { step: 0, seen: [], records: {} };
  assert.deepEqual(order.map(id => campaignUnlocked(meta, id)), [true, true, ...Array(order.length - 2).fill(false)]);
  assert.equal(campaignUnlocked(meta, 'endless'), true);
  meta.records['graupass:easy'] = 1;
  assert.deepEqual(order.map(id => campaignUnlocked(meta, id)), [true, true, true, ...Array(order.length - 3).fill(false)], 'Graupass opens Steinkrone');
  meta.records['citadel:hard'] = 2;
  meta.records['ford:normal'] = 3;
  assert.deepEqual(order.map(id => campaignUnlocked(meta, id)), [true, true, true, true, true, ...Array(order.length - 5).fill(false)]);
  assert.equal(order.length, 10, 'ten maps on the campaign path');
});

test('every map has its own face: a story, and the later maps their own season and enemy', () => {
  for (const id of CONFIG.campaignOrder) assert.ok(CONFIG.campaigns[id].story?.length > 20, id);
  const later = ['citadel', 'ford', 'moor', 'frost', 'heath', 'cliff', 'deepwood', 'summit'];
  assert.deepEqual(later.map(id => CONFIG.campaigns[id].terrain.look), ['autumn', 'ford', 'moor', 'winter', 'heath', 'coast', 'deepwood', 'alpine']);
  // Each map's own enemy comes early: in its first special night or as company of the raiders.
  for (const [id, type] of [['ford', 'ram'], ['moor', 'bat'], ['frost', 'wolf'], ['heath', 'shaman'], ['cliff', 'ogre'], ['deepwood', 'wolf']]) assert.equal(CONFIG.campaigns[id].specials[0], type, id);
  // The finale: four roads, the last boss, and an epilogue after the last map.
  const summit = CONFIG.campaigns.summit;
  assert.equal(summit.terrain.roads.length, 4);
  assert.equal(summit.boss, 'darkness');
  assert.equal(CONFIG.campaignOrder.at(-1), 'summit');
  assert.ok(summit.epilogue.length > 20);
});

test('the suggested wall line moves along the road when the front is taken, and names why when it cannot be built', () => {
  const state = createState(1, 'normal', 'graupass');
  const pathId = state.wave.attacks[0].pathId;
  const first = suggestWallLine(state, pathId);
  state.castle.stage = 2; // room to move out
  const at = first.sites[0];
  assert.ok(place(state, 'archer', { x: at.x, y: at.y + 50 }), 'a tower beside the front spot');
  const moved = suggestWallLine(state, pathId);
  assert.equal(moved.reason, undefined);
  assert.notDeepEqual(moved.sites[0], first.sites[0]);
  state.gold = 0;
  assert.match(suggestWallLine(state, pathId).reason, /Gold/);
});

test('save v22 -> v23: a bought Schatzkammer becomes the Bauhütte', () => {
  const state = createState(4, 'normal', 'graupass');
  const old = JSON.parse(serialize(state));
  old.saveVersion = 22;
  old.council.decrees = { tax: true, trade: true, treasury: true };
  const loaded = deserialize(JSON.stringify(old));
  assert.deepEqual(loaded.council.decrees, { tax: true, trade: true, builders: true });
});

test('Klippenwacht: the sea blocks building and names itself', () => {
  const state = openAll(createState(1, 'normal', 'cliff'));
  const terrain = CONFIG.campaigns.cliff.terrain;
  assert.equal(groundAt(terrain, 700, 0), 'water');
  assert.match(inspectSite(state, 'house', 700, 0).reason, /Meer/);
  assert.equal(inspectSite(state, 'house', -120, -230).reason ?? null, null, 'the cliff top is free ground');
});


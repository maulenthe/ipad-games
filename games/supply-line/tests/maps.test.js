// SL-012: map 2 "Messingküste" (two paths that meet, scarce coal), map choice, records per map.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState, SAVE_VERSION } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { deserialize } from '../src/sim/save-format.js';
import { getMap, mapIds, pointOnPath, routeLen, TERRAIN } from '../src/sim/map.js';
import { checkPlacement } from '../src/sim/buildings.js';
import { spawnEnemy, findTarget, damageEnemy } from '../src/sim/combat.js';
import { startWave, mapHpFactor } from '../src/sim/waves.js';
import { summarize } from '../src/sim/stats.js';
import { tipCandidates } from '../src/hints.js';
import { normalizeBest, enterResult, isBetter, recordText } from '../src/records.js';
import { run, playBot } from './helpers.js';
import { SOLID_M, PASSIVE_M } from './bots-messing.js';

const M2 = 'messingkueste';

test('maps: every map is complete and consistent', () => {
  assert.deepEqual(mapIds().slice(0, 5), ['kohlental', 'messingkueste', 'kupferschlucht', 'rostfluss', 'eisenkessel']);
  assert.ok(mapIds().includes('bergpass'), 'chapter II map 6');
  assert.ok(mapIds().includes('ausgeschoepft'), 'chapter II map 8');
  for (const id of mapIds()) {
    const d = CONFIG.maps[id];
    const m = getMap(id);
    assert.ok(d.name && d.blurb && d.wonTip, `${id}: name, blurb, wonTip`);
    for (const k of ['forest', 'chainB', 'chainC', 'chainD']) assert.ok(d.where?.[k], `${id}: where.${k}`);
    // HQ on ground, camera on the map, every resource reachable as a field.
    for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) assert.equal(m.terrainAt(m.hq.col + c, m.hq.row + r), TERRAIN.ground, `${id}: HQ tile`);
    assert.ok(m.camera.col >= 0 && m.camera.col < m.cols && m.camera.row >= 0 && m.camera.row < m.rows);
    for (const name of ['forest', 'ore', 'coal', 'oil', 'copper']) {
      assert.ok(m.terrain.includes(TERRAIN[name]), `${id}: has ${name}`);
    }
    // Every route starts and ends off the map and is long enough for a 45–90 minute match.
    for (const r of m.routes) {
      const [sx, sy] = r.pts[0];
      const [ex, ey] = r.pts[r.pts.length - 1];
      assert.ok(m.terrainAt(Math.floor(sx), Math.floor(sy)) < 0 && m.terrainAt(Math.floor(ex), Math.floor(ey)) < 0, `${id}: route ends off-map`);
      assert.ok(r.len >= 80, `${id}: route length ${r.len}`);
    }
  }
});

test('Messingküste: two routes from two piers meet at the junction and share the exit', () => {
  const m = getMap(M2);
  assert.equal(m.routes.length, 2);
  const [a, b] = m.routes;
  assert.notDeepEqual(a.pts[0], b.pts[0], 'two entrances');
  assert.deepEqual(a.pts[a.pts.length - 1], b.pts[b.pts.length - 1], 'one exit');
  // From the junction on both routes run on the same tiles.
  const j = b.junction;
  const p = { x: 0, y: 0 };
  const q = { x: 0, y: 0 };
  const da = a.pts.findIndex(([x, y]) => x === j[0] && y === j[1]);
  assert.ok(da > 0, 'the junction lies on the main route');
  let atA = 0;
  for (let i = 0; i < da; i++) atA += a.segLen[i];
  const atB = b.len - (a.len - atA);
  for (let d = 0; d <= a.len - atA; d += 0.5) {
    pointOnPath(m, atA + d, p, 0);
    pointOnPath(m, atB + d, q, 1);
    assert.ok(Math.hypot(p.x - q.x, p.y - q.y) < 1e-6, `shared tail at +${d}`);
  }
  // Piers cross the water: the path tiles in the sea stay path tiles (north pier from the east, south pier from below).
  assert.equal(m.terrainAt(38, 2), TERRAIN.path);
  assert.equal(m.terrainAt(35, 24), TERRAIN.path);
  assert.equal(m.terrainAt(38, 5), TERRAIN.water);
  assert.equal(m.terrainAt(33, 24), TERRAIN.water);
});

test('Messingküste: coal is scarce (3 fields), water blocks building', () => {
  const m = getMap(M2);
  const count = (t) => m.terrain.reduce((n, x) => n + (x === t ? 1 : 0), 0);
  assert.equal(count(TERRAIN.coal), 3);
  assert.ok(getMap('kohlental').terrain.filter((x) => x === TERRAIN.coal).length > 3, 'Kohlental has more coal');
  const s = createState(1, M2);
  s.gold = 5000;
  const r = checkPlacement(s, 'crossbow', 36, 11);
  assert.equal(r.ok, false);
  assert.match(r.reason, /Wasser/);
  assert.equal(checkPlacement(s, 'crossbow', 27, 11).ok, true);
  // Own face 09.12.: the water arms between the mole and the quays block building, not carriers.
  assert.equal(checkPlacement(s, 'crossbow', 27, 10).ok, false);
  assert.equal(checkPlacement(s, 'crossbow', 27, 15).ok, false);
});

test('waves on two routes: enemies take turns, every group starts on another route', () => {
  const s = createState(3, M2);
  startWave(s, false);
  const byRoute = [0, 0];
  for (const q of s.spawnQueue) byRoute[q.route] += 1;
  assert.ok(Math.abs(byRoute[0] - byRoute[1]) <= 1, `split ${byRoute}`);
  run(s, 8);
  assert.ok(s.enemies.some((e) => e.route === 0) && s.enemies.some((e) => e.route === 1));
  // Each enemy stands on its own route.
  const m = getMap(M2);
  const p = { x: 0, y: 0 };
  for (const e of s.enemies) {
    pointOnPath(m, e.pos, p, e.route);
    assert.ok(Math.hypot(p.x - e.x, p.y - e.y) < 1e-6);
  }
  // Kohlental keeps a single route.
  const k = createState(3);
  startWave(k, false);
  assert.ok(k.spawnQueue.every((q) => q.route === 0));
});

test('target "first" compares the distance left to the exit across routes', () => {
  const s = createState(1, M2);
  const m = getMap(M2);
  const lenA = routeLen(m, 0);
  const lenB = routeLen(m, 1);
  assert.ok(lenA > lenB); // own face 09.12.: the north route runs a loop first
  // Both just after the junction. a has walked further, but b is closer to the exit.
  spawnEnemy(s, 'runner', 1, lenA - 50.6, 0); // 50.6 tiles left
  spawnEnemy(s, 'runner', 1, lenB - 50, 1); // 50 tiles left
  const [a, b] = s.enemies;
  assert.ok(a.pos > b.pos);
  assert.equal(findTarget(s, 18.5, 12.5, 8, 'first'), b);
  assert.equal(findTarget(s, 18.5, 12.5, 8, 'last'), a);
});

test('a boss brood stays on the route of its boss', () => {
  const s = createState(1, M2);
  s.waveHp = 1;
  spawnEnemy(s, 'colossus', 1, 30, 1);
  damageEnemy(s, s.enemies[0], 1e6);
  const brood = s.enemies.filter((e) => e.hp > 0);
  assert.equal(brood.length, CONFIG.enemies.colossus.spawnOnDeath[0][1]);
  for (const e of brood) assert.equal(e.route, 1);
  // They keep their route while they walk on.
  applyAction(s, { type: 'build', building: 'crossbow', col: 27, row: 14 });
  run(s, 1);
  for (const e of s.enemies) assert.equal(e.route, 1);
});

test('map HP ramp: from wave 20 to 36 the Messingküste enemies get much tougher (SL-026, Balance 2026-11-30)', () => {
  const MAX = CONFIG.maps[M2].hpRamp[2];
  assert.ok(MAX >= 1.4 && MAX <= 2); // own face 09.12.: 1.77 → 1.5
  assert.equal(mapHpFactor('kohlental', 40), 1);
  assert.equal(mapHpFactor(M2, 10), 1);
  assert.equal(mapHpFactor(M2, 20), 1);
  assert.ok(mapHpFactor(M2, 28) > 1 && mapHpFactor(M2, 28) < MAX);
  assert.ok(Math.abs(mapHpFactor(M2, 36) - MAX) < 1e-9);
  assert.ok(Math.abs(mapHpFactor(M2, 40) - MAX) < 1e-9);
  const s = createState(1, M2);
  s.wave = 35;
  startWave(s, false);
  assert.ok(Math.abs(s.waveHp - CONFIG.waves.list[35].hp * MAX) < 1e-9);
});

test('tips name the places of the current map, once per map', () => {
  const k = createState(1);
  const m = createState(1, M2);
  const tk = tipCandidates(k);
  const tm = tipCandidates(m);
  assert.ok(tk.find((t) => t.id === 'sawmill').text.includes(CONFIG.maps.kohlental.where.forest));
  const saw = tm.find((t) => t.id === `sawmill:${M2}`);
  assert.ok(saw && saw.text.includes(CONFIG.maps[M2].where.forest));
  assert.ok(tm.some((t) => t.id === `routes:${M2}` && t.text.includes('2 Pfade')), 'two-path tip');
  assert.ok(!tk.some((t) => t.id.startsWith('routes')), 'no two-path tip on Kohlental');
  m.tech.chainB = true;
  m.buildings.push({ ...m.buildings[0], id: 999, type: 'lab' });
  assert.ok(tipCandidates(m).some((t) => t.id === `chainB:${M2}` && t.text.includes('3 Feldern')));
});

test('end screen: the victory text names the map', () => {
  const s = createState(1, M2);
  s.phase = 'won';
  s.lives = 4;
  assert.equal(summarize(s).tip, CONFIG.maps[M2].wonTip);
  const k = createState(1);
  k.phase = 'won';
  k.lives = 4;
  assert.equal(summarize(k).tip, CONFIG.maps.kohlental.wonTip);
});

test('records per map: old single record moves to Kohlental, each map keeps its own best', () => {
  assert.deepEqual(normalizeBest(null), {});
  assert.deepEqual(normalizeBest({ wave: 23, won: false, lives: 0 }), { kohlental: { normal: { wave: 23, won: false, lives: 0 } } });
  let best = { wave: 23, won: false, lives: 0 }; // v0.9 meta
  // First match on map 2: no badge yet, Kohlental record untouched.
  let r = enterResult(best, M2, { wave: 12, won: false, lives: 0 });
  assert.equal(r.badge, null);
  assert.deepEqual(r.best.kohlental.normal, { wave: 23, won: false, lives: 0 });
  assert.deepEqual(r.best[M2].normal, { wave: 12, won: false, lives: 0 });
  best = r.best;
  // Worse result: badge shows the old record.
  r = enterResult(best, M2, { wave: 9, won: false, lives: 0 });
  assert.deepEqual(r.badge, { isNew: false, text: 'Welle 12' });
  // Better result: new record.
  r = enterResult(best, M2, { wave: 40, won: true, lives: 7 });
  assert.deepEqual(r.badge, { isNew: true });
  assert.equal(recordText(r.best[M2].normal), 'Sieg mit 7 Leben');
  assert.equal(recordText(undefined), 'Noch keine Partie');
  assert.ok(isBetter({ wave: 40, won: true, lives: 1 }, { wave: 40, won: false, lives: 0 }));
  assert.ok(!isBetter({ wave: 40, won: true, lives: 3 }, { wave: 40, won: true, lives: 3 }));
});

test('migration v10 -> v11: old saves play on Kohlental, enemies on route 0', () => {
  const s = createState(5);
  startWave(s, false);
  run(s, 6);
  const old = JSON.parse(JSON.stringify(s));
  old.saveVersion = 10;
  delete old.mapId;
  for (const e of old.enemies) delete e.route;
  for (const q of old.spawnQueue) delete q.route;
  const back = deserialize(JSON.stringify(old));
  assert.equal(back.saveVersion, SAVE_VERSION);
  assert.equal(back.mapId, 'kohlental');
  assert.ok(back.enemies.length > 0 && back.enemies.every((e) => e.route === 0));
  assert.ok(back.spawnQueue.every((q) => q.route === 0));
  run(back, 5);
});

test('balance Messingküste: a passive player loses early', () => {
  const s = playBot(PASSIVE_M, { mapId: M2, untilWave: 10 });
  assert.equal(s.phase, 'lost');
  assert.ok(s.wave <= 5, `lost in wave ${s.wave}`);
});

// The boss wave 40 is all or nothing (the Leviathan takes every life), so "narrow" means: the same
// build list without upgrades loses before the end (v0.40.0, Balance Tesla/Mörser).
test('balance Messingküste: a solid bot wins all 40 waves in 45–90 minutes, only with upgrades', () => {
  const s = playBot(SOLID_M, { mapId: M2, spend: true });
  assert.equal(s.phase, 'won', `lost in wave ${s.wave}`);
  assert.ok(s.lives >= 1, `${s.lives} lives left`);
  const plain = playBot(SOLID_M, { mapId: M2 });
  assert.equal(plain.phase, 'lost', `without upgrades: ${plain.phase} with ${plain.lives} lives`);
  const minutes = s.time / 60;
  assert.ok(minutes >= 45 && minutes <= 95, `match length ${minutes.toFixed(0)} min`);
  // Scarce coal: at most 3 collieries fit, so chain B and D share them.
  assert.ok(s.buildings.filter((b) => b.type === 'colliery').length <= 3);
});

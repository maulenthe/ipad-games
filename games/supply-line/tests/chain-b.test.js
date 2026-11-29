// SL-005: chain B (ore + coal -> iron -> grenades), steam mortar with area damage, armoured beetle.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState, step, SAVE_VERSION } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { spawnEnemy, hitDamage, damageEnemy } from '../src/sim/combat.js';
import { isUnlocked } from '../src/sim/buildings.js';
import { deserialize } from '../src/sim/save-format.js';
import { getMap, pointOnPath } from '../src/sim/map.js';
import { DT, run, playBot, SOLID, SOLID_B } from './helpers.js';

const build = (s, building, col, row) => applyAction(s, { type: 'build', building, col, row });

/** Rich, quiet state with chain B researched and a depot line from the HQ to ore and coal. */
function withChainB() {
  const s = createState(1);
  s.gold = 10000;
  s.countdown = 1e9;
  s.fp = 1000;
  assert.equal(applyAction(s, { type: 'research', node: 'chainB' }).ok, true);
  for (const [c, r] of [[7, 11], [7, 14], [10, 14], [13, 14], [15, 13], [17, 14], [20, 14]]) {
    assert.equal(build(s, 'depot', c, r).ok, true, `depot ${c},${r}`);
  }
  return s;
}

test('chain B buildings need the research "Kette B"', () => {
  const s = createState(1);
  s.gold = 10000;
  for (const type of ['mine', 'colliery', 'smelter', 'foundry', 'mortar']) {
    assert.equal(isUnlocked(s, type), false);
    const r = build(s, type, 10, 10);
    assert.equal(r.ok, false);
    assert.match(r.reason, /Kette B/);
  }
  s.fp = CONFIG.tech.nodes.chainB.cost;
  assert.equal(applyAction(s, { type: 'research', node: 'chainB' }).ok, true);
  assert.equal(isUnlocked(s, 'mortar'), true);
  assert.equal(build(s, 'mortar', 10, 10).ok, true);
});

test('mine only on ore, colliery only on coal', () => {
  const s = withChainB();
  assert.match(build(s, 'mine', 22, 15).reason, /Erzader/);
  assert.match(build(s, 'colliery', 18, 15).reason, /Kohleflöz/);
  assert.equal(build(s, 'mine', 18, 15).ok, true);
  assert.equal(build(s, 'colliery', 22, 15).ok, true);
});

test('smelter needs ore AND coal, foundry casts 2 grenades per iron', () => {
  const s = withChainB();
  build(s, 'smelter', 21, 16);
  const smelter = s.buildings.at(-1);
  smelter.input.ore = 2;
  run(s, 5);
  assert.equal(smelter.status, 'noInput', 'ore alone is not enough');
  assert.equal(smelter.made.iron ?? 0, 0);
  smelter.input.coal = 1;
  run(s, CONFIG.buildings.smelter.recipe.time + DT);
  assert.equal(smelter.made.iron, 1);
  assert.equal(smelter.used.ore, 1);
  assert.equal(smelter.used.coal, 1);

  build(s, 'foundry', 20, 17);
  const foundry = s.buildings.at(-1);
  foundry.input.iron = 1;
  run(s, CONFIG.buildings.foundry.recipe.time + DT);
  assert.equal(foundry.made.grenades, 2);
});

test('the full chain delivers grenades to a mortar', () => {
  const s = withChainB();
  for (const [t, c, r] of [['mine', 18, 15], ['colliery', 22, 15], ['smelter', 21, 16], ['foundry', 20, 17], ['mortar', 17, 17]]) {
    assert.equal(build(s, t, c, r).ok, true, t);
  }
  run(s, 60);
  const mortar = s.buildings.find((b) => b.type === 'mortar');
  assert.ok(mortar.input.grenades >= 4, `grenades ${mortar.input.grenades}`);
});

test('armour: every hit loses the armour value, but at least minDamage gets through', () => {
  const armor = CONFIG.enemies.beetle.armor;
  assert.equal(hitDamage('beetle', 7), 7 - armor);
  assert.equal(hitDamage('beetle', 1), CONFIG.combat.minDamage);
  assert.equal(hitDamage('runner', 7), 7);
  const s = createState(1);
  spawnEnemy(s, 'beetle', 1);
  const e = s.enemies[0];
  const hp = e.hp;
  damageEnemy(s, e, CONFIG.buildings.crossbow.tower.damage);
  assert.equal(e.hp, hp - (CONFIG.buildings.crossbow.tower.damage - armor));
  assert.equal(CONFIG.enemies.beetle.leak, 2, 'a beetle at the end of the path costs 2 lives');
});

test('mortar: area damage on landing, no shots inside the minimum range', () => {
  const s = withChainB();
  build(s, 'mortar', 17, 17); // centre 17.5 / 17.5, the lower lane runs at y = 20.5
  const mortar = s.buildings.at(-1);
  mortar.input.grenades = 8;
  // Three runners close together on the lower lane, 3 tiles from the mortar.
  for (let i = 0; i < 3; i++) spawnEnemy(s, 'runner', 10);
  // Freeze them in place (speed would move them along the path otherwise).
  const speed = CONFIG.enemies.runner.speed;
  CONFIG.enemies.runner.speed = 0;
  try {
    const hp0 = s.enemies.map((e) => e.hp);
    // stepEnemies recomputes x/y from pos – find pos values on the lower lane near x = 17.5.
    const map = getMap(s.mapId);
    const p = { x: 0, y: 0 };
    let base = 0;
    for (let d = 0; d < map.pathLen; d += 0.05) { pointOnPath(map, d, p); if (Math.abs(p.y - 20.5) < 1e-6 && p.x >= 17.5) { base = d; break; } }
    s.enemies.forEach((e, i) => { e.pos = base + i * 0.3; });
    run(s, CONFIG.buildings.mortar.tower.flight + 0.2);
    assert.equal(mortar.shots, 1);
    assert.equal(s.enemies.filter((e, i) => e.hp < hp0[i]).length, 3, 'all three are hit by one shell');
    assert.ok(mortar.dealt >= 3 * CONFIG.buildings.mortar.tower.damage - 1);
  } finally {
    CONFIG.enemies.runner.speed = speed;
  }

  // Minimum range: an enemy right next to the mortar is ignored.
  const t = withChainB();
  build(t, 'mortar', 7, 13); // next to the left lane (x = 6.5)
  const m2 = t.buildings.at(-1);
  m2.input.grenades = 8;
  spawnEnemy(t, 'runner', 10);
  CONFIG.enemies.runner.speed = 0;
  try {
    const map = getMap(t.mapId);
    const p = { x: 0, y: 0 };
    for (let d = 0; d < map.pathLen; d += 0.05) { pointOnPath(map, d, p); if (Math.abs(p.x - 6.5) < 1e-6 && Math.abs(p.y - 13.5) < 0.05) { t.enemies[0].pos = d; break; } }
    run(t, 1);
    assert.equal(m2.shots, 0, 'too close for the mortar');
  } finally {
    CONFIG.enemies.runner.speed = speed;
  }
});

test('mortar without grenades stays silent and reports it', () => {
  const s = withChainB();
  build(s, 'mortar', 17, 17);
  const mortar = s.buildings.at(-1);
  step(s, DT);
  assert.equal(mortar.status, 'noAmmo');
  assert.equal(mortar.shots, 0);
});

test('lab prefers iron: 1 iron gives 3 FP, 1 bolt gives 1 FP', () => {
  const s = withChainB();
  s.fp = 0;
  s.buildings[0].store.bolts = 0;
  build(s, 'lab', 10, 10);
  const lab = s.buildings.at(-1);
  lab.input.iron = 1;
  lab.input.bolts = 1;
  const time = CONFIG.buildings.lab.lab.time;
  run(s, time + DT);
  assert.equal(s.fp, CONFIG.buildings.lab.lab.fp.iron);
  assert.equal(lab.used.iron, 1, 'iron is used first');
  run(s, time + DT);
  assert.equal(s.fp, CONFIG.buildings.lab.lab.fp.iron + CONFIG.buildings.lab.lab.fp.bolts);
});

test('migration v4 -> v5: HQ stores the new goods, labs accept iron, shells exist', () => {
  const s = createState(3);
  s.gold = 1000;
  build(s, 'lab', 10, 10);
  const old = JSON.parse(JSON.stringify(s));
  old.saveVersion = 4;
  delete old.shells;
  for (const g of ['ore', 'coal', 'iron', 'grenades']) { delete old.buildings[0].store[g]; delete old.buildings[0].incoming[g]; }
  const lab = old.buildings.find((b) => b.type === 'lab');
  delete lab.input.iron; delete lab.incoming.iron; delete lab.req.iron;
  const back = deserialize(JSON.stringify(old));
  assert.equal(back.saveVersion, SAVE_VERSION);
  assert.deepEqual(back.shells, []);
  assert.equal(back.buildings[0].store.iron, 0);
  assert.equal(back.buildings.find((b) => b.type === 'lab').input.iron, 0);
  run(back, 5);
});

test('balance: crossbows alone fall before wave 20, chain B with mortars holds', () => {
  const xbOnly = playBot(SOLID);
  assert.equal(xbOnly.phase, 'lost', 'beetles need mortars');
  assert.ok(xbOnly.wave >= 12, `crossbows alone hold until wave ${xbOnly.wave}`);
  const withB = playBot(SOLID_B, { untilWave: 20 });
  assert.equal(withB.phase, 'build', 'survives wave 20');
  assert.equal(withB.wave, 20);
  assert.ok(withB.buildings.some((b) => b.type === 'mortar'));
});

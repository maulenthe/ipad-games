// SL-006: tower upgrade paths for crossbow and mortar (VISION §6, Bloons rule, tier 3 via research).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState, step, SAVE_VERSION } from '../src/sim/state.js';
import { applyAction, refundFor } from '../src/sim/actions.js';
import { spawnEnemy } from '../src/sim/combat.js';
import { towerStats, checkTowerUpgrade } from '../src/sim/towers.js';
import { getMap, pointOnPath } from '../src/sim/map.js';
import { deserialize } from '../src/sim/save-format.js';
import { DT, run, playBot, SOLID_B, solidB } from './helpers.js';

const build = (s, building, col, row) => applyAction(s, { type: 'build', building, col, row });
const up = (s, id, path) => applyAction(s, { type: 'upgradeTower', id, path });
const XB = CONFIG.buildings.crossbow;
const MO = CONFIG.buildings.mortar;

function rich() {
  const s = createState(1);
  s.gold = 100000;
  s.fp = 10000;
  s.countdown = 1e9;
  return s;
}

/** Path distance of the first point on the lane y = laneY with x >= minX. */
function posAt(s, laneY, minX) {
  const map = getMap(s.mapId);
  const p = { x: 0, y: 0 };
  for (let d = 0; d < map.pathLen; d += 0.02) {
    pointOnPath(map, d, p);
    if (Math.abs(p.y - laneY) < 1e-6 && p.x >= minX) return d;
  }
  throw new Error('lane not found');
}

/** Spawns a frozen enemy at path distance pos (speed 0 via slowF = 0 and a long slowT). */
function frozen(s, type, pos, hpMul = 50) {
  spawnEnemy(s, type, hpMul);
  const e = s.enemies.at(-1);
  e.pos = pos;
  e.slowT = 1e9;
  e.slowF = 0;
  pointOnPath(getMap(s.mapId), pos, e);
  return e;
}

test('upgrades change the tower stats and cost gold (counted for the refund)', () => {
  const s = rich();
  build(s, 'crossbow', 9, 5);
  const b = s.buildings.at(-1);
  const gold = s.gold;
  assert.equal(up(s, b.id, 0).ok, true);
  assert.equal(towerStats(b).range, XB.tower.range + 0.8);
  assert.equal(s.gold, gold - XB.paths[0].tiers[0].cost);
  assert.equal(up(s, b.id, 1).ok, true);
  assert.ok(Math.abs(towerStats(b).interval - XB.tower.interval * XB.paths[1].tiers[0].mul.interval) < 1e-3);
  assert.deepEqual(b.ups, [1, 1]);
  const paid = XB.cost + XB.paths[0].tiers[0].cost + XB.paths[1].tiers[0].cost;
  assert.equal(refundFor(b), Math.floor(paid * CONFIG.economy.refundRate));
  const poor = rich();
  build(poor, 'crossbow', 9, 5);
  poor.gold = 10;
  assert.match(up(poor, poor.buildings.at(-1).id, 0).reason, /Gold/);
  assert.equal(up(poor, poor.buildings[0].id, 0).ok, false, 'HQ has no upgrade paths');
});

test('Bloons rule: only one path beyond tier 2, tier 3 needs "Meisterstufe"', () => {
  const s = rich();
  build(s, 'crossbow', 9, 5);
  const b = s.buildings.at(-1);
  for (let i = 0; i < 2; i++) { assert.equal(up(s, b.id, 0).ok, true); assert.equal(up(s, b.id, 1).ok, true); }
  const r = up(s, b.id, 0);
  assert.equal(r.ok, false);
  assert.match(r.reason, /Meisterstufe/);
  s.tech.ammoEff = true;
  assert.equal(applyAction(s, { type: 'research', node: 'masterwork' }).ok, true);
  assert.equal(up(s, b.id, 0).ok, true, 'path 1 to tier 3');
  const other = up(s, b.id, 1);
  assert.equal(other.ok, false);
  assert.match(other.reason, /Nur eine Ausbaulinie/);
  assert.equal(checkTowerUpgrade(s, b, 0).rule, 'max');
  assert.deepEqual(b.ups, [3, 2]);
  assert.equal(towerStats(b).range, 7.5, 'sniper');
});

test('Durchschlag ignores armour – crossbows become a real answer to beetles', () => {
  const s = rich();
  build(s, 'crossbow', 9, 5);
  const b = s.buildings.at(-1);
  b.input.bolts = 20;
  const e = frozen(s, 'beetle', posAt(s, 4.5, 9.5));
  let hp = e.hp;
  step(s, DT);
  assert.equal(hp - e.hp, XB.tower.damage - CONFIG.enemies.beetle.armor, 'plain bolt loses 4 to armour');
  up(s, b.id, 0); up(s, b.id, 0); // Langer Lauf, Durchschlag
  b.cooldown = 0;
  hp = e.hp;
  step(s, DT);
  assert.ok(Math.abs(hp - e.hp - towerStats(b).damage) < 1e-9, 'pierce 4 cancels the armour');
  assert.ok(towerStats(b).damage > XB.tower.damage + 2, 'SL-026: both tiers raise the damage too');
});

test('Bolzenhagel hits 3 enemies per shot and uses 1 bolt per hit', () => {
  const s = rich();
  s.tech.ammoEff = false;
  build(s, 'crossbow', 9, 5);
  const b = s.buildings.at(-1);
  b.ups = [0, 3];
  b.input.bolts = 20;
  const base = posAt(s, 4.5, 8);
  for (let i = 0; i < 4; i++) frozen(s, 'runner', base + i * 0.4);
  step(s, DT);
  assert.equal(b.shots, 1);
  assert.equal(s.enemies.filter((e) => e.hp < e.maxHp).length, 3);
  assert.equal(b.used.bolts, 3);
});

test('Rauch slows every enemy hit, Großkaliber triples the damage', () => {
  const s = rich();
  build(s, 'depot', 7, 11); build(s, 'depot', 7, 14); build(s, 'depot', 10, 14); build(s, 'depot', 13, 14);
  s.tech.chainB = true;
  build(s, 'mortar', 13, 17);
  const m = s.buildings.at(-1);
  m.input.grenades = 8;
  m.ups = [0, 1]; // Rauch
  spawnEnemy(s, 'runner', 50);
  const e = s.enemies.at(-1);
  e.pos = posAt(s, 20.5, 14);
  const pos0 = e.pos;
  run(s, MO.tower.flight + 0.1 + DT);
  assert.ok(e.slowT > 0, 'slowed after the hit');
  const before = e.pos;
  run(s, 0.5);
  const moved = e.pos - before;
  assert.ok(Math.abs(moved - 0.5 * CONFIG.enemies.runner.speed * 0.6) < 0.05, `moved ${moved}`);
  assert.ok(pos0 < e.pos);

  const t = createState(1);
  assert.equal(towerStats({ type: 'mortar', ups: [3, 0] }).damage, towerStats({ type: 'mortar', ups: [2, 0] }).damage * 3);
  assert.equal(towerStats({ type: 'mortar', ups: [3, 0] }).ammoPerShot, 2);
  assert.equal(towerStats({ type: 'mortar', ups: [0, 3] }).interval, MO.tower.interval * 0.5);
  assert.equal(t.mines.length, 0);
});

test('Haftminen: a shell leaves a mine that explodes at the next enemy', () => {
  const s = rich();
  for (const [c, r] of [[7, 11], [7, 14], [10, 14], [13, 14]]) build(s, 'depot', c, r);
  s.tech.chainB = true;
  build(s, 'mortar', 13, 17);
  const m = s.buildings.at(-1);
  m.input.grenades = 8;
  m.ups = [0, 2];
  const lane = posAt(s, 20.5, 13.5);
  const target = frozen(s, 'runner', lane, 1000);
  run(s, MO.tower.flight + 0.1);
  assert.equal(s.mines.length, 1, 'mine dropped');
  // Remove the first enemy; a new one walks into the mine.
  target.hp = 0;
  run(s, DT);
  s.enemies.length = 0;
  m.input.grenades = 0;
  const mine = s.mines[0];
  const walker = frozen(s, 'runner', lane - 3, 50);
  walker.slowT = 0;
  const hp = walker.hp;
  run(s, 3.5);
  assert.equal(s.mines.length, 0, 'mine went off');
  assert.ok(walker.hp < hp, 'walker took damage');
  assert.ok(Math.hypot(walker.x - mine.x, walker.y - mine.y) < 1.5);
});

test('migration v5 -> v6: towers get upgrade levels, mines list exists', () => {
  const s = rich();
  build(s, 'crossbow', 9, 5);
  const old = JSON.parse(JSON.stringify(s));
  old.saveVersion = 5;
  delete old.mines;
  for (const b of old.buildings) { delete b.ups; delete b.dealt; }
  const back = deserialize(JSON.stringify(old));
  assert.equal(back.saveVersion, SAVE_VERSION);
  assert.deepEqual(back.mines, []);
  assert.deepEqual(back.buildings.at(-1).ups, [0, 0]);
  run(back, 2);
});

test('balance: upgrades are worth it – the same bot with upgrades gets further', () => {
  const plain = playBot(SOLID_B);
  const withUps = playBot(solidB(25, true));
  assert.ok(withUps.wave > plain.wave, `with upgrades wave ${withUps.wave} vs plain wave ${plain.wave}`);
  assert.ok(withUps.wave >= 20);
  assert.ok(withUps.buildings.some((b) => (b.ups?.[0] ?? 0) + (b.ups?.[1] ?? 0) >= 3));
});

// QA-Spaß 13.12. (Salzküste: „Präzision ×24 – 24 einzelne Ausbauten, eine Klickorgie“): one tap for all towers of a type
// at the same stage – only towers at the same next tier. QA-Spaß 14.12.: with gold for some, it buys those – the tapped
// tower first, then the ones with the most kills.
test('upgradeSame: every crossbow at the same stage takes the upgrade in one action, as many as the gold pays', () => {
  const s = rich();
  const ids = [];
  for (const [c, r] of [[9, 5], [11, 5], [13, 5], [9, 9], [11, 9], [13, 9], [7, 5]]) {
    if (ids.length === 4) break;
    const r0 = build(s, 'crossbow', c, r);
    if (r0.ok) ids.push(r0.id);
  }
  assert.equal(ids.length, 4, 'four crossbows stand');
  const [a, b, c, d] = ids;
  assert.equal(up(s, b, 0).ok, true, 'one crossbow is a stage ahead');
  const cost = XB.paths[0].tiers[0].cost;
  const tower = (id) => s.buildings.find((x) => x.id === id);
  tower(c).kills = 3;
  tower(d).kills = 9;
  // No gold for one: nothing happens.
  s.gold = cost - 1;
  const short = applyAction(s, { type: 'upgradeSame', id: a, path: 0 });
  assert.equal(short.ok, false);
  assert.match(short.reason, /Nicht genug Gold/);
  assert.equal(tower(a).ups?.[0] ?? 0, 0);
  // Gold for two of three: the tapped one and the one with the most kills.
  s.gold = cost * 2 + 1;
  const part = applyAction(s, { type: 'upgradeSame', id: a, path: 0 });
  assert.deepEqual(part.ids, [a, d], 'tapped tower first, then the most kills');
  assert.equal(s.gold, 1);
  assert.equal(tower(c).ups?.[0] ?? 0, 0, 'the third waits for gold');
  // The rest: the last one at stage 0 alone is no longer „the same stage“ as the tapped one – tap it.
  s.gold = cost;
  const r = applyAction(s, { type: 'upgradeSame', id: c, path: 0 });
  assert.equal(r.ok, true);
  assert.deepEqual(r.ids, [c]);
  assert.equal(s.gold, 0);
  for (const id of ids) assert.equal(tower(id).ups[0], 1, 'all four at stage 1');
});

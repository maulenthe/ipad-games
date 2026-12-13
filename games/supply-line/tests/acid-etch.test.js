// „Säure frisst Panzer“ (SL-Lead 06.12., Säule 3 „Türme mit Charakter“; Salzküste first, every acid map since 08.12.):
// an etched enemy loses CONFIG.combat.etchArmor armour against every hit – the acid sprayer opens beetles for the
// crossbows behind it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { spawnEnemy, damageEnemy } from '../src/sim/combat.js';
import { etchPierce } from '../src/sim/corrosion.js';
import { playBot } from './helpers.js';
import { CHAPTER_2_EN } from '../src/maps-chapter2.js';
import { ACID_S, BOWS_S, PASSIVE_S } from './bots-salz.js';

const etched = { remaining: 2, damagePerSecond: 6, elapsed: 0 };
const crossbowHit = (mapId, corrosion) => {
  const s = createState(1, mapId, 'normal', 'campaign');
  spawnEnemy(s, 'beetle', 1, 3);
  const e = s.enemies[0];
  e.corrosion = corrosion;
  const hp = e.hp;
  damageEnemy(s, e, CONFIG.buildings.crossbow.tower.damage);
  return hp - e.hp;
};

test('an etched beetle loses armour on both acid maps', () => {
  const bolt = CONFIG.buildings.crossbow.tower.damage;
  const armor = CONFIG.enemies.beetle.armor;
  assert.equal(crossbowHit('salzkueste', null), bolt - armor, 'unetched: full armour');
  // Probe „Säure zersetzt“ (12.12.): on Salzküste the etched hit is +acidVuln on top (tests/acid-vuln.test.js).
  assert.equal(crossbowHit('salzkueste', etched), (bolt - armor + CONFIG.combat.etchArmor) * (1 + CONFIG.combat.acidVuln), 'etched: armour minus etchArmor');
  assert.equal(crossbowHit('salzkueste', { ...etched, remaining: 0 }), bolt - armor, 'worn off: armour is back');
  // „Säure zersetzt“ rolled out to Hafenfestung (CEO-Ja 13.12.): the same hit as on Salzküste.
  assert.equal(crossbowHit('hafenfestung', etched), crossbowHit('salzkueste', etched), 'Hafenfestung too (08.12., 13.12.)');
  assert.equal(etchPierce({ corrosion: etched }), CONFIG.combat.etchArmor);
  assert.equal(etchPierce({ corrosion: null }), 0);
});

test('the Salzküste learn card names the armour the acid eats (DE and EN)', () => {
  const n = String(CONFIG.combat.etchArmor);
  const de = CONFIG.maps.salzkueste.campaign.learn[0];
  assert.match(de.tip, new RegExp(`${n} Panzerung`));
  assert.match(CHAPTER_2_EN.salzkueste.campaign.learn[0].tip, new RegExp(`${n} less armour`));
});

// Own shape 08.12. (SL 1.1 Punkt 7): the main bot keeps every life with the acid; the same network with crossbows
// only loses. The etching opens every armoured enemy that passes the sprayers (the lives gap of the old shape is
// no longer measurable at 20 ♥ – Hafenfestung below keeps the with/without comparison).
test('Salzküste rewards the acid sprayer in front of crossbows: all lives, every etched beetle falls, crossbows alone bleed', async () => {
  const opts = { mapId: 'salzkueste', rules: 'campaign', difficulty: 'normal', spend: true, grow: true };
  const withEtch = playBot(ACID_S, opts);
  assert.equal(withEtch.phase, 'won');
  assert.equal(withEtch.lives, (await import('../src/sim/difficulty.js')).level('normal').lives);
  assert.ok(withEtch.stats.etch.foes >= 50, `etched ${withEtch.stats.etch.foes}`);
  assert.ok(withEtch.stats.etch.kills >= withEtch.stats.etch.foes * 0.9, `kills ${withEtch.stats.etch.kills}`);
  // 09.12. (late waves): crossbows alone that keep building survive the late beetles with ≥ 10 ♥ less (or lose).
  const bows = playBot(BOWS_S, opts);
  assert.ok(bows.phase === 'lost' || bows.lives <= withEtch.lives - 10, `crossbows ${bows.phase} ${bows.lives} ♥`);
  assert.equal(playBot(PASSIVE_S, { mapId: 'salzkueste', rules: 'campaign', difficulty: 'easy' }).phase, 'lost');
});

test('QA 06.12.: armoured enemies lie above the runners, the etched ring above all enemies', async () => {
  const { readFileSync } = await import('node:fs');
  const src = readFileSync(new URL('../src/enemypass.js', import.meta.url), 'utf8'); // Code-Atlas Scheibe 30
  const body = src.slice(src.indexOf('function drawEnemies('), src.indexOf('function drawEnemyPass('));
  const plain = body.indexOf('drawEnemyPass(state, T, time, false)');
  const armoured = body.indexOf('drawEnemyPass(state, T, time, true)');
  const ring = body.indexOf('drawEtched(');
  assert.ok(plain > 0 && armoured > plain && ring > armoured);
});

test('QA 06.12.: the stats count etched armour, the extra damage of other towers and the falls', async (t) => {
  const { summarize } = await import('../src/sim/stats.js');
  // Armour accounting alone: „Säure zersetzt“ off for this test (its own count: acid-vuln.test.js).
  CONFIG.maps.hafenfestung.acidVuln = false;
  t.after(() => { CONFIG.maps.hafenfestung.acidVuln = true; });
  const s = createState(1, 'hafenfestung', 'normal', 'campaign');
  spawnEnemy(s, 'beetle', 1, 3);
  spawnEnemy(s, 'runner', 1, 3);
  const [beetle, runner] = s.enemies;
  beetle.corrosion = etched;
  runner.corrosion = etched;
  const bow = { id: 99, type: 'crossbow', x: 0, y: 0, w: 1, h: 1, ups: [0, 0] };
  const sprayer = { id: 98, type: 'acidSprayer', x: 0, y: 0, w: 1, h: 1, ups: [0, 0] };
  const bolt = CONFIG.buildings.crossbow.tower.damage;
  damageEnemy(s, beetle, bolt, bow);
  damageEnemy(s, runner, bolt, bow); // a runner has no armour: nothing to open
  assert.equal(s.stats.etch.foes, 1);
  assert.ok(Math.abs(s.stats.etch.dmg - CONFIG.combat.etchArmor) < 0.5, `extra ${s.stats.etch.dmg}`);
  const before = s.stats.etch.dmg;
  damageEnemy(s, beetle, bolt, sprayer); // the sprayer's own hits do not count
  assert.equal(s.stats.etch.dmg, before);
  damageEnemy(s, beetle, beetle.hp + 99, bow);
  assert.equal(s.stats.etch.kills, 1);
  const m = summarize(s);
  assert.deepEqual([m.etch.foes, m.etch.kills, m.etch.armor], [1, 1, CONFIG.combat.etchArmor]);
  assert.equal(summarize(createState(1, 'hafenfestung', 'normal', 'campaign')).etch, null, 'no line without an etched enemy');
});

test('Paket B 08.12. („Turm nicht stark für Aufwand“): acid eats armour on Hafenfestung too, the chain is saltworks + acid works', async () => {
  const { ACID_H } = await import('./bots-hafen.js');
  const { chainPlan } = await import('../src/sim/chainplan.js');
  const opts = { mapId: 'hafenfestung', rules: 'campaign', difficulty: 'normal', spend: true };
  // Since 13.12. („Säure zersetzt“ on both acid maps) the acid opens enemies twice: armour and +acidVuln damage.
  // Without both the same acid line loses more lives; with both it wins.
  const armor = CONFIG.combat.etchArmor;
  CONFIG.combat.etchArmor = 0;
  CONFIG.maps.hafenfestung.acidVuln = false;
  let without;
  try { without = playBot(ACID_H, opts); } finally { CONFIG.combat.etchArmor = armor; CONFIG.maps.hafenfestung.acidVuln = true; }
  const withEtch = playBot(ACID_H, opts);
  assert.equal(withEtch.phase, 'won');
  assert.ok(without.phase === 'lost' || withEtch.lives >= without.lives + 2, `with ${withEtch.lives} ♥, without ${without.phase} ${without.lives} ♥`);
  // the plan of one tap: no coal any more
  for (const mapId of ['salzkueste', 'hafenfestung']) {
    const s = createState(1, mapId, 'normal', 'campaign');
    s.tech.chainE = true;
    for (const c of CONFIG.maps[mapId].campaign.learn ?? []) s.learned[c.id] = true;
    const kinds = new Set(chainPlan(s, 'acidSprayer').steps.map((x) => x.type));
    assert.ok(kinds.has('saline') && kinds.has('acidworks') && !kinds.has('colliery'), `${mapId}: ${[...kinds]}`);
  }
});

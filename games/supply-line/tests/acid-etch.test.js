// „Säure frisst Panzer“ (SL-Lead 06.12., Säule 3 „Türme mit Charakter“; Salzküste first, every acid map since 08.12.):
// an etched enemy loses CONFIG.combat.etchArmor armour against every hit – the acid sprayer opens beetles for the
// crossbows behind it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { spawnEnemy, damageEnemy } from '../src/sim/combat.js';
import { etchPierce } from '../src/sim/corrosion.js';
import { playBot, LAB_K, PASSIVE } from './helpers.js';
import { CHAPTER_2_EN } from '../src/maps-chapter2.js';
import { ACID_S } from './bots-salz.js';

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
  assert.equal(crossbowHit('salzkueste', etched), bolt - armor + CONFIG.combat.etchArmor, 'etched: armour minus etchArmor');
  assert.equal(crossbowHit('salzkueste', { ...etched, remaining: 0 }), bolt - armor, 'worn off: armour is back');
  assert.equal(crossbowHit('hafenfestung', etched), bolt - armor + CONFIG.combat.etchArmor, 'Hafenfestung too (08.12.)');
  assert.equal(etchPierce({ corrosion: etched }), CONFIG.combat.etchArmor);
  assert.equal(etchPierce({ corrosion: null }), 0);
});

test('the Salzküste learn card names the armour the acid eats (DE and EN)', () => {
  const n = String(CONFIG.combat.etchArmor);
  const de = CONFIG.maps.salzkueste.campaign.learn[0];
  assert.match(de.tip, new RegExp(`${n} Panzerung`));
  assert.match(CHAPTER_2_EN.salzkueste.campaign.learn[0].tip, new RegExp(`${n} less armour`));
});

test('Salzküste rewards the acid sprayer in front of crossbows: +3 ♥ with the probe, at least as good as crossbows alone', async () => {
  const plan = ACID_S;
  const opts = { mapId: 'salzkueste', rules: 'campaign', difficulty: 'normal', spend: true };
  const armor = CONFIG.combat.etchArmor;
  CONFIG.combat.etchArmor = 0;
  let without;
  try { without = playBot(plan, opts); } finally { CONFIG.combat.etchArmor = armor; }
  const withEtch = playBot(plan, opts);
  assert.equal(withEtch.phase, 'won');
  // QA-Spaß 07.12. (chain B comes along): with the etching the bot keeps every life – the gap can no longer reach 3 ♥
  // at that cap, so: +3 ♥, or all lives and still +2 ♥.
  const all = withEtch.lives >= (await import('../src/sim/difficulty.js')).level('normal').lives;
  assert.ok(withEtch.lives >= without.lives + (all ? 2 : 3), `with ${withEtch.lives} ♥, without ${without.lives} ♥`);
  // v0.237 (24 waves): crossbows alone no longer hold the late waves – the second chain does at least as well.
  const main = playBot(LAB_K, opts);
  assert.ok(main.phase === 'lost' || withEtch.lives >= main.lives, `acid ${withEtch.lives} ♥, crossbows only ${main.phase} ${main.lives} ♥`);
  assert.equal(playBot(PASSIVE, { mapId: 'salzkueste', rules: 'campaign', difficulty: 'easy' }).phase, 'lost');
});

test('QA 06.12.: armoured enemies lie above the runners, the etched ring above all enemies', async () => {
  const { readFileSync } = await import('node:fs');
  const src = readFileSync(new URL('../src/render.js', import.meta.url), 'utf8');
  const body = src.slice(src.indexOf('function drawEnemies('), src.indexOf('function drawEnemyPass('));
  const plain = body.indexOf('drawEnemyPass(state, T, time, false)');
  const armoured = body.indexOf('drawEnemyPass(state, T, time, true)');
  const ring = body.indexOf('drawEtched(');
  assert.ok(plain > 0 && armoured > plain && ring > armoured);
});

test('QA 06.12.: the stats count etched armour, the extra damage of other towers and the falls', async () => {
  const { summarize } = await import('../src/sim/stats.js');
  const s = createState(1, 'salzkueste', 'normal', 'campaign');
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
  const armor = CONFIG.combat.etchArmor;
  CONFIG.combat.etchArmor = 0;
  let without;
  try { without = playBot(ACID_H, opts); } finally { CONFIG.combat.etchArmor = armor; }
  const withEtch = playBot(ACID_H, opts);
  assert.equal(withEtch.phase, 'won');
  assert.ok(withEtch.lives >= without.lives + 2, `with ${withEtch.lives} ♥, without ${without.lives} ♥`);
  // the plan of one tap: no coal any more
  for (const mapId of ['salzkueste', 'hafenfestung']) {
    const s = createState(1, mapId, 'normal', 'campaign');
    s.tech.chainE = true;
    for (const c of CONFIG.maps[mapId].campaign.learn ?? []) s.learned[c.id] = true;
    const kinds = new Set(chainPlan(s, 'acidSprayer').steps.map((x) => x.type));
    assert.ok(kinds.has('saline') && kinds.has('acidworks') && !kinds.has('colliery'), `${mapId}: ${[...kinds]}`);
  }
});

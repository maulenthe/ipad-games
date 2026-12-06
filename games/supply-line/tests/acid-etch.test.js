// Probe „Säure frisst Panzer“ (SL-Lead 06.12., Säule 3 „Türme mit Charakter“, map flag `acidEtch` on Salzküste):
// an etched enemy loses CONFIG.combat.etchArmor armour against every hit – the acid sprayer opens beetles for the
// crossbows behind it. Without the flag (Hafenfestung) acid keeps its old role.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { spawnEnemy, damageEnemy } from '../src/sim/combat.js';
import { etchPierce } from '../src/sim/corrosion.js';
import { playBot, LAB_K, PASSIVE } from './helpers.js';
import { CHAPTER_2_EN } from '../src/maps-chapter2.js';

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

test('an etched beetle loses armour on Salzküste only', () => {
  const bolt = CONFIG.buildings.crossbow.tower.damage;
  const armor = CONFIG.enemies.beetle.armor;
  assert.equal(crossbowHit('salzkueste', null), bolt - armor, 'unetched: full armour');
  assert.equal(crossbowHit('salzkueste', etched), bolt - armor + CONFIG.combat.etchArmor, 'etched: armour minus etchArmor');
  assert.equal(crossbowHit('salzkueste', { ...etched, remaining: 0 }), bolt - armor, 'worn off: armour is back');
  assert.equal(crossbowHit('hafenfestung', etched), bolt - armor, 'no probe on Hafenfestung');
  const s = createState(1, 'salzkueste', 'normal', 'campaign');
  assert.equal(etchPierce(s, { corrosion: etched }), CONFIG.combat.etchArmor);
  assert.equal(etchPierce(s, { corrosion: null }), 0);
});

test('the Salzküste learn card names the armour the acid eats (DE and EN)', () => {
  const n = String(CONFIG.combat.etchArmor);
  const de = CONFIG.maps.salzkueste.campaign.learn[0];
  assert.match(de.tip, new RegExp(`${n} Panzerung`));
  assert.match(CHAPTER_2_EN.salzkueste.campaign.learn[0].tip, new RegExp(`${n} less armour`));
});

test('Salzküste rewards the acid sprayer in front of crossbows: +3 ♥ with the probe, main bot still wins', () => {
  const base = LAB_K.filter((order) => order[0] !== 'research');
  const acid = [['research', 'chainB'], ['research', 'chainE'], ['research', 'ammoEff'], ['research', 'doubleShift'],
    ['depot', 11, 10], ['depot', 14, 10], ['depot', 17, 10], ['depot', 19, 10], ['depot', 22, 10],
    ['saline', 24, 8], ['colliery', 17, 7], ['acidworks', 23, 11], ['acidSprayer', 22, 11], ['acidSprayer', 9, 6]];
  const plan = [...base.slice(0, 24), ...acid, ...base.slice(24)];
  const opts = { mapId: 'salzkueste', rules: 'campaign', difficulty: 'normal', spend: true };
  const map = CONFIG.maps.salzkueste;
  map.acidEtch = false;
  let without;
  try { without = playBot(plan, opts); } finally { map.acidEtch = true; }
  const withEtch = playBot(plan, opts);
  assert.equal(withEtch.phase, 'won');
  assert.ok(withEtch.lives >= without.lives + 3, `with ${withEtch.lives} ♥, without ${without.lives} ♥`);
  const main = playBot(LAB_K, opts);
  assert.equal(main.phase, 'won', 'main bot (no acid) still wins');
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

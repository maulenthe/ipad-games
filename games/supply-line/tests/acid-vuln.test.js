// Probe „Säure zersetzt“ (SL-Lead 12.12., Kurs 3 „Säure lohnender“; Mauritz 07.12. zu Kette E: „Turm nicht stark für
// Aufwand“): on Salzküste an etched enemy takes CONFIG.combat.acidVuln more damage from every hit, armoured or not.
// Spaß-Tor „bleibt“ (CEO 13.12.): rolled out to the other acid map, Hafenfestung.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { spawnEnemy, damageEnemy } from '../src/sim/combat.js';
import { etchMul } from '../src/sim/corrosion.js';
import { summarize } from '../src/sim/stats.js';
import { CHAPTER_2_EN } from '../src/maps-chapter2.js';
import { CHAPTER_2B_EN } from '../src/maps-chapter2b.js';
import { playBot } from './helpers.js';
import { ACID_S } from './bots-salz.js';

const etched = { remaining: 2, damagePerSecond: 6, elapsed: 0 };
const hit = (mapId, corrosion) => {
  const s = createState(1, mapId, 'normal', 'campaign');
  spawnEnemy(s, 'runner', 1, 3);
  const e = s.enemies[0];
  e.corrosion = corrosion;
  const hp = e.hp;
  damageEnemy(s, e, 4);
  return { s, dmg: hp - e.hp };
};

test('acid maps: an etched runner (no armour) takes +acidVuln damage; elsewhere and when worn off it does not', () => {
  const v = 1 + CONFIG.combat.acidVuln;
  const acidMaps = Object.keys(CONFIG.maps).filter((id) => CONFIG.maps[id].acidVuln);
  assert.deepEqual(acidMaps.sort(), [...CONFIG.buildings.acidSprayer.maps].sort(), 'on every map with chain E');
  assert.equal(hit('salzkueste', null).dmg, 4);
  assert.ok(Math.abs(hit('salzkueste', etched).dmg - 4 * v) < 1e-9);
  assert.equal(hit('salzkueste', { ...etched, remaining: 0 }).dmg, 4);
  assert.ok(Math.abs(hit('hafenfestung', etched).dmg - 4 * v) < 1e-9);
  assert.equal(hit('kohlental', etched).dmg, 4);
  const { s } = hit('salzkueste', etched);
  assert.equal(etchMul(s, { corrosion: null }), 1);
  assert.equal(s.stats.etch.foes, 1, 'every etched enemy counts for the end screen, armoured or not');
  assert.equal(summarize(s).etch.vuln, Math.round(CONFIG.combat.acidVuln * 100));
});

test('the acid learn cards name the vulnerability (DE and EN)', () => {
  const p = String(Math.round(CONFIG.combat.acidVuln * 100));
  assert.match(CONFIG.maps.salzkueste.campaign.learn[0].tip, new RegExp(`${p} % mehr Schaden`));
  assert.match(CHAPTER_2_EN.salzkueste.campaign.learn[0].tip, new RegExp(`${p} % more damage`));
  const i = CONFIG.maps.hafenfestung.campaign.learn.findIndex((c) => c.id === 'acid');
  assert.match(CONFIG.maps.hafenfestung.campaign.learn[i].tip, new RegExp(`${p} % mehr Schaden`));
  assert.match(CHAPTER_2B_EN.hafenfestung.campaign.learn[i].tip, new RegExp(`${p} % more damage`));
});

// Measurement 12.12. (tests/acid-vuln-try.mjs, lateHp 0.8): the acid bot that keeps building keeps every life; the same
// bot without the vulnerability loses in the late waves. The acid is worth its chain now.
test('Salzküste: with „Säure zersetzt“ the acid line holds the late waves, without it the same line falls', () => {
  const play = () => playBot(ACID_S, { mapId: 'salzkueste', rules: 'campaign', spend: true, grow: true });
  const on = play();
  assert.equal(on.phase, 'won');
  assert.ok(on.lives >= 15, `${on.lives} lives`);
  CONFIG.maps.salzkueste.acidVuln = false;
  try {
    const off = play();
    assert.equal(off.phase, 'lost', `without the vulnerability: ${off.phase} ${off.lives} ♥`);
  } finally { CONFIG.maps.salzkueste.acidVuln = true; }
});

// QA SOFORT 12.12.: the rule stands where the player decides (research card of chain E, build hint, panel head, map).
test('„Säure zersetzt“ is visible where the player decides', async () => {
  const { acidVulnNote } = await import('../src/infomodel.js');
  const { TOWER_HEAD_LINES } = await import('../src/ui.js');
  const p = Math.round(CONFIG.combat.acidVuln * 100);
  assert.match(acidVulnNote('salzkueste'), new RegExp(`\\+${p} % Schaden von allen Türmen`));
  assert.match(acidVulnNote('hafenfestung'), new RegExp(`\\+${p} % Schaden von allen Türmen`));
  assert.equal(acidVulnNote('kohlental'), '', 'only on acid maps');
  assert.ok(TOWER_HEAD_LINES.has('Zersetzt'), 'the line with „bisher +N“ stays above „Details“');
  assert.ok(CONFIG.anim.fx.status.etch.vuln.sign > 0, 'the first etched enemy carries the sign on the map');
});

// Spielgefühl 2026-12-01 (own play test, Kohlental Welle 8): a new enemy is marked „neu“ in the preview, and its tip
// names a counter this map offers. Before, the Panzerkäfer asked for Dampfmörser on a map without mortars.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { newEnemyTypes, waveCount } from '../src/sim/waves.js';
import { towerAccess } from '../src/sim/tech.js';
import { newEnemyText, tipCandidates, enemyLine, enemyTraits } from '../src/hints.js';

const TOWERS = Object.keys(CONFIG.buildings).filter((k) => CONFIG.buildings[k].category === 'tuerme');
const names = (t) => [CONFIG.buildings[t].name, CONFIG.buildings[t].short, t === 'mortar' ? 'Mörser' : null].filter((n) => n && n.length > 3);

test('new enemy types: Kohlental meets the Panzerkäfer in wave 8 and nothing new in wave 9', () => {
  const s = createState(1, 'kohlental', 'normal', 'campaign');
  assert.deepEqual(newEnemyTypes(1, s), ['runner']);
  assert.deepEqual(newEnemyTypes(8, s), ['beetle']);
  assert.deepEqual(newEnemyTypes(9, s), []);
});

test('new enemy tip names only towers the map offers, on every campaign map', () => {
  for (const mapId of CONFIG.campaign.order) {
    const s = createState(1, mapId, 'normal', 'campaign');
    for (let w = 2; w <= waveCount(s); w++) {
      for (const type of newEnemyTypes(w, s)) {
        const text = newEnemyText(s, type, w);
        assert.ok(text.startsWith(`Neu in Welle ${w}: ${CONFIG.enemies[type].name}.`), text);
        for (const t of TOWERS) {
          if (names(t).some((n) => text.includes(n))) assert.notEqual(towerAccess(s, t), 'none', `${mapId} W${w}: "${text}" names ${t}`);
        }
      }
    }
  }
});

test('Clean-Pass: the Panzerkäfer is no tip card on Kohlental W8; its preview line has the crossbow counter', () => {
  const s = createState(1, 'kohlental', 'normal', 'campaign');
  s.wave = 7;
  s.phase = 'build';
  assert.ok(!tipCandidates(s).some((t) => t.id.startsWith('enemy:')), 'no enemy tip');
  const line = enemyLine(s, 'beetle');
  assert.equal(line, 'Panzerung 4 · kostet 2 ♥ · baue Armbrüste mit „Durchschlag“');
  assert.doesNotMatch(line, /Mörser/);
});

test('Clean-Pass: the preview line of every new type is short and names only towers of the map', () => {
  for (const mapId of CONFIG.campaign.order) {
    const s = createState(1, mapId, 'normal', 'campaign');
    for (let w = 2; w <= waveCount(s); w++) {
      for (const type of newEnemyTypes(w, s)) {
        const line = enemyLine(s, type);
        assert.ok(line.length <= 70, `${mapId} W${w}: ${line}`);
        assert.doesNotMatch(line, /undefined/);
        for (const t of TOWERS) {
          if (names(t).some((n) => line.includes(n))) assert.notEqual(towerAccess(s, t), 'none', `${mapId} W${w}: "${line}" names ${t}`);
        }
      }
    }
  }
  assert.deepEqual(enemyTraits('colossus'), ['Panzerung 4', 'kostet 5 ♥']);
  assert.deepEqual(enemyTraits('flyer'), ['fliegt']);
  assert.deepEqual(enemyTraits('swarm'), ['schnell']);
});

// Spielgefühl 2026-12-01 (own play test, Kohlental Welle 8): a new enemy is marked „neu“ in the preview, and its tip
// names a counter this map offers. Before, the Panzerkäfer asked for Dampfmörser on a map without mortars.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { newEnemyTypes, waveCount } from '../src/sim/waves.js';
import { towerAccess } from '../src/sim/tech.js';
import { newEnemyText, tipCandidates } from '../src/hints.js';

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

test('Kohlental wave 8 tip: Panzerkäfer with the crossbow counter', () => {
  const s = createState(1, 'kohlental', 'normal', 'campaign');
  s.wave = 7;
  s.phase = 'build';
  const tip = tipCandidates(s).find((t) => t.id === 'enemy:beetle');
  assert.ok(tip, 'tip for the Panzerkäfer');
  assert.match(tip.text, /Durchschlag/);
  assert.doesNotMatch(tip.text, /Mörser/);
});

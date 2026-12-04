import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { getMap, TERRAIN, supplyClear } from '../src/sim/map.js';
import { isMapUnlocked } from '../src/campaign.js';
import { playBot, PASSIVE, LAB_K } from './helpers.js';

test('Salt Coast follows Mountain Pass and has a blocking lagoon', () => {
  assert.equal(CONFIG.campaign.order[6], 'salzkueste');
  assert.equal(isMapUnlocked({}, {}, 'salzkueste'), false);
  assert.equal(isMapUnlocked({ bergpass: { normal: { win: true } } }, {}, 'salzkueste'), true);
  const map = getMap('salzkueste');
  assert.equal(map.biome, 'coast');
  assert.equal(map.terrainAt(26, 8), TERRAIN.water);
  assert.equal(map.terrainAt(31, 9), TERRAIN.coal);
  assert.equal(supplyClear(map, 24.5, 8.5, 31.5, 8.5), false);
  assert.equal(supplyClear(map, 24.5, 10.5, 31.5, 10.5), true);
  assert.ok(CONFIG.maps.salzkueste.campaign.tech.includes('chainB'));
  assert.notDeepEqual(CONFIG.maps.salzkueste.path, CONFIG.maps.bergpass.path);
});
test('Salt Coast: passive loses; active wins on easy and normal in 20–30 minutes with three stars', (t) => {
  const passive = playBot(PASSIVE, { mapId: 'salzkueste', rules: 'campaign' });
  assert.equal(passive.phase, 'lost');
  for (const difficulty of ['easy', 'normal']) {
    const s = playBot(LAB_K, { mapId: 'salzkueste', rules: 'campaign', difficulty, spend: true });
    assert.equal(s.phase, 'won');
    assert.ok(s.time >= 1200 && s.time <= 1800, `${difficulty}: ${s.time} s`);
    assert.ok(s.lives >= (difficulty === 'easy' ? 23 : 15), `${difficulty}: ${s.lives} lives`);
    assert.equal(s.challenge.broken, false);
    t.diagnostic(`${difficulty}: ${Math.round(s.time)} s, ${s.lives} lives`);
  }
});

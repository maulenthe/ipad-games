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
  assert.ok(CONFIG.maps.salzkueste.campaign.startTech.includes('chainB')); // QA-Spaß 07.12.: brought along
  assert.notDeepEqual(CONFIG.maps.salzkueste.path, CONFIG.maps.bergpass.path);
});
test('Salt Coast: passive loses; active wins on easy and normal in 30–46 minutes with three stars', (t) => {
  const passive = playBot(PASSIVE, { mapId: 'salzkueste', rules: 'campaign' });
  assert.equal(passive.phase, 'lost');
  const base = LAB_K.filter((order) => order[0] !== 'research');
  const acid = [['research','chainE'], ['research','ammoEff'], ['research','doubleShift'],
    ['depot',11,10], ['depot',14,10], ['depot',17,10], ['depot',19,10], ['depot',22,10],
    ['saline',24,8], ['colliery',17,7], ['acidworks',23,11], ['acidSprayer',22,11], ['acidSprayer',9,6]];
  const plan = [...base.slice(0, 24), ...acid, ...base.slice(24)];
  for (const difficulty of ['easy', 'normal']) {
    const s = playBot(plan, { mapId: 'salzkueste', rules: 'campaign', difficulty, spend: true });
    assert.equal(s.phase, 'won');
    assert.ok(s.time >= 1800 && s.time <= 2760, `${difficulty}: ${s.time} s`);
    assert.ok(s.lives >= (difficulty === 'easy' ? 23 : 15), `${difficulty}: ${s.lives} lives`);
    assert.equal(s.challenge.broken, false);
    assert.ok(s.buildings.some((b) => b.type === 'acidSprayer' && b.shots > 0), 'acid sprayer must fire');
    t.diagnostic(`${difficulty}: ${Math.round(s.time)} s, ${s.lives} lives`);
  }
});

test('Salt Coast challenges the old Mountain Pass strategy more strongly', () => {
  const mountain = playBot(LAB_K, { mapId: 'bergpass', rules: 'campaign', spend: true });
  const coast = playBot(LAB_K, { mapId: 'salzkueste', rules: 'campaign', spend: true });
  assert.equal(mountain.phase, 'won');
  assert.ok(coast.phase === 'lost' || coast.lives < mountain.lives, `${coast.phase} ${coast.lives} vs ${mountain.lives}`);
});

// QA 07.12. („Die Lernkarte schickt in eine Sackgasse“: Saline needs chain B + E, 140 FP, the card did not say so).
test('Salt Coast: chain B comes along, the card names chain E first and the research button glows', async () => {
  const { createState } = await import('../src/sim/state.js');
  const { readFileSync } = await import('node:fs');
  const s = createState(1, 'salzkueste', 'normal', 'campaign');
  assert.equal(s.tech.chainB, true, 'chain B brought along');
  assert.ok(!s.tech.chainE);
  const stage = CONFIG.maps.salzkueste.campaign.learn[0];
  assert.deepEqual(stage.needs, ['chainE']);
  assert.ok(CONFIG.tech.nodes.chainE.cost <= 40, 'chain E is in reach around wave 5');
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.match(main, /ui\.showUnlock\(stage, researchFirst\(stage\)\)/);
  assert.match(main, /ui\.setFp\(Math\.floor\(state\.fp\), anyResearchable\(\), researchUrged\(\)\)/);
  const css = readFileSync(new URL('../style.css', import.meta.url), 'utf8');
  assert.match(css, /\.tech-btn\.urge \{/);
});

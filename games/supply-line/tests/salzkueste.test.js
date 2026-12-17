import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { getMap, TERRAIN, supplyClear } from '../src/sim/map.js';
import { isMapUnlocked } from '../src/campaign.js';
import { playBot } from './helpers.js';
import { PASSIVE_S, BOWS_S, WEST_S, ACID_S } from './bots-salz.js';

test('Salt Coast follows Mountain Pass and has a blocking lagoon', () => {
  assert.equal(CONFIG.campaign.order[6], 'salzkueste');
  assert.equal(isMapUnlocked({}, {}, 'salzkueste'), false);
  assert.equal(isMapUnlocked({ bergpass: { normal: { win: true } } }, {}, 'salzkueste'), true);
  const map = getMap('salzkueste');
  assert.equal(map.biome, 'coast');
  assert.equal(map.terrainAt(26, 8), TERRAIN.water);
  assert.equal(map.terrainAt(33, 12), TERRAIN.coal);
  assert.equal(supplyClear(map, 12.5, 4.5, 12.5, 16.5), false, 'no way across the lagoon');
  assert.equal(supplyClear(map, 8.5, 4.5, 8.5, 16.5), true, 'the west strip is dry');
  assert.ok(CONFIG.maps.salzkueste.campaign.startTech.includes('chainB')); // QA-Spaß 07.12.: brought along
  assert.notDeepEqual(CONFIG.maps.salzkueste.path, CONFIG.maps.bergpass.path);
});
test('Salt Coast: passive loses; the acid bot wins on easy and normal in 30–46 minutes with three stars', (t) => {
  const passive = playBot(PASSIVE_S, { mapId: 'salzkueste', rules: 'campaign' });
  assert.equal(passive.phase, 'lost');
  for (const difficulty of ['easy', 'normal']) {
    const s = playBot(ACID_S, { mapId: 'salzkueste', rules: 'campaign', difficulty, spend: true, grow: true });
    assert.equal(s.phase, 'won');
    assert.ok(s.time >= 1800 && s.time <= 2760, `${difficulty}: ${s.time} s`);
    assert.ok(s.lives >= (difficulty === 'easy' ? 23 : 15), `${difficulty}: ${s.lives} lives`);
    assert.equal(s.challenge.broken, false);
    assert.ok(s.buildings.some((b) => b.type === 'acidSprayer' && b.shots > 0), 'acid sprayer must fire');
    t.diagnostic(`${difficulty}: ${Math.round(s.time)} s, ${s.lives} lives`);
  }
});

// Own shape 08.12. (SL 1.1 Punkt 7, tests/bots-salz.js): both lessons count – the same network with crossbows only
// loses, and the acid alone on the west shore loses too: the network has to go round the lagoon to the east shore.
test('Salt Coast: crossbows only lose; staying on the west shore loses', () => {
  for (const plan of [BOWS_S, WEST_S]) assert.equal(playBot(plan, { mapId: 'salzkueste', rules: 'campaign', spend: true }).phase, 'lost');
});

// Karten länger und tiefer (09.12., tests/late-c2.mjs): the late waves bring beetle columns and a flyer flock. Who stops
// building after the first plan loses with gold in the pocket; who keeps building with the acid keeps every life.
test('Salt Coast: the late waves ask for more towers – the acid bot without more towers loses late', () => {
  const late = CONFIG.maps.salzkueste.campaign.late;
  assert.ok(late.filter(Boolean).length >= 4, 'most late waves bring extra groups');
  assert.ok(late.flat().some((g) => g?.[0] === 'beetle') && late.flat().some((g) => g?.[0] === 'flyer'));
  const fixed = playBot(ACID_S, { mapId: 'salzkueste', rules: 'campaign', spend: true });
  assert.equal(fixed.phase, 'lost');
  assert.ok(fixed.wave > 16, `lost in the late waves, not before: W${fixed.wave}`);
});

test('Salt Coast has its own shape: a horseshoe round the lagoon, the HQ on the spit, no copy of another map', () => {
  const def = CONFIG.maps.salzkueste;
  const map = getMap('salzkueste');
  for (const other of ['kohlental', 'bergpass']) {
    assert.notDeepEqual(def.hq, CONFIG.maps[other].hq, other);
    assert.notDeepEqual(def.path, CONFIG.maps[other].path, other);
  }
  const [col, row, w, h] = def.resources.water[0]; // the lagoon
  assert.deepEqual(def.quays[0], [col, row, w, h]);
  assert.ok(def.hq.row + 2 <= row && def.hq.col + 2 > col, 'the HQ stands on the spit north of the lagoon');
  const lanes = def.path.slice(1, -1);
  assert.ok(lanes.some(([c]) => c >= col + w) && lanes.some(([c]) => c < col) && lanes.some(([, r]) => r >= row + h),
    'the path runs east, south and west of the lagoon');
  for (let r = row; r < row + h; r++) for (let c = col; c < col + w; c++) assert.equal(map.terrainAt(c, r), TERRAIN.water, `${c},${r}`);
});

test('loading a v39 Salzküste match starts it again on the new shape; other maps keep their match', async () => {
  const { createState } = await import('../src/sim/state.js');
  const { migrate } = await import('../src/sim/migrate.js');
  const { SAVE_VERSION } = await import('../src/sim/state.js');
  const old = createState(7, 'salzkueste', 'easy', 'campaign');
  old.buildings.push({ ...old.buildings[0], id: 99, type: 'crossbow', col: 20, row: 10 }); // stood where the lagoon is now
  old.wave = 9;
  old.saveVersion = 39;
  const s = migrate(JSON.parse(JSON.stringify(old)));
  assert.equal(s.saveVersion, SAVE_VERSION);
  assert.equal(s.wave, 0);
  assert.deepEqual([s.seed, s.difficulty, s.rules], [7, 'easy', 'campaign']);
  assert.equal(s.buildings.some((b) => b.id === 99), false);
  const other = createState(7, 'rostfluss', 'normal', 'campaign');
  other.wave = 9;
  other.saveVersion = 39;
  assert.equal(migrate(JSON.parse(JSON.stringify(other))).wave, 9);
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
  assert.match(main, /ui\.showUnlock\((stage|stageTip\(state, stage\)), researchFirst\(stage\)( \?\? stageReserve\(state, stage, recipeTime\))?\)/);
  assert.match(main, /ui\.setFp\(Math\.floor\(state\.fp\), anyResearchable\(state\), researchUrged\(\)\)/);
  const css = readFileSync(new URL('../style.css', import.meta.url), 'utf8');
  assert.match(css, /\.tech-btn\.urge \{/);
});

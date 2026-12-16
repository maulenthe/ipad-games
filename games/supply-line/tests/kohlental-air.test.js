// QA-Spaß 16.12. (erste Partie, 6/10): „Die Flieger in W11 sind keine Entscheidung. Sie fliegen in meine Armbrüste.“
// Kohlental gets the air route of the winter maps – only in the campaign, only after the card „Neu: Flieger“ (after
// wave 10). It comes down column 19, far from the HQ; the crossbows count as air cover (no flak on this map).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { getMap, airOf } from '../src/sim/map.js';
import { stepLearn } from '../src/sim/learn.js';
import { airTower, flakRings } from '../src/airview.js';
import { placementPreview, airSpot, airNear } from '../src/placement.js';
import { playBot, LAB_K, LAB_K_AIR, PASSIVE } from './helpers.js';

const K = 'kohlental';

test('Kohlental: the air route opens with its card after wave 10, only in the campaign', () => {
  assert.ok(getMap(K).air, 'the map has the route');
  assert.equal(airOf(createState(1, K, 'normal', 'classic')), null, 'classic keeps the flyers on the lane');
  const s = createState(1, K, 'normal', 'campaign');
  assert.equal(airOf(s), null, 'not before the card');
  s.wave = 10;
  s.phase = 'build';
  stepLearn(s);
  assert.ok(s.learned.airway, 'the card opens after wave 10');
  assert.equal(airOf(s), getMap(K).air);
  const card = CONFIG.maps[K].campaign.learn.find((st) => st.id === 'airway');
  assert.match(card.text, /Welle 11/);
  // the winter maps keep their route in every mode
  assert.ok(airOf(createState(1, 'frostsee', 'normal', 'classic')));
});

test('Kohlental: crossbows guard the air route (no flak here), on the winter maps only the flak counts', () => {
  const bow = CONFIG.buildings.crossbow;
  assert.equal(airTower({ mapId: K }, bow), true);
  assert.equal(airTower({ mapId: K }, CONFIG.buildings.mortar), false, 'the mortar hits only the ground');
  assert.equal(airTower({ mapId: 'frostsee' }, bow), false);
  assert.equal(airTower({ mapId: 'frostsee' }, CONFIG.buildings.flak), true);
});

test('Kohlental after the card: a crossbow at the line names the air route, the preview pins one there', () => {
  const s = playBot([...LAB_K.slice(0, 34), ['depot', 15, 13]], { mapId: K, rules: 'campaign', untilWave: 10 });
  stepLearn(s);
  assert.ok(airOf(s));
  const p = placementPreview(s, 'crossbow', 17, 13);
  assert.ok(p.air >= 4, `air route +${p.air}`);
  assert.match(p.label, /Luftweg \+\d+ Felder/);
  const spot = airSpot(s, 'crossbow');
  assert.ok(spot && Math.abs(spot.col + 0.5 - 19.5) <= CONFIG.buildings.crossbow.tower.range, `spot ${JSON.stringify(spot)}`);
  assert.equal(flakRings(s).length, s.buildings.filter((b) => b.type === 'crossbow').length, 'every crossbow is a ring');
});

test('Kohlental after the card, network far from the line: no crossbow spot, „Armbrust ›“ glides to the line for a depot', async () => {
  const s = playBot(LAB_K.slice(0, 34), { mapId: K, rules: 'campaign', untilWave: 10 });
  stepLearn(s);
  assert.equal(airSpot(s, 'crossbow'), null);
  const p = airNear(s);
  assert.ok(p && Math.abs(p.x - 19.5) < 0.01 && p.y > 10 && p.y < 16, `nearest point of the line ${JSON.stringify(p)}`);
  assert.equal(airNear(createState(1, K, 'normal', 'classic')), null);
  // the preview names the line, in both languages
  const { counterShort } = await import('../src/sim/stats.js');
  assert.equal(counterShort(s, 'flyer'), 'Armbrüste an die rote Linie');
  assert.equal(counterShort(createState(1, 'frostsee', 'normal', 'campaign'), 'flyer') === 'Armbrüste an die rote Linie', false);
});

test('Kohlental campaign: the line costs lives when ignored, 3 crossbows there pay off, passive loses', () => {
  // 3 flyers in the finale (was 6 on the lane): LAB_K 15 ♥, with the battery 18 ♥; without upgrades 2 ♥ against 16 ♥.
  for (const spend of [true, false]) {
    const blind = playBot(LAB_K, { mapId: K, rules: 'campaign', spend });
    const air = playBot(LAB_K_AIR, { mapId: K, rules: 'campaign', spend });
    assert.equal(air.phase, 'won', `spend ${spend}`);
    assert.ok(air.lives > blind.lives, `spend ${spend}: battery ${air.lives} ♥, blind ${blind.phase} ${blind.lives} ♥`);
    assert.ok(blind.stats.livesBy.flyer >= 2, `spend ${spend}: flyers cost the blind bot ${blind.stats.livesBy.flyer} ♥`);
  }
  const mixed = playBot(LAB_K_AIR, { mapId: K, rules: 'campaign', spend: 'mixed' });
  assert.ok(mixed.phase === 'won' && mixed.lives >= CONFIG.economy.startLives * CONFIG.campaign.stars.lives, `mixed ${mixed.lives} ♥ keeps the star`);
  assert.equal(playBot(PASSIVE, { mapId: K, rules: 'campaign', spend: true }).phase, 'lost');
});

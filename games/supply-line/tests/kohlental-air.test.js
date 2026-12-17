// QA-Spaß 16.12. (erste Partie, 6/10): „Die Flieger in W11 sind keine Entscheidung. Sie fliegen in meine Armbrüste.“
// Kohlental gets the air route of the winter maps – only in the campaign, only after the card „Neu: Flieger“ (after
// wave 9 since QA-Spaß 17.12.). It comes down column 19, far from the HQ; the crossbows count as air cover (no flak on this map).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { getMap, airOf } from '../src/sim/map.js';
import { stepLearn } from '../src/sim/learn.js';
import { airTower, flakRings } from '../src/airview.js';
import { placementPreview, airSpot, airNear } from '../src/placement.js';
import { playBot, LAB_K, LAB_K_AIR, AIR_K, PASSIVE } from './helpers.js';

const K = 'kohlental';

test('Kohlental: the air route opens with its card after wave 9, only in the campaign', () => {
  assert.ok(getMap(K).air, 'the map has the route');
  assert.equal(airOf(createState(1, K, 'normal', 'classic')), null, 'classic keeps the flyers on the lane');
  const s = createState(1, K, 'normal', 'campaign');
  assert.equal(airOf(s), null, 'not before the card');
  s.wave = 8;
  s.phase = 'build';
  stepLearn(s);
  assert.ok(!s.learned.airway, 'not after wave 8');
  s.wave = 9;
  stepLearn(s);
  assert.ok(s.learned.airway, 'the card opens after wave 9');
  assert.equal(airOf(s), getMap(K).air);
  const card = CONFIG.maps[K].campaign.learn.find((st) => st.id === 'airway');
  assert.match(card.text, /Welle 11/);
  // the winter maps keep their route in every mode
  assert.ok(airOf(createState(1, 'frostsee', 'normal', 'classic')));
});

test('Kohlental card „Neu: Flieger“ (QA-Spaß 17.12.): one build phase before the first flyers, with the price of the line', async () => {
  const { waveGroups } = await import('../src/sim/waves.js');
  const s = createState(1, K, 'normal', 'campaign');
  const air = (w) => waveGroups(w, s).some((g) => CONFIG.enemies[g.type].air);
  assert.ok(!air(10) && air(11), 'wave 10 has no flyers: only the warning moves, not the rule');
  const card = CONFIG.maps[K].campaign.learn.find((st) => st.id === 'airway');
  const price = CONFIG.buildings.depot.cost + 3 * CONFIG.buildings.crossbow.cost;
  assert.ok(card.tip.includes(`Depot + 3 Armbrüste an der Linie ≈ ${price} Gold`), card.tip);
  const { EN } = await import('../src/lang/en.js');
  const en = JSON.stringify(EN);
  assert.ok(en.includes(`depot + 3 crossbows at the line ≈ ${price} gold`) && en.includes('Comes after wave 9.'));
});

test('Kohlental (QA-Spaß 17.12.): the line in the W10 build phase costs nothing in W10 and saves lives in W11', () => {
  // AIR_K right after the depot at (13,14) – the bot builds it in the build phase of wave 10, before the sawmill there.
  const early = [...LAB_K.slice(0, 34), ...AIR_K, ...LAB_K.slice(34)];
  for (const difficulty of ['easy', 'normal']) {
    const at = (orders) => {
      const lives = {};
      const r = playBot(orders, { mapId: K, rules: 'campaign', difficulty, spend: true, onWave: (st) => { lives[st.wave] = st.lives; } });
      return { lives, end: r.lives, won: r.phase === 'won' };
    };
    const a = at(early);
    const b = at(LAB_K_AIR);
    assert.equal(a.lives[10], a.lives[9], `${difficulty}: no life lost in W10`);
    assert.ok(a.lives[10] - a.lives[11] < b.lives[10] - b.lives[11], `${difficulty}: W11 early −${a.lives[10] - a.lives[11]} ♥, late −${b.lives[10] - b.lives[11]} ♥`);
    assert.ok(a.won && a.end >= b.end, `${difficulty}: early ${a.end} ♥, late ${b.end} ♥`);
  }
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

test('Kohlental W11 (QA-Spaß 16.12.): every crossbow at the line moves a number – guards and arrival HP', async () => {
  const { forecastRun } = await import('../src/sim/forecast.js');
  const { applyAction } = await import('../src/sim/actions.js');
  const { airGuards } = await import('../src/airview.js');
  const { airGuardLine } = await import('../src/supplypreview.js');
  const lines = [];
  const hp = [];
  for (const spots of [[], [[17, 13]], [[17, 13], [17, 11]]]) {
    const s = playBot([...LAB_K.slice(0, 34), ['depot', 15, 13]], { mapId: K, rules: 'campaign', untilWave: 10 });
    stepLearn(s);
    s.gold += 1000;
    for (const [col, row] of spots) assert.ok(applyAction(s, { type: 'build', building: 'crossbow', col, row }).ok);
    assert.equal(airGuards(s), spots.length);
    const f = forecastRun(s);
    assert.ok(f.air?.arrive, `W11 with ${spots.length} crossbows: flyers break through`);
    hp.push(f.air.arrive.hp);
    lines.push(airGuardLine(s, f.air, 3));
  }
  assert.ok(hp[0] > hp[1] && hp[1] > hp[2], `arrival HP falls with each guard: ${hp}`);
  assert.match(lines[0], /^Luftschutz 0 von ≈3 · Flieger kommen mit \d+ von \d+ HP an$/);
  assert.match(lines[2], /^Luftschutz 2 von ≈3 · /, lines[2]);
  const s = playBot([...LAB_K.slice(0, 34), ['depot', 15, 13]], { mapId: K, rules: 'campaign', untilWave: 10 });
  assert.equal(airGuardLine(s, { type: 'flyer', arrive: { hp: 40, max: 68, took: 28 } }), 'Luftschutz 0 · Flieger kommen mit 40 von 68 HP an', 'need unknown: no estimate');
});

test('Kohlental W10 → W11 (QA-SOFORT 17.12.): the need shows at 0 guards and stays on the tiles „Armbrust ›“ picks', async () => {
  const { forecastRun } = await import('../src/sim/forecast.js');
  const { applyAction } = await import('../src/sim/actions.js');
  const { airNeedRun } = await import('../src/airneed.js');
  const s = playBot([...LAB_K.slice(0, 34), ['depot', 15, 13]], { mapId: K, rules: 'campaign', untilWave: 10 });
  stepLearn(s);
  s.gold += 1000;
  const needs = [];
  for (let k = 0; k < 3; k++) {
    assert.ok(forecastRun(s).air, `${k} guards: the flyers still break through`);
    needs.push(airNeedRun(s, 'crossbow'));
    const p = airSpot(s, 'crossbow');
    assert.ok(applyAction(s, { type: 'build', building: 'crossbow', col: p.col, row: p.row }).ok);
  }
  assert.deepEqual(needs, [3, 3, 3], 'the target does not run away');
  const f = forecastRun(s);
  assert.equal(f.air, null, 'the third guard holds, as the line said');
  assert.equal(f.lives, 0);
  // no tile in the network reaches the line: the copies put the depot first (QA-SOFORT 17.12., test below)
  const far = playBot(LAB_K.slice(0, 34), { mapId: K, rules: 'campaign', untilWave: 10 });
  stepLearn(far);
  assert.equal(airNeedRun(far, 'crossbow'), 3);
});

test('Kohlental W11 holds (QA-Spaß 17.12., Punkt 2): the air line stays as the reward – „✓ Luftschutz 3 · Flieger fallen vor dem Tor“', async () => {
  const { forecastRun } = await import('../src/sim/forecast.js');
  const { applyAction } = await import('../src/sim/actions.js');
  const { createSupplyPreview, airHeldLine } = await import('../src/supplypreview.js');
  const { tr } = await import('../src/i18n.js');
  const s = playBot([...LAB_K.slice(0, 34), ['depot', 15, 13]], { mapId: K, rules: 'campaign', untilWave: 10 });
  stepLearn(s);
  s.gold += 1000;
  for (let k = 0; k < 3; k++) {
    const p = airSpot(s, 'crossbow');
    assert.ok(applyAction(s, { type: 'build', building: 'crossbow', col: p.col, row: p.row }).ok);
  }
  const f = forecastRun(s);
  assert.equal(f.lives, 0, 'three guards hold W11');
  const sp = createSupplyPreview({ fc: { shown: f }, cover: { shown: null }, advise: () => false, crossbowFix: () => null,
    duelAdvice: () => null, slowStep: () => null, goldPreview: () => null, checkedNow: () => undefined })(s);
  assert.match(sp.text, /✓ hält|hält/, sp.text);
  assert.equal(sp.guard, '✓ Luftschutz 3 · Flieger fallen vor dem Tor');
  assert.equal(`✓ ${tr('en', 'Luftschutz {n}', { n: 3 })} · ${tr('en', '{enemies} fallen vor dem Tor', { enemies: 'Flyers' })}`, '✓ Air cover 3 · Flyers fall before the gate');
  // before the card (no air route) and on a flak map: no line
  const pre = playBot([...LAB_K.slice(0, 34), ['depot', 15, 13]], { mapId: K, rules: 'campaign', untilWave: 10 });
  assert.equal(airHeldLine(pre), null);
  assert.equal(airHeldLine({ ...s, mapId: 'frostsee' }), null);
});

test('air arrival: spawns count the full HP, the gate the HP left; a fallen flyer took all', async () => {
  const { recordAir } = await import('../src/sim/stats.js');
  const { airCause } = await import('../src/sim/breach.js');
  const s = createState(1, K, 'normal', 'campaign');
  const before = structuredClone(s);
  for (let i = 0; i < 2; i++) recordAir(s, { type: 'flyer', hp: 60, maxHp: 60 }, false);
  recordAir(s, { type: 'flyer', hp: 20, maxHp: 60 }, true);
  recordAir(s, { type: 'runner', hp: 20, maxHp: 60 }, true); // ground enemies do not count
  s.stats.livesBy = { flyer: 1 };
  const air = airCause(before, s, 1);
  assert.deepEqual(air.arrive, { hp: 20, max: 60, took: 50 });
});

test('Kohlental card „Neu: Flieger“ (QA-SOFORT 17.12.): with too little gold the card says the way in two steps', async () => {
  const { stageTip } = await import('../src/sim/learn.js');
  const card = CONFIG.maps[K].campaign.learn.find((st) => st.id === 'airway');
  const price = CONFIG.buildings.depot.cost + 3 * CONFIG.buildings.crossbow.cost;
  const s = playBot(LAB_K, { mapId: K, rules: 'campaign', untilWave: 9 });
  assert.ok(s.gold < price, `the bot has ${s.gold} gold after W9`);
  const poor = stageTip(s, card);
  assert.match(poor.tip, /^Dein Gold reicht noch nicht für die Linie\. Halte zuerst Welle 10 am Pfad\. Danach: /);
  assert.ok(poor.tip.includes(`Depot + 3 Armbrüste an der Linie ≈ ${price} Gold`), poor.tip);
  assert.equal(card.tip.startsWith('Jetzt'), true, 'the config card stays');
  s.gold = price;
  assert.equal(stageTip(s, card), card, 'the gold pays the line: „Jetzt …“');
  const { EN } = await import('../src/lang/en.js');
  assert.ok(JSON.stringify(EN).includes(`Hold wave 10 at the path first. Then: depot + 3 crossbows at the line ≈ ${price} gold.`));
});

test('Kohlental W11 without a depot at the line (QA-SOFORT 17.12.): the goal shows with the depot and its price', async () => {
  const { airNeedFull } = await import('../src/airneed.js');
  const { applyAction } = await import('../src/sim/actions.js');
  const { forecastRun } = await import('../src/sim/forecast.js');
  const { airGuardLine } = await import('../src/supplypreview.js');
  const { airDepotSpot } = await import('../src/placement.js');
  const s = playBot(LAB_K.slice(0, 34), { mapId: K, rules: 'campaign', untilWave: 10 });
  stepLearn(s);
  assert.equal(airSpot(s, 'crossbow'), null, 'no network tile reaches the line');
  const a = airNeedFull(s, 'crossbow');
  assert.deepEqual(a, { need: 3, depot: true });
  const f = forecastRun(s);
  const price = CONFIG.buildings.depot.cost + 3 * CONFIG.buildings.crossbow.cost;
  assert.equal(airGuardLine(s, f.air, a.need, a.depot), `Luftschutz 0 von ≈3 · Depot + 3 Armbrüste ≈ ${price} Gold`);
  // POLISH (QA 17.12.): the button names what it picks – „Depot ›“, not „Armbrust ›“; with the depot it is „Armbrust ›“
  const { createSupplyPreview } = await import('../src/supplypreview.js');
  const host = (an) => createSupplyPreview({ fc: { shown: f }, cover: { shown: null }, advise: () => false, crossbowFix: () => null,
    duelAdvice: () => null, slowStep: () => null, goldPreview: () => null, checkedNow: () => undefined, airNeed: () => an });
  assert.equal(host(a)(s).go, 'Depot ›');
  assert.equal(host({ need: 3, depot: false })(s).go, 'Armbrust ›');
  // „Armbrust ›“ pins the depot on the same tile: who builds it sees the same goal, now without the depot
  s.gold += 1000;
  const p = airDepotSpot(s);
  assert.ok(applyAction(s, { type: 'build', building: 'depot', col: p.col, row: p.row }).ok);
  assert.deepEqual(airNeedFull(s, 'crossbow'), { need: 3, depot: false });
  assert.match(airGuardLine(s, f.air, 3, false), /^Luftschutz 0 von ≈3 · Flieger kommen mit/);
});

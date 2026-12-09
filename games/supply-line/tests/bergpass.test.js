import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState, step } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { getMap } from '../src/sim/map.js';
import { isMapUnlocked } from '../src/campaign.js';
import { challengeOf } from '../src/sim/challenge.js';
import { playBot } from './helpers.js';
import { PASSIVE_P, FOOT_P, VALLEY_P, KEHREN_P } from './bots-berg.js';

const ID = 'bergpass';
const STAR = { depot: 4 }; // a player who keeps the third star builds no 5th depot (grow too)
test('Bergpass follows Eisenkessel and opens after a victory', () => {
  assert.equal(CONFIG.campaign.order[5], ID);
  assert.equal(isMapUnlocked({}, {}, ID), false);
  assert.equal(isMapUnlocked({ eisenkessel: { normal: { win: true } } }, {}, ID), true);
  assert.ok(getMap(ID).pathLen > 70);
  assert.equal(getMap(ID).biome, 'mountain');
  assert.ok(challengeOf(createState(1, ID, 'normal', 'campaign')));
  assert.ok(CONFIG.maps[ID].campaign.learn[0].title);
  const state = createState(1, ID, 'normal', 'campaign');
  assert.ok(applyAction(state, { type: 'build', building: 'crossbow', col: 15, row: 16 }).ok);
  step(state, 1 / CONFIG.sim.tickRate);
  assert.equal(state.learned.pass, true);
});
test('Bergpass: passive loses; the active bot wins on normal and easy in 30–46 minutes', (t) => {
  const passive = playBot(PASSIVE_P, { mapId: ID, rules: 'campaign' });
  assert.equal(passive.phase, 'lost');
  t.diagnostic(`Passiv: Welle ${passive.wave}, ${passive.lives} Leben`);
  for (const difficulty of ['normal', 'easy']) {
    const result = playBot(FOOT_P, { mapId: ID, rules: 'campaign', spend: true, difficulty, grow: true, cap: STAR });
    assert.equal(result.phase, 'won', `${difficulty}: wave ${result.wave}, lives ${result.lives}`);
    if (difficulty === 'normal') assert.ok(result.lives <= 18, `difficulty: ${result.lives} lives`);
    assert.ok(result.time / 60 >= 30 && result.time / 60 <= 46, `${difficulty}: ${result.time / 60} min`);
    t.diagnostic(`${difficulty}: ${Math.round(result.time)} s, ${result.lives} Leben`);
  }
});

// Own shape 08.12. (SL 1.1 Punkt 7, tests/bots-berg.js): the lesson is the way round the foot of the slope and up the
// flat plateau edge to the bends. Over the slope the links carry 40 % less; the foot alone leaves the bends empty.
test('Bergpass: four depots round the foot win the star; over the slope or only at the foot loses', () => {
  const result = playBot(FOOT_P, { mapId: ID, rules: 'campaign', spend: true, grow: true, cap: STAR });
  assert.equal(result.phase, 'won');
  assert.equal(result.challenge.broken, false);
  assert.ok(result.lives >= 15, `Sternziel: ${result.lives} Leben`);
  for (const plan of [KEHREN_P, VALLEY_P]) assert.equal(playBot(plan, { mapId: ID, rules: 'campaign', spend: true, grow: true, cap: STAR }).phase, 'lost');
});

// Karten länger und tiefer (09.12., tests/late-c2.mjs): the late waves repeat the questions of the map (swarm masses,
// beetle columns, a flyer flock). The same plan without more towers loses there with hundreds of gold left.
test('Bergpass: the late waves ask for more towers – the bot that stops building loses late with gold left', () => {
  const late = CONFIG.maps[ID].campaign.late;
  for (const type of ['swarm', 'beetle', 'flyer']) assert.ok(late.flat().some((g) => g?.[0] === type), type);
  const fixed = playBot(FOOT_P, { mapId: ID, rules: 'campaign', spend: true });
  assert.equal(fixed.phase, 'lost');
  assert.ok(fixed.wave > 14 && fixed.gold >= 300, `W${fixed.wave}, ${Math.round(fixed.gold)} gold`);
});

test('Bergpass has its own shape: five bends, the HQ behind the slope, no copy of Kohlental', () => {
  const map = getMap(ID);
  const lanes = CONFIG.maps[ID].path.filter(([c], i, p) => i > 0 && p[i - 1][1] === p[i][1] && Math.abs(p[i - 1][0] - c) >= 10);
  assert.ok(lanes.length >= 5, `${lanes.length} long lanes`);
  assert.notDeepEqual(CONFIG.maps[ID].hq, CONFIG.maps.kohlental.hq);
  assert.notDeepEqual(CONFIG.maps[ID].path, CONFIG.maps.kohlental.path);
  const [[col, row, w, h]] = map.slopes;
  const { col: hc, row: hr } = CONFIG.maps[ID].hq;
  assert.ok(hc + 2 <= col && hr < row + h, 'the HQ stands west of the slope');
  assert.ok(CONFIG.maps[ID].path.every(([c, r]) => c >= col + w || r > row + h), 'the path never crosses the slope');
});

test('loading a v38 Bergpass match starts it again on the new shape; other maps keep their match', async () => {
  const { migrate } = await import('../src/sim/migrate.js');
  const { SAVE_VERSION } = await import('../src/sim/state.js');
  const old = createState(7, ID, 'easy', 'campaign');
  old.buildings.push({ ...old.buildings[0], id: 99, type: 'crossbow', col: 9, row: 5 }); // stood on the old map
  old.wave = 9;
  old.saveVersion = 38;
  const s = migrate(JSON.parse(JSON.stringify(old)));
  assert.equal(s.saveVersion, SAVE_VERSION);
  assert.equal(s.wave, 0);
  assert.deepEqual([s.seed, s.difficulty, s.rules], [7, 'easy', 'campaign']);
  assert.equal(s.buildings.some((b) => b.id === 99), false);
  const other = createState(7, 'kohlental', 'normal', 'campaign');
  other.wave = 9;
  other.saveVersion = 38;
  assert.equal(migrate(JSON.parse(JSON.stringify(other))).wave, 9);
});

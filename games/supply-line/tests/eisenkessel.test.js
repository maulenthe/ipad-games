// SL-032 map 5 "Eisenkessel", the finale: two fronts with their own gates, one HQ in the middle.
// Own face (SL 1.1 Punkt 7, 08.12.): a pinwheel – the fronts come from the top and the bottom and turn round the HQ.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState, step, SAVE_VERSION } from '../src/sim/state.js';
import { migrate } from '../src/sim/migrate.js';
import { applyAction } from '../src/sim/actions.js';
import { getMap, gatesOf, exitRoute, routeLen, pointOnPath } from '../src/sim/map.js';
import { spawnEnemy } from '../src/sim/combat.js';
import { breachReport, pathCoverage } from '../src/sim/breach.js';
import { challengeOf, challengeText } from '../src/sim/challenge.js';
import { DT, playBot } from './helpers.js';
import { waveCount, wavePreview } from '../src/sim/waves.js';
import { PASSIVE_E, NORTH_E, BOTH_E, LEAN_E, LEAN_OUT_E } from './bots-eisen.js';

const K5 = 'eisenkessel';
const camp = () => createState(1, K5, 'normal', 'campaign');
const towersOf = (s) => s.buildings.filter((b) => CONFIG.buildings[b.type].tower).length;

test('Eisenkessel ends chapter I: two fronts and two gates', () => {
  assert.equal(CONFIG.campaign.order[4], K5);
  assert.equal(CONFIG.campaign.order[5], 'bergpass');
  assert.ok(CONFIG.campaign.order.length > 5, 'chapter II follows');
  const m = getMap(K5);
  assert.equal(m.routes.length, 2);
  assert.ok(m.routes[1].front && !m.routes[1].junction, 'route 1 is a front of its own');
  const gates = gatesOf(m);
  assert.deepEqual(gates.map((g) => g.route), [0, 1]);
  assert.ok(Math.abs(gates[0].y - gates[1].y) > 10, 'one gate north, one gate south');
  assert.equal(exitRoute(m, 1), 1);
  assert.equal(exitRoute(getMap('messingkueste'), 1), 0, 'a branch still uses the gate of route 0');
  assert.equal(gatesOf(getMap('messingkueste')).length, 1);
  // The HQ lies between the inner lanes of both fronts.
  const hqRow = m.hq.row + 1;
  assert.ok(m.routes[0].pts[0][1] < hqRow && m.routes[1].pts[0][1] > hqRow);
  assert.equal(challengeText(challengeOf(camp())), 'Höchstens 8 Türme');
});

test('Eisenkessel has its own face: a pinwheel round the HQ (SL 1.1 Punkt 7)', () => {
  const m = getMap(K5);
  const [north, south] = m.routes.map((r) => r.pts);
  // The north front comes from the top edge and leaves on the west edge; the south front the other way round.
  assert.ok(north[0][1] < 0 && north[north.length - 1][0] < 0, 'north: top → west');
  assert.ok(south[0][1] > m.rows && south[south.length - 1][0] > m.cols, 'south: bottom → east');
  // Point symmetric round the HQ: turned by 180°, the north front is the south front.
  const turn = ([x, y]) => [m.cols - x, m.rows - y];
  assert.deepEqual(north.map(turn), south);
  assert.deepEqual(turn([m.hq.col + 1, m.hq.row + 1]), [m.hq.col + 1, m.hq.row + 1]);
  // The cauldron: a tile beside the HQ reaches both fronts with a crossbow, a tile in a blade only one.
  const range = CONFIG.buildings.crossbow.tower.range;
  const reaches = (col, row, route) => {
    const p = { x: 0, y: 0 };
    for (let d = 0; d < routeLen(m, route); d += 0.25) {
      pointOnPath(m, d, p, route);
      if (Math.hypot(p.x - col - 0.5, p.y - row - 0.5) <= range) return true;
    }
    return false;
  };
  for (const [c, r] of [[17, 12], [18, 13], [21, 12], [22, 13]]) {
    assert.ok(reaches(c, r, 0) && reaches(c, r, 1), `cauldron (${c},${r})`);
  }
  assert.ok(reaches(18, 8, 0) && !reaches(18, 8, 1), 'north blade');
  assert.ok(!reaches(21, 17, 0) && reaches(21, 17, 1), 'south blade');
  // Ore in the north blade, coal in the south blade.
  const res = CONFIG.maps[K5].resources;
  assert.ok(res.ore[0][1] + res.ore[0][3] <= m.hq.row - 2 && res.coal[0][1] >= m.hq.row + 4);
});

test('Eisenkessel: every wave splits over both fronts; an enemy at the south gate costs lives', () => {
  const s = camp();
  applyAction(s, { type: 'startWave' });
  const routes = new Set(s.spawnQueue.map((q) => q.route));
  assert.deepEqual([...routes].sort(), [0, 1]);
  s.spawnQueue = [];
  spawnEnemy(s, 'runner', 1, routeLen(getMap(K5), 1) - 0.01, 1);
  const lives = s.lives;
  step(s, DT);
  assert.ok(s.lives < lives, 'the south gate counts');
});

test('Eisenkessel defeat: the report names the gate of the front that broke', () => {
  const s = camp();
  s.spawnQueue = [];
  const m = getMap(K5);
  spawnEnemy(s, 'runner', 1, 10, 0);
  spawnEnemy(s, 'runner', 1, routeLen(m, 1) - 3, 1);
  s.phase = 'lost';
  const r = breachReport(s);
  assert.equal(r.gate.route, 1);
  assert.ok(Math.abs(r.gate.y - gatesOf(m)[1].y) < 1e-9 && r.gate.dx !== undefined);
  const cov = pathCoverage(s);
  assert.ok(cov.gaps.some((g) => g.route === 1), 'the south front is checked to its own gate');
});

test('Eisenkessel: the two-fronts card opens with the first crossbow', () => {
  const s = camp();
  s.gold = 1e4;
  const st = CONFIG.maps[K5].campaign.learn[0];
  assert.ok(st.title && st.text && st.tip && CONFIG.buildings[st.icon]);
  applyAction(s, { type: 'build', building: 'crossbow', col: 18, row: 13 });
  step(s, DT);
  assert.ok(s.learned.fronts);
});

test('Eisenkessel balance: passive and crossbows only lose, the cauldron with chain B wins in 20–30 minutes', () => {
  const passive = playBot(PASSIVE_E, { mapId: K5, rules: 'campaign' });
  assert.equal(passive.phase, 'lost');
  assert.ok(passive.wave <= 4, `passive fell at wave ${passive.wave}`);
  const both = playBot(BOTH_E, { mapId: K5, rules: 'campaign', spend: true });
  assert.equal(both.phase, 'won');
  assert.ok(both.lives >= 13, `${both.lives} lives`);
  const min = both.time / 60;
  assert.ok(min >= 20 && min <= 30, `${min.toFixed(1)} min`);
  assert.ok(towersOf(both) > 8 && both.challenge.broken, 'the usual plan breaks the challenge (it binds)');
  // Crossbows in the cauldron and the north blade, no chain B: the boss wave breaks through (bots scatter ±3, so
  // „lost or far behind“).
  const north = playBot(NORTH_E, { mapId: K5, rules: 'campaign', spend: true });
  assert.ok(north.phase === 'lost' || north.lives <= both.lives - 4, `crossbows only: ${north.phase} ${north.lives} lives`);
  const easy = playBot(BOTH_E, { mapId: K5, rules: 'campaign', spend: true, difficulty: 'easy' });
  assert.equal(easy.phase, 'won', 'Leicht holds too');
});

test('Eisenkessel challenge "at most 8 towers": 8 towers in the cauldron win with the lives star, in the blades not', () => {
  const lean = playBot(LEAN_E, { mapId: K5, rules: 'campaign', spend: true });
  assert.equal(lean.phase, 'won');
  assert.ok(towersOf(lean) <= 8 && !lean.challenge.broken, 'the challenge holds');
  assert.ok(lean.lives >= 15, `${lean.lives} lives (lives star from 15)`);
  const min = lean.time / 60;
  assert.ok(min >= 20 && min <= 30, `${min.toFixed(1)} min`);
  // The limit is a decision: the same 8 towers in the blades reach one front each and hold much worse.
  const out = playBot(LEAN_OUT_E, { mapId: K5, rules: 'campaign', spend: true });
  assert.ok(towersOf(out) <= 8);
  assert.ok(out.phase !== 'won' || out.lives <= lean.lives - 8, `blades: ${out.phase} ${out.lives} lives`);
});

test('Eisenkessel tips: only the chain B tip (both directions)', async () => {
  const { tipCandidates } = await import('../src/hints.js');
  const ids = tipCandidates(camp()).map((t) => t.id).join();
  assert.match(ids, /chainB/);
  assert.doesNotMatch(ids, /chain[CD]/);
});

test('loading a v44 Eisenkessel match starts it again on the pinwheel; other maps keep their match', () => {
  const old = createState(7, K5, 'easy', 'campaign');
  old.buildings.push({ ...old.buildings[0], id: 99, type: 'crossbow', col: 20, row: 11 }); // stood where the north front is now
  old.wave = 9;
  old.saveVersion = 44;
  const s = migrate(JSON.parse(JSON.stringify(old)));
  assert.equal(s.saveVersion, SAVE_VERSION);
  assert.equal(s.wave, 0);
  assert.deepEqual([s.seed, s.difficulty, s.rules], [7, 'easy', 'campaign']);
  assert.equal(s.buildings.some((b) => b.id === 99), false);
  const other = createState(7, 'rostfluss', 'normal', 'campaign');
  other.wave = 9;
  other.saveVersion = 44;
  assert.equal(migrate(JSON.parse(JSON.stringify(other))).wave, 9);
});

test('Eisenkessel is longer (Kurs 2, 14.12.): 18 waves, W15 storms the south gate, W17 the north gate', () => {
  const ctx = { rules: 'campaign', mapId: K5 };
  assert.equal(waveCount(ctx), 18);
  const front = (num, type) => wavePreview(num, 2, ctx).find((e) => e.type === type).byRoute;
  const [n15, s15] = front(15, 'shield');
  assert.ok(s15 >= 24 && s15 > 4 * n15, `W15 shields north ${n15} | south ${s15}`);
  const [n17, s17] = front(17, 'beetle');
  assert.ok(n17 >= 14 && n17 > 4 * s17, `W17 beetles north ${n17} | south ${s17}`);
  // The storm card comes after wave 14, before the first storm.
  const card = CONFIG.maps[K5].campaign.learn.find((l) => l.id === 'storm');
  assert.deepEqual(card.when, { after: 14 });
  assert.ok(CONFIG.enemies[card.icon]);
});

test('Eisenkessel brings the Tross into chapter I (ENTSCHEIDUNGEN 07.12. „sichtbarer machen“): the wagon decides W10', () => {
  const ctx = { rules: 'campaign', mapId: K5 };
  const wagons = (num) => wavePreview(num, 2, ctx).find((e) => e.type === 'convoy')?.byRoute ?? [0, 0];
  assert.deepEqual(wagons(5), [0, 1], 'W5: one wagon on the south front');
  assert.deepEqual(wagons(9), [1, 0], 'W9: one wagon on the north front');
  assert.equal(wagons(12)[0] + wagons(12)[1], 2);
  assert.deepEqual(wagons(4), [0, 0]);
  // The card comes before the first wagon and is the first convoy card of the campaign (Hafenfestung is later).
  const card = CONFIG.maps[K5].campaign.learn.find((l) => l.id === 'convoy');
  assert.deepEqual(card.when, { after: 4 });
  assert.ok(card.title.startsWith('Neu:') && CONFIG.enemies[card.icon]);
  assert.ok(CONFIG.campaign.order.indexOf(K5) < CONFIG.campaign.order.indexOf('hafenfestung'));
  // The main bot catches most wagons and keeps (almost) all lives; with wagons nobody can stop it loses far more.
  const both = playBot(BOTH_E, { mapId: K5, rules: 'campaign', spend: true });
  assert.equal(both.phase, 'won');
  assert.ok(both.stats.convoyCaught >= 3, `${both.stats.convoyCaught} wagons caught`);
  const hp = CONFIG.enemies.convoy.hp;
  CONFIG.enemies.convoy.hp = 1e6;
  try {
    const through = playBot(BOTH_E, { mapId: K5, rules: 'campaign', spend: true });
    assert.equal(through.stats.convoyPassed, 4);
    assert.ok(through.phase === 'lost' || through.lives <= both.lives - 10, `all wagons through: ${through.phase} ${through.lives} ♥ (caught: ${both.lives} ♥)`);
  } finally {
    CONFIG.enemies.convoy.hp = hp;
  }
});

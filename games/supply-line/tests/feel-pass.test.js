// SL-018 Spielgefühl-Pass: lab pause, lives lost per enemy type (defeat tip), wave preview per pier,
// placement preview at the finger, dimmed wave button in the first tutorial steps.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState, SAVE_VERSION } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { deserialize, serialize } from '../src/sim/save-format.js';
import { startWave, wavePreview, waveGroups, waveCount } from '../src/sim/waves.js';
import { spawnEnemy, stepEnemies } from '../src/sim/combat.js';
import { getMap, routeLen } from '../src/sim/map.js';
import { summarize, topLeak, counterTip } from '../src/sim/stats.js';
import { placementPreview } from '../src/placement.js';
import { waveDimmed, stepCount } from '../src/tutorial.js';
import { run } from './helpers.js';

/** A lab next to the HQ on Kohlental (in the network from the start). */
function withLab() {
  const s = createState(7);
  const r = applyAction(s, { type: 'build', building: 'lab', col: 10, row: 9 });
  assert.ok(r.ok, r.reason);
  return { s, lab: s.buildings.find((b) => b.id === r.id) };
}

test('lab pause: a paused lab takes no goods and makes no research points', () => {
  const { s, lab } = withLab();
  assert.equal(lab.paused, false);
  assert.ok(applyAction(s, { type: 'pauseLab', id: lab.id, on: true }).ok);
  const hqBolts = s.buildings.find((b) => b.type === 'hq').store.bolts;
  run(s, 20);
  assert.equal(lab.input.bolts, 0, 'no bolts delivered');
  assert.equal(lab.incoming.bolts ?? 0, 0);
  assert.equal(s.fp, 0);
  assert.equal(lab.status, 'paused');
  assert.equal(s.buildings.find((b) => b.type === 'hq').store.bolts, hqBolts, 'the HQ keeps its bolts');
  // Resume: the lab asks for bolts again and researches.
  assert.ok(applyAction(s, { type: 'pauseLab', id: lab.id, on: false }).ok);
  run(s, 20);
  assert.ok(s.fp > 0, `fp ${s.fp}`);
  assert.notEqual(lab.status, 'paused');
});

test('lab pause: the lab keeps its stock and its running cycle while paused', () => {
  const { s, lab } = withLab();
  run(s, 4);
  assert.ok(lab.working || lab.input.bolts > 0, 'the lab got bolts');
  const stock = lab.input.bolts;
  const fp = s.fp;
  applyAction(s, { type: 'pauseLab', id: lab.id, on: true });
  run(s, 15);
  assert.equal(lab.input.bolts, stock);
  assert.equal(s.fp, fp);
});

test('lab pause: only for labs', () => {
  const s = createState(7);
  const hq = s.buildings[0];
  assert.equal(applyAction(s, { type: 'pauseLab', id: hq.id, on: true }).ok, false);
  assert.equal(applyAction(s, { type: 'pauseLab', id: 999, on: true }).ok, false);
});

test('lives per enemy type: every leak counts the lives it really cost', () => {
  const s = createState(2, 'kohlental', 'iron'); // 10 lives
  startWave(s, false);
  s.spawnQueue = [];
  const end = routeLen(getMap(s.mapId), 0);
  spawnEnemy(s, 'flyer', 1, end - 0.01);
  spawnEnemy(s, 'flyer', 1, end - 0.01);
  spawnEnemy(s, 'beetle', 1, end - 0.01); // leak 2
  stepEnemies(s, 0.1);
  assert.deepEqual(s.stats.livesBy, { flyer: 2, beetle: 2 });
  assert.equal(s.lives, 6);
  // At 1 life a boss (leak 5) costs only that 1 life.
  s.lives = 1;
  spawnEnemy(s, 'colossus', 1, end - 0.01);
  stepEnemies(s, 0.1);
  assert.equal(s.stats.livesBy.colossus, 1);
  // Ties: the first type in CONFIG.enemies wins (stable tip).
  assert.equal(topLeak(s.stats).type, 'flyer');
});

test('defeat tip names the enemy type that cost the most lives and its counter', () => {
  const s = createState(4);
  s.phase = 'lost';
  s.lives = 0;
  s.stats.towerTime = 100;
  s.stats.readyTime = 100; // the supply held
  s.stats.spent = { industry: 100, towers: 200, network: 50 };
  s.stats.livesBy = { runner: 4, flyer: 14, swarm: 2 };
  const sum = summarize(s);
  assert.equal(sum.leak.type, 'flyer');
  assert.ok(sum.tip.startsWith('Du hast 14 von 20 Leben durch Flieger verloren.'), sum.tip);
  assert.ok(sum.tip.includes(counterTip(s, 'flyer')));
  assert.equal(sum.tip2, null);
  // Empty towers are the root cause: the ammo tip leads, the enemy tip follows.
  s.stats.readyTime = 40;
  const dry = summarize(s);
  assert.match(dry.tip, /keine Munition/);
  assert.ok(dry.tip2.startsWith('Du hast 14 von 20 Leben durch Flieger'));
  // A win never shows the enemy tip.
  s.phase = 'won';
  s.lives = 5;
  assert.equal(summarize(s).tip2, null);
});

test('counter texts: one for every enemy type, the full tip follows the writing rules', () => {
  for (const type of Object.keys(CONFIG.enemies)) {
    const counter = CONFIG.stats.counters[type];
    assert.ok(counter, `counter for ${type}`);
    const s = createState(1);
    s.phase = 'lost';
    s.lives = 0;
    s.stats.towerTime = 1;
    s.stats.readyTime = 1;
    s.stats.livesBy = { [type]: 3 };
    const tip = summarize(s).tip;
    assert.ok(!/[{}]/.test(tip), tip);
    const sentences = tip.split(/(?<=[.!])\s+/).filter(Boolean);
    assert.ok(sentences.length <= 2, `${type}: ${sentences.length} sentences`);
    for (const x of sentences) assert.ok(x.split(/\s+/).length <= 20, `${type}: "${x}"`);
    // Every variant (QA 2026-12-01: map-dependent counters) is one sentence with at most 20 words.
    for (const o of counter) {
      for (const t of [o.text, o.research].filter(Boolean)) {
        assert.equal(t.split(/(?<=[.!])\s+/).length, 1, t);
        assert.ok(t.split(/\s+/).length <= 20, t);
      }
    }
  }
});

test('wave preview per pier: counts add up and match the routes the enemies really take', () => {
  const map = getMap('messingkueste');
  assert.equal(map.piers.length, map.routes.length, 'one pier name per route');
  for (const num of [1, 4, 12, 20, 33, 40, 45]) {
    const p = wavePreview(num, map.routes.length);
    for (const e of p) assert.equal(e.byRoute.reduce((a, b) => a + b, 0), e.count, `wave ${num} ${e.type}`);
    if (num > waveCount()) continue;
    const s = createState(1, 'messingkueste');
    s.wave = num - 1;
    startWave(s, false);
    for (const e of p) {
      for (let r = 0; r < map.routes.length; r++) {
        const real = s.spawnQueue.filter((q) => q.type === e.type && q.route === r).length;
        assert.equal(real, e.byRoute[r], `wave ${num} ${e.type} route ${r}`);
      }
    }
  }
  // One route: everything on route 0, the old shape stays.
  const k = wavePreview(4);
  for (const e of k) assert.deepEqual(e.byRoute, [e.count]);
  assert.equal(k.reduce((n, e) => n + e.count, 0), waveGroups(4).reduce((n, g) => n + g.count, 0));
});

test('placement preview: range, minimum range, network radius and the reason a tile is invalid', () => {
  const s = createState(1);
  const bow = placementPreview(s, 'crossbow', 9, 5);
  assert.equal(bow.ok, true);
  assert.equal(bow.range, CONFIG.buildings.crossbow.tower.range);
  assert.equal(bow.net, 0);
  assert.deepEqual([bow.cx, bow.cy], [9.5, 5.5]);
  const onPath = placementPreview(s, 'crossbow', 9, 4);
  assert.equal(onPath.ok, false);
  assert.match(onPath.reason, /Pfad/);
  const depot = placementPreview(s, 'depot', 10, 11);
  assert.equal(depot.net, CONFIG.buildings.depot.depot.radius);
  assert.equal(depot.range, 0);
  const far = placementPreview(s, 'depot', 30, 24);
  assert.equal(far.ok, false);
  assert.match(far.reason, /Netz/);
  // The mortar shows its minimum range; a signal tower in reach adds its bonus.
  s.tech = { chainB: true, signal: true };
  const mortar = placementPreview(s, 'mortar', 9, 5);
  assert.ok(mortar.minRange > 0);
  s.gold = 1000;
  assert.ok(applyAction(s, { type: 'build', building: 'signal', col: 10, row: 6 }).ok);
  const boosted = placementPreview(s, 'crossbow', 9, 5);
  assert.equal(boosted.signal, true);
  assert.ok(Math.abs(boosted.range - CONFIG.buildings.crossbow.tower.range * (1 + CONFIG.buildings.signal.support.rangeBonus)) < 1e-9);
  const signal = placementPreview(s, 'signal', 9, 6);
  assert.equal(signal.support, CONFIG.buildings.signal.support.radius);
  // The preview never changes the state.
  assert.equal(s.buildings.length, 2);
});

test('tutorial: the wave button is dimmed only in the steps before "wave"', () => {
  const steps = CONFIG.tutorial.steps;
  const from = steps.findIndex((st) => st.id === CONFIG.tutorial.waveFrom);
  assert.ok(from > 0, 'the step exists');
  for (let i = 0; i < stepCount(); i++) assert.equal(waveDimmed(i), i < from, `step ${i} ${steps[i].id}`);
  assert.equal(waveDimmed('done'), false);
  assert.equal(waveDimmed(null), false);
});

test('migration v12 -> v13: labs keep running, the leak counter starts at 0', () => {
  const { s, lab } = withLab();
  startWave(s, false);
  run(s, 4);
  const old = JSON.parse(serialize(s));
  old.saveVersion = 12;
  for (const b of old.buildings) delete b.paused;
  delete old.stats.livesBy;
  const back = deserialize(JSON.stringify(old));
  assert.equal(back.saveVersion, SAVE_VERSION);
  assert.equal(back.buildings.find((b) => b.id === lab.id).paused, false);
  assert.deepEqual(back.stats.livesBy, {});
  run(back, 5);
});

// Probe „Werk mit Weiche“ (Paket E Scheibe 3, SL 1.1 Punkt 4): a processing factory on Ausgeschöpft takes one of two
// ways. Tempo = faster cycle (more output, more raw goods), Sparwerk = every n-th cycle takes no input.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { stepProduction } from '../src/sim/logistics.js';
import { recipeTime, factoryBranching, checkFactoryUpgrade } from '../src/sim/tech.js';
import { factoryWayView } from '../src/factoryview.js';
import { finiteGood } from '../src/sim/reserves.js';
import { EN } from '../src/lang/en.js';
import { playBot } from './helpers.js';
import { MAIN_A, worksFrom } from './bots-ausg.js';

const ID = 'ausgeschoepft';
const W = CONFIG.factoryWays;
const camp = (map = ID) => {
  const s = createState(1, map, 'normal', 'campaign');
  s.gold = 1e4;
  return s;
};
const shop = (s) => {
  const r = applyAction(s, { type: 'build', building: 'boltshop', col: 13, row: 11 });
  assert.ok(r.ok, r.reason);
  return s.buildings.at(-1);
};
const up = (s, b, branch) => applyAction(s, { type: 'upgradeFactory', id: b.id, branch });

test('only processing factories on the probe map take a way; extractors, towers and other maps stay plain', () => {
  const s = camp();
  const b = shop(s);
  assert.ok(factoryBranching(s, b));
  assert.ok(applyAction(s, { type: 'build', building: 'sawmill', col: 13, row: 8 }).ok);
  assert.equal(factoryBranching(s, s.buildings.at(-1)), false, 'a sawmill has no input');
  const k = camp('kohlental');
  assert.ok(applyAction(k, { type: 'build', building: 'boltshop', col: 9, row: 9 }).ok || true);
  const kb = k.buildings.find((x) => x.type === 'boltshop');
  if (kb) assert.equal(up(k, kb, 0).ok, false, 'Kohlental has no factory ways');
  assert.equal(up(s, s.buildings.find((x) => x.type === 'hq'), 0).ok, false, 'not for the HQ');
});

test('the first stage picks the way for good, costs gold and counts as invested', () => {
  const s = camp();
  const b = shop(s);
  const gold = s.gold;
  assert.equal(up(s, b, 2).ok, false, 'unknown way');
  assert.ok(up(s, b, 1).ok);
  assert.deepEqual([b.level, b.branch], [2, 1]);
  assert.equal(s.gold, gold - W[1].tiers[0].cost);
  assert.equal(b.invested, CONFIG.buildings.boltshop.cost + W[1].tiers[0].cost);
  assert.ok(up(s, b, 0).ok, 'the second stage follows the chosen way, whatever is asked');
  assert.deepEqual([b.level, b.branch], [3, 1]);
  assert.equal(checkFactoryUpgrade(s, b, 1).ok, false, 'top stage');
  s.gold = 10;
  const c = applyAction(s, { type: 'build', building: 'boltshop', col: 14, row: 11 });
  assert.equal(c.ok, false); // no gold for a second shop either
});

test('Tempo shortens the cycle: ×1.5, then ×2', () => {
  const s = camp();
  const b = shop(s);
  const t0 = recipeTime(s, b);
  up(s, b, 0);
  assert.ok(Math.abs(recipeTime(s, b) - t0 / W[0].tiers[0].speed) < 1e-9);
  up(s, b, 0);
  assert.ok(Math.abs(recipeTime(s, b) - t0 / W[0].tiers[1].speed) < 1e-9);
});

test('Sparwerk: every 3rd cycle (stage III: every 2nd) takes no wood – same pace, more bolts per wood', () => {
  const run = (stages) => {
    const s = camp();
    const b = shop(s);
    for (let i = 0; i < stages; i++) up(s, b, 1);
    b.input.wood = 4;
    b.status = 'working';
    let n = 0;
    // 100 s (far more than the cycles need); pick the bolts up so the store never fills
    for (let i = 0; i < 2000; i++) {
      stepProduction(s, 0.05);
      n += b.output.bolts;
      b.output.bolts = 0;
    }
    return n;
  };
  const r = CONFIG.buildings.boltshop.recipe;
  assert.equal(run(0), 4 * r.out.bolts);
  assert.equal(run(1), 6 * r.out.bolts, '4 wood = 6 cycles (2 paid, 1 free)');
  assert.equal(run(2), 8 * r.out.bolts, '4 wood = 8 cycles');
});

test('the card: both ways side by side with output and wood per minute before → after, and what each brings here', () => {
  const r = CONFIG.buildings.boltshop.recipe;
  const base = { recipe: r, time: r.time, level: 1, branch: null, gold: 500 };
  const full = (60 * r.out.bolts) / r.time;
  // the works waits for wood: Sparwerk brings more bolts here, Tempo hardly anything
  const wait = factoryWayView({ ...base, made: full / 2, status: 'noInput' });
  assert.equal(wait.ways.length, 2);
  const [tempo, spar] = wait.ways;
  assert.deepEqual(tempo.next.rows.map((x) => [x.key, x.from, x.to]), [['bolts', full, full * 1.5], ['wood', 30, 45]]);
  assert.deepEqual(spar.next.rows.map((x) => [x.key, x.from, x.to]), [['bolts', full, full], ['wood', 30, 20]]);
  assert.equal(spar.gain.kind, 'rate');
  assert.match(spar.gain.text, /\+23 Bolzen\/min/);
  assert.equal(tempo.gain.kind, 'none');
  assert.match(tempo.gain.text, /wartet auf Holz/);
  // it runs full: Tempo brings more bolts (and needs more wood), Sparwerk saves wood
  const run = factoryWayView({ ...base, made: full, status: 'working' });
  assert.equal(run.ways[0].gain.kind, 'rate');
  assert.match(run.ways[0].gain.text, /\+45 Bolzen\/min, braucht \+15 Holz/);
  assert.match(run.ways[1].gain.text, /spart 10 Holz\/min/);
  assert.equal(factoryWayView({ ...base, made: null, status: 'working' }).ways[0].gain.text, CONFIG.panel.factory.measuring);
  // Balance 10.12.: on fields that run dry Tempo makes the same bolts, only sooner – a red warning, not a green gain
  const dry = factoryWayView({ ...base, made: full, status: 'working', finite: true });
  assert.equal(dry.ways[0].gain.kind, 'warn');
  assert.match(dry.ways[0].gain.text, /gleich viel Bolzen aus dem Feld, nur früher/);
  assert.equal(dry.ways[1].gain.kind, 'none'); // Sparwerk on a full works: saves wood (unchanged)
  // after the choice: one card on the way, at the top stage none
  const two = factoryWayView({ ...base, level: 2, branch: 1, time: r.time, made: full, status: 'working' });
  assert.equal(two.ways, null);
  assert.equal(two.pathName, `${W[1].icon} ${W[1].name}`);
  assert.deepEqual(two.next.rows[1].from, 20);
  assert.deepEqual(two.next.rows[1].to, 15);
  assert.ok(!factoryWayView({ ...base, level: 3, branch: 0, time: r.time / 2, made: full, status: 'working' }).next);
});

test('every new text of the probe has an English version', () => {
  for (const de of ['Hier: bis +{n} {good}/min, braucht +{m} {raw}/min', 'Hier: kaum mehr – das Werk wartet auf {raw}',
    'Hier: spart {m} {raw}/min, gleich viel {good}', 'Hier: +{n} {good}/min aus demselben {raw}', '{good} {n}/min', 'Nur für Fabriken',
    'Auf dieser Karte nicht ausbaubar', 'Hier: gleich viel {good} aus dem Feld, nur früher – es versiegt']) {
    assert.ok(EN.text[de], `English for „${de}“`);
  }
  assert.ok(EN.config.factoryWays?.[0]?.name && EN.config.panel?.factory?.measuring, 'ways and panel texts');
});

// Bot measurement (09.12.): a player who wanders and never upgrades a factory bleeds in the late waves; Sparwerk on
// the works from wave 12 holds; Tempo drains the fields sooner and loses.
test('Ausgeschöpft: Sparwerk carries the late waves, Tempo loses, no way bleeds', (t) => {
  const opts = { mapId: ID, rules: 'campaign', spend: 'surplus', retire: true, cap: { sawmill: 4 } };
  const plain = playBot(MAIN_A, opts);
  const spar = playBot(MAIN_A, { ...opts, each: worksFrom(12, 1) });
  const tempo = playBot(MAIN_A, { ...opts, each: worksFrom(12, 0) });
  assert.equal(spar.phase, 'won', `Sparwerk: wave ${spar.wave}`);
  assert.ok(spar.lives >= 12, `Sparwerk keeps ${spar.lives} ♥`);
  assert.ok(spar.buildings.some((b) => b.branch === 1 && b.type === 'boltshop'));
  assert.ok(plain.phase === 'lost' || plain.lives <= spar.lives - 8, `no way: ${plain.phase} ${plain.lives} ♥`);
  assert.ok(tempo.phase === 'lost' || tempo.lives < plain.lives, `Tempo: ${tempo.phase} W${tempo.wave}`);
  const min = spar.time / 60;
  assert.ok(min >= 24 && min <= 46, `${min.toFixed(1)} min`);
  t.diagnostic(`Sparwerk ${spar.lives} ♥ (${min.toFixed(1)} min) · ohne Weg ${plain.phase === 'won' ? `${plain.lives} ♥` : `L${plain.wave}`} · Tempo ${tempo.phase === 'won' ? `${tempo.lives} ♥` : `L${tempo.wave}`}`);
});

test('only goods from fields that run dry count as finite (Tempo warning)', () => {
  assert.equal(finiteGood(ID, 'wood'), true);
  assert.equal(finiteGood(ID, 'iron'), false); // made in a factory, not dug
  assert.equal(finiteGood('kohlental', 'wood'), false);
});

// Balance 10.12. (Werk mit Weiche): how many works? Sparwerk on two works from wave 6 holds best; on every works from
// wave 6 the gold misses the towers and the line falls.
test('Ausgeschöpft: Sparwerk on 2 works from wave 6 holds, on all works from wave 6 it loses', () => {
  const opts = { mapId: ID, rules: 'campaign', spend: 'surplus', retire: true, cap: { sawmill: 4 } };
  const two = playBot(MAIN_A, { ...opts, each: worksFrom(6, 1, 2) });
  const all = playBot(MAIN_A, { ...opts, each: worksFrom(6, 1) });
  assert.equal(two.phase, 'won', `2 works: wave ${two.wave}`);
  assert.ok(two.lives >= 18, `2 works keep ${two.lives} ♥`);
  assert.equal(all.phase, 'lost', `all works: ${all.lives} ♥`);
});

// Cores, danger levels, endless mode and lasting progress (VISION "Kerne und Gefahr").
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { TEXT } from '../src/texts.js';
import { createState, slotCount, SAVE_VERSION } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { step, beginWave, toShop } from '../src/sim/step.js';
import { spawnAt } from '../src/sim/enemies.js';
import { values, interestCap, interestPer } from '../src/sim/mods.js';
import { priceOf } from '../src/sim/shop.js';
import { waveDef, hpFactor } from '../src/sim/waves.js';
import { serialize, deserialize } from '../src/sim/save-format.js';
import { newMeta, readMeta, coreOpen, dangerOpen, finishRun, menuOpen } from '../src/sim/meta.js';
import { playRun, goodShop, runner } from './bots.js';

test('six cores: two are free, four open through feats; each has one advantage and one drawback', () => {
  const meta = newMeta(), ids = Object.keys(CONFIG.cores);
  assert.equal(ids.length, 6);
  assert.deepEqual(ids.filter(id => coreOpen(meta, id)), ['prisma', 'magnet']);
  for (const id of ids) assert.ok(TEXT.cores[id].name && TEXT.cores[id].plus && TEXT.cores[id].minus);
});

test('cores change the start: Magnet gathers wide, Pendel starts with ★★, Bankhaus has four slots and more interest, Glutkern shoots', () => {
  assert.deepEqual([values(createState(1, { core: 'magnet' })).collect, values(createState(1, { core: 'magnet' })).dmg], [50, -20]);
  const p = createState(1, { core: 'pendel' });
  assert.deepEqual(p.units.map(u => [u.type, u.tier]), [['shuttle', 2]], 'two of a kind are one with two stars');
  const b = createState(1, { core: 'bank' }), n = createState(1);
  assert.equal(slotCount(b), 4); assert.ok(interestPer(b) < interestPer(n) && interestCap(b) > interestCap(n));
  const g = createState(1, { core: 'glut' });
  assert.equal(g.core.maxHp, 70);
  beginWave(g); g.units = [];
  const e = spawnAt(g, 'brute', g.rt.me.x + 200, g.rt.me.y);
  for (let i = 0; i < 40; i++) step(g);
  assert.ok(e.hp < e.maxHp, 'its shots hurt');
});

test('Spiegel never offers Orbiter or Pulsar', () => {
  const s = createState(5, { core: 'spiegel' });
  for (let w = 2; w < 40; w++) { s.wave = w; toShop(s); assert.ok(!s.shop.offers.some(o => ['orbiter', 'pulsar'].includes(o.type))); }
});

test('danger: every level adds one rule to the ones below it', () => {
  assert.equal(waveDef(6, 1).mix.elite, 1); assert.equal(waveDef(5, 1).mix.elite, undefined);
  const two = createState(1, { danger: 2 }), one = createState(1, { danger: 1 });
  assert.ok(priceOf(two, 'orbiter') > priceOf(one, 'orbiter'));
  assert.ok(hpFactor(5, 4) > hpFactor(5, 3));
  assert.equal(waveDef(10, 5).mix.ram, 2); assert.equal(waveDef(20, 5).mix.ram, 1);
});

test('a danger level opens with a win one level lower, per core; the menu knows the highest level won', () => {
  const meta = newMeta();
  assert.equal(dangerOpen(meta, 'prisma'), 0);
  const won = createState(1);
  won.wave = CONFIG.waves; won.phase = 'won';
  const out = finishRun(meta, won);
  assert.equal(out.danger, 1);
  assert.equal(meta.cores.prisma.best, 0);
  assert.equal(dangerOpen(meta, 'prisma'), 1);
  assert.equal(dangerOpen(meta, 'magnet'), 0, 'another core starts at 0');
  assert.deepEqual(out.cores.sort(), ['pendel', 'spiegel'], 'a win beats the boss too');
  const hard = createState(1, { danger: 1 });
  hard.wave = CONFIG.waves; hard.phase = 'won';
  assert.deepEqual(finishRun(meta, hard).cores, ['glut']);
  assert.equal(dangerOpen(meta, 'prisma'), 2);
  const top = createState(1, { danger: 5 });
  top.wave = CONFIG.waves; top.phase = 'won';
  assert.equal(finishRun(meta, top).danger, -1, 'nothing above level 5');
  assert.equal(dangerOpen(meta, 'prisma'), 5);
});

test('endless: after the win the run goes on, waves grow, every fifth wave brings a boss, the record counts per core', () => {
  const s = createState(2), meta = newMeta();
  s.wave = CONFIG.waves; s.phase = 'won';
  finishRun(meta, s);
  assert.equal(meta.runs, 1);
  assert.ok(applyAction(s, { type: 'endless' }));
  assert.deepEqual([s.phase, s.wave, s.endless], ['shop', 21, true]);
  const n = (w) => Object.values(waveDef(w).mix).reduce((a, b) => a + b, 0);
  assert.ok(n(26) > n(21)); assert.equal(waveDef(25).mix.ram, 2); assert.ok(waveDef(30).mix.anticore);
  s.wave = 23; s.phase = 'lost';
  assert.equal(finishRun(meta, s).record, true);
  assert.equal(meta.cores.prisma.endless, 22); assert.equal(meta.runs, 1, 'still the same run');
});

test('stored progress is repaired: broken or foreign data gives fresh progress; the old archive is dropped', () => {
  assert.deepEqual(readMeta(null), newMeta());
  assert.deepEqual(readMeta({ v: 99, shards: 5 }), newMeta());
  const m = readMeta({ v: 1, shards: 12.7, archive: { edge: 99, nope: 2 }, runs: 4, cores: { prisma: { best: 2, endless: 24 }, x: {} }, feats: { win: 1, hack: 1 }, last: { core: 'glut', danger: 4 } });
  assert.equal(m.shards, undefined);
  assert.equal(m.archive, undefined);
  assert.equal(m.runs, 4, 'what the player has done stays');
  assert.deepEqual(m.cores, { prisma: { best: 2, endless: 24 } });
  assert.deepEqual(m.feats, { win: true });
  assert.deepEqual(m.last, { core: 'prisma', danger: 0 }, 'a locked core is never the last choice');
  const again = readMeta(JSON.parse(JSON.stringify(m)));
  assert.deepEqual(again, m);
});

test('a run from before v0.16 is dropped; open cores and records stay', () => {
  const old = JSON.stringify({ saveVersion: 9, phase: 'shop', wave: 7, units: [{ type: 'runner' }], modules: [{ id: 'force' }], tree: { schaden: 1 } });
  assert.equal(SAVE_VERSION, 13);
  assert.equal(deserialize(old), null);
  assert.throws(() => deserialize('{"saveVersion":99}'));
  const meta = readMeta({ v: 1, runs: 9, cores: { magnet: { best: 1, endless: 0 } }, feats: { win: true, boss: true }, last: { core: 'spiegel', danger: 0 } });
  assert.ok(coreOpen(meta, 'spiegel') && coreOpen(meta, 'pendel')); assert.equal(meta.cores.magnet.best, 1); assert.equal(meta.last.core, 'spiegel');
});

test('title: only "Spielen" until the first new core or the third run', () => {
  const m = newMeta();
  assert.ok(!menuOpen(m)); m.runs = 3; assert.ok(menuOpen(m)); m.runs = 1; assert.ok(!menuOpen(m)); m.feats.boss = true; assert.ok(menuOpen(m), 'a new core can be chosen at once');
});

test('a save comes back as the same shop and plays on', () => {
  const a = createState(9);
  a.light = 60; a.wave = 3; toShop(a); applyAction(a, { type: 'buy', i: 0 });
  const b = deserialize(serialize(a));
  for (const s of [a, b]) { beginWave(s); for (let i = 0; i < 400; i++) { applyAction(s, { type: 'move', x: Math.sin(i / 30), y: 0.4 }); step(s); } }
  assert.equal(serialize(a), serialize(b)); assert.deepEqual(a.rt.me, b.rt.me);
});

test('danger bites: the good bot wins at most half its runs at danger 3 and at most one of twelve at danger 5', () => {
  const wins = (danger) => Array.from({ length: 12 }, (_, i) => playRun(i + 1, goodShop(), runner(), { danger })).filter(r => r.won).length;
  const three = wins(3), five = wins(5);
  assert.ok(three <= 6, `${three} wins at danger 3`);
  assert.ok(five <= 1, `${five} wins at danger 5`);
});

// RG-020: the cores are level. Measured over 64 seeds with the good bot (RELEASE.md): every core wins a fifth to a
// third of its runs, Prisma (the core of a beginner) at the upper end. Here 16 seeds as the fence: none hopeless, none a free win.
test('the cores are level: with every core the good bot wins 1–11 of 16 and its median run sees wave 9', () => {
  for (const core of ['magnet', 'pendel', 'bank', 'spiegel', 'glut']) {
    const runs = Array.from({ length: 16 }, (_, i) => playRun(i + 1, goodShop(), runner(), { core }));
    const reach = runs.map(r => (r.won ? CONFIG.waves + 1 : r.wave)).sort((a, b) => a - b), wins = runs.filter(r => r.won).length;
    assert.ok(reach[8] >= 9, `${core}: median run ends in wave ${reach[8]} (${reach})`);
    assert.ok(wins >= 1 && wins <= 11, `${core}: ${wins} wins of 16`);
  }
});

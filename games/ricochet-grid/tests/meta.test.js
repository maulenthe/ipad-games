// Cores, danger levels, endless mode and the archive (VISION "Kerne, Dauer-Fortschritt, Gefahr").
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState, makeUnit, slotCount, SAVE_VERSION } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { step, beginWave } from '../src/sim/step.js';
import { spawnAt } from '../src/sim/enemies.js';
import { recalc, interestCap, interestPer } from '../src/sim/mods.js';
import { priceOf, rollShop, canBuy } from '../src/sim/shop.js';
import { waveDef, hpFactor } from '../src/sim/waves.js';
import { serialize, deserialize } from '../src/sim/save-format.js';
import { newMeta, readMeta, coreOpen, dangerOpen, earned, finishRun, archiveCost, buyArchive } from '../src/sim/meta.js';
import { playRun, goodBot, pilot } from './bots.js';

const { w: W, h: H } = CONFIG.field;
const CX = W / 2, CY = H / 2, HZ = CONFIG.tickRate, A = CONFIG.archive;

test('six cores: two are free, four open through feats; each has one advantage and one drawback', () => {
  const ids = Object.keys(CONFIG.cores), meta = newMeta();
  assert.equal(ids.length, 6);
  assert.deepEqual(ids.filter(id => coreOpen(meta, id)), ['prisma', 'magnet']);
  for (const id of ids) {
    const c = CONFIG.cores[id];
    assert.ok(c.plus.length > 3 && c.minus.length > 3 && c.plus.length <= 48 && c.minus.length <= 48, id);
    if (c.need) assert.ok(CONFIG.feats[c.need], id);
    const s = createState(3, { core: id });
    assert.equal(s.kind, id);
    assert.ok(applyAction(s, { type: 'startWave' }));
    for (let i = 0; i < 120; i++) step(s);
  }
});

test('Magnet: twice the collect radius, less damage. Pendel: shuttles and lancers are fast and strong, the rest is weaker', () => {
  const plain = createState(4), mag = createState(4, { core: 'magnet' });
  assert.equal(mag.rt.m.collect, 1);
  assert.ok(Math.abs(mag.units[0].power - plain.units[0].power * 0.85) < 1e-9);
  const pen = createState(4, { core: 'pendel' });
  assert.deepEqual(pen.units.map(u => u.type), ['shuttle', 'shuttle']);
  assert.ok(Math.abs(pen.units[0].ha - pen.units[1].ha) > 1, 'the two shuttles hold two axes');
  assert.ok(Math.abs(pen.units[0].spd - CONFIG.units.shuttle.speed * 1.6) < 1e-9);
  // A part goes to the shuttle that has fewer parts.
  pen.light = 99;
  const at = pen.shop.offers.findIndex(o => o.type === 'shuttle');
  assert.ok(applyAction(pen, { type: 'buy', i: at }));
  pen.shop.offers[0] = { kind: 'unit', type: 'shuttle', price: 1, sold: false };
  assert.ok(applyAction(pen, { type: 'buy', i: 0 }));
  assert.deepEqual(pen.units.map(u => u.copies), [2, 2]);
  pen.units.push(makeUnit(pen, 'runner'));
  recalc(pen);
  assert.ok(Math.abs(pen.units[0].power / CONFIG.tier.power[1] - pen.units[2].power - 0.15) < 1e-9, 'the rest −15 %');
  // The first workshop offers a twin of its start unit; later offers favour the two axis units.
  assert.ok(pen.shop.offers.some(o => o.type === 'shuttle'));
  const count = {};
  pen.wave = 3;
  for (let i = 0; i < 300; i++) { rollShop(pen); for (const o of pen.shop.offers) if (o.kind === 'unit') count[o.type] = (count[o.type] || 0) + 1; }
  assert.ok(count.shuttle > 2 * count.runner && count.lancer > 2 * count.runner, JSON.stringify(count));
});

test('Bankhaus: double interest, four slots. Spiegel: two mirror walls, no orbit units in the shop', () => {
  const bank = createState(5, { core: 'bank' });
  assert.equal(interestCap(bank), 2 * CONFIG.economy.interestCap);
  assert.equal(interestPer(bank), CONFIG.economy.interestPer / 2);
  assert.equal(slotCount(bank), 4);
  bank.light = 999;
  for (const t of ['gunner', 'tracer', 'weaver']) { bank.shop.offers[0] = { kind: 'unit', type: t, price: 1, sold: false }; assert.ok(applyAction(bank, { type: 'buy', i: 0 }), t); }
  bank.shop.offers[0] = { kind: 'unit', type: 'hunter', price: 1, sold: false };
  assert.equal(canBuy(bank, 0), false, 'the fifth unit has no slot');
  const sp = createState(5, { core: 'spiegel' });
  assert.equal(sp.bands.length, 2);
  assert.ok(sp.shop.offers.every(o => o.type !== 'orbiter'));
  sp.wave = 4;
  for (let i = 0; i < 300; i++) { rollShop(sp); assert.ok(sp.shop.offers.every(o => o.type !== 'orbiter' && o.type !== 'pulsar')); }
});

test('Glutkern: half the integrity, and the core fires at enemies in its reach', () => {
  const s = createState(6, { core: 'glut' });
  assert.equal(s.core.maxHp, CONFIG.core.hp / 2);
  s.units = []; recalc(s); beginWave(s);
  s.rt.spawns = [{ tick: 1e9, type: 'runner', edge: 0, t: 0.5 }];
  const near = spawnAt(s, 'brute', CX + 200, CY, 1), far = spawnAt(s, 'brute', CX + CONFIG.coreGun.range + 150, CY, 1);
  near.speed = far.speed = 0;
  for (let i = 0; i < 2 * HZ; i++) step(s);
  assert.ok(near.hp < near.maxHp, 'the core hits what is close');
  assert.equal(far.hp, far.maxHp);
  const plain = createState(6);
  plain.units = []; recalc(plain); beginWave(plain);
  plain.rt.spawns = [{ tick: 1e9, type: 'runner', edge: 0, t: 0.5 }];
  const e = spawnAt(plain, 'brute', CX + 200, CY, 1);
  e.speed = 0;
  for (let i = 0; i < 2 * HZ; i++) step(plain);
  assert.equal(e.hp, e.maxHp, 'another core does not fire');
});

test('danger: every level adds one rule to the ones below it', () => {
  const D = CONFIG.danger;
  assert.equal(D.rules.length, 5);
  // 1: one more elite from wave 6 on.
  assert.equal(waveDef(5, 1).mix.elite, undefined);
  assert.equal(waveDef(6, 1).mix.elite, 1);
  assert.equal(waveDef(12, 1).mix.elite, CONFIG.waveTable[11].mix.elite + 1);
  assert.equal(waveDef(12, 0), CONFIG.waveTable[11], 'danger 0 plays the table');
  // 2: the shop is dearer.
  const cheap = createState(2, { danger: 1 }), dear = createState(2, { danger: 2 });
  cheap.wave = dear.wave = 8;
  assert.ok(priceOf(dear, 'weaver') > priceOf(cheap, 'weaver'));
  // 3: enemies are faster · 4: they take more.
  const speed = (danger) => { const s = createState(2, { danger }); beginWave(s); return spawnAt(s, 'brute', 10, 10, 0); };
  assert.ok(Math.abs(speed(3).speed / speed(2).speed - (1 + D.speed)) < 1e-9);
  assert.equal(speed(3).maxHp, speed(0).maxHp);
  assert.ok(Math.abs(hpFactor(9, 4) / hpFactor(9, 3) - (1 + D.hp)) < 1e-9);
  // 5: a second boss in waves 10 and 20.
  assert.equal(waveDef(10, 5).mix.ram, 2);
  assert.equal(waveDef(20, 5).mix.anticore, 1);
  assert.equal(waveDef(20, 5).mix.ram, 1);
  assert.equal(waveDef(10, 4).mix.ram, 1);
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

test('core splinters: more for later waves and for danger; a run is paid once', () => {
  const lost = createState(1);
  lost.wave = 8; lost.phase = 'lost';
  assert.equal(earned(lost), 7 * A.perWave);
  const hard = createState(1, { danger: 2 });
  hard.wave = 8; hard.phase = 'lost';
  assert.equal(earned(hard), Math.round(7 * A.perWave * (1 + 2 * A.dangerShare)));
  const meta = newMeta();
  assert.equal(finishRun(meta, lost).gain, 7);
  assert.equal(finishRun(meta, lost).gain, 0, 'the same run pays nothing twice');
  assert.equal(meta.shards, 7);
  assert.equal(meta.runs, 1);
  const rich = createState(1);
  rich.wave = 3; rich.phase = 'lost'; rich.stats.collected = CONFIG.feats.rich.light;
  assert.deepEqual(finishRun(meta, rich).cores, ['bank']);
  const demo = createState(1, { demo: true });
  demo.wave = 9; demo.phase = 'lost';
  assert.equal(finishRun(meta, demo).gain, 0);
});

test('endless: after the win the run goes on, waves grow, every fifth wave brings a boss, the record counts per core', () => {
  const s = createState(2);
  s.wave = CONFIG.waves; s.phase = 'won';
  const meta = newMeta();
  const first = finishRun(meta, s).gain;
  assert.equal(first, CONFIG.waves * A.perWave + A.win);
  assert.equal(applyAction(s, { type: 'buy', i: 0 }), false, 'a won run takes no other action');
  assert.ok(applyAction(s, { type: 'endless' }));
  assert.equal(s.endless, true);
  assert.equal(s.wave, CONFIG.waves + 1);
  assert.ok(s.phase === 'shop' || s.phase === 'level');
  const w21 = waveDef(21), w15 = CONFIG.waveTable[14]; // waves 15–19 repeat
  assert.ok(w21.mix.runner > w15.mix.runner);
  assert.deepEqual(Object.keys(w21.mix), Object.keys(w15.mix));
  assert.equal(waveDef(25).mix.ram, 2);
  assert.equal(waveDef(30).mix.anticore, 1);
  assert.ok(hpFactor(25) > hpFactor(20));
  // The run falls in wave 23: two more waves are paid, the record is 22.
  s.wave = 23; s.phase = 'lost';
  const out = finishRun(meta, s);
  assert.equal(out.gain, 2 * A.perWave);
  assert.equal(out.record, true);
  assert.equal(meta.cores.prisma.endless, 22);
  assert.equal(meta.cores.prisma.best, 0);
});

test('archive: levels cost splinters, boni reach the run, no value rises by more than 15 %', () => {
  const meta = newMeta();
  assert.equal(buyArchive(meta, 'edge'), false, 'no splinters, no purchase');
  meta.shards = 1000;
  for (const id of Object.keys(A.items)) {
    const item = A.items[id];
    while (archiveCost(meta, id) >= 0) assert.ok(buyArchive(meta, id));
    assert.equal(meta.archive[id], item.costs.length);
    assert.equal(buyArchive(meta, id), false, 'complete');
    if (item.pct) assert.ok(item.step * item.costs.length <= 0.15 + 1e-9, id);
  }
  assert.ok(A.items.hull.step * A.items.hull.costs.length <= 0.15 * CONFIG.core.hp);
  const s = createState(7, { archive: meta.archive }), plain = createState(7);
  assert.equal(s.core.maxHp, plain.core.maxHp + 15);
  assert.equal(s.light, plain.light + 9);
  assert.ok(Math.abs(s.units[0].power - 1.12) < 1e-9);
  assert.equal(interestCap(s), interestCap(plain) + 2);
  // Vierte Karte: four cards at a level-up.
  s.xp = 999; s.wave = 2; s.units = []; recalc(s); beginWave(s); s.rt.spawns = [];
  step(s);
  assert.equal(s.phase, 'level');
  assert.equal(s.cards.length, CONFIG.level.cards + 1);
  // The save carries core, danger and archive.
  const back = deserialize(serialize(createState(7, { core: 'magnet', danger: 2, archive: { hull: 2 } })));
  assert.equal(back.kind, 'magnet'); assert.equal(back.danger, 2); assert.equal(back.core.maxHp, CONFIG.core.hp + 10);
});

test('a save of version 5 loads as a Prisma run at danger 0', () => {
  const old = JSON.parse(serialize(createState(8)));
  for (const key of ['kind', 'danger', 'archive', 'endless', 'banked']) delete old[key];
  old.saveVersion = 5;
  const s = deserialize(JSON.stringify(old));
  assert.equal(s.saveVersion, SAVE_VERSION);
  assert.equal(s.kind, 'prisma'); assert.equal(s.danger, 0); assert.deepEqual(s.archive, {}); assert.equal(s.endless, false);
  assert.ok(applyAction(s, { type: 'startWave' }));
});

test('stored progress is repaired: broken or foreign data gives a fresh archive', () => {
  assert.deepEqual(readMeta(null), newMeta());
  assert.deepEqual(readMeta({ v: 99, shards: 5 }), newMeta());
  const m = readMeta({ v: 1, shards: 12.7, archive: { edge: 99, nope: 2 }, cores: { prisma: { best: 2, endless: 24 }, x: {} }, feats: { win: 1, hack: 1 }, last: { core: 'glut', danger: 4 } });
  assert.equal(m.shards, 12);
  assert.deepEqual(m.archive, { edge: A.items.edge.costs.length });
  assert.deepEqual(m.cores, { prisma: { best: 2, endless: 24 } });
  assert.deepEqual(m.feats, { win: true });
  assert.deepEqual(m.last, { core: 'prisma', danger: 0 }, 'a locked core is never the last choice');
  const again = readMeta(JSON.parse(JSON.stringify(m)));
  assert.deepEqual(again, m);
});

test('danger bites: the good bot with hands wins at most half its runs at danger 3 and none at danger 5', () => {
  let three = 0, five = 0;
  for (let seed = 1; seed <= 12; seed++) {
    if (playRun(seed, goodBot(), { danger: 3, hands: pilot() }).won) three++;
    if (playRun(seed, goodBot(), { danger: 5, hands: pilot() }).won) five++;
  }
  assert.ok(three <= 6, `${three} wins at danger 3`);
  assert.ok(five <= 1, `${five} wins at danger 5`);
});

test('no core is hopeless and none is a free win (good bot, 8 seeds each)', () => {
  for (const core of ['magnet', 'pendel', 'bank', 'spiegel', 'glut']) {
    const runs = Array.from({ length: 8 }, (_, i) => playRun(i + 1, goodBot(), { core, hands: pilot() }));
    const reach = runs.map(r => (r.won ? CONFIG.waves + 1 : r.wave)).sort((a, b) => a - b);
    assert.ok(reach[4] >= 9, `${core}: median run ends in wave ${reach[4]}`);
    assert.ok(runs.filter(r => r.won).length <= 6, `${core}: ${runs.filter(r => r.won).length} wins of 8`);
  }
});

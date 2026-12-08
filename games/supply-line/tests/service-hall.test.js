// SL-014: Wartungshalle – maintains towers in its radius with iron. Schnellfeuer (+fire rate) or
// Sparbetrieb (−ammo per shot), nearest hall only, iron runs down only during a wave.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState, step } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { spawnEnemy } from '../src/sim/combat.js';
import { signalFactor, towerStats } from '../src/sim/towers.js';
import { kindOf } from '../src/sim/buildings.js';
import { hallOf, servedCount, rateFactor, ammoFactor } from '../src/sim/service.js';
import { serialize, deserialize } from '../src/sim/save-format.js';
import { placementPreview } from '../src/placement.js';
import { tipCandidates } from '../src/hints.js';
import { DT, run, playBot, solidD } from './helpers.js';
import { BOTH_E } from './bots-eisen.js';
import { checkPlacement } from '../src/sim/buildings.js';
import { def, centerOf } from '../src/sim/network.js';

const H = CONFIG.buildings.servicehall;
const S = H.service;
const build = (s, building, col, row) => applyAction(s, { type: 'build', building, col, row });

/** Kohlental with research done, a crossbow at the path (9, 5) and lots of gold. */
function setup() {
  const s = createState(1);
  s.gold = 10000;
  s.fp = 1000;
  s.countdown = 1e9; // no wave unless the test starts one
  applyAction(s, { type: 'research', node: 'chainB' });
  applyAction(s, { type: 'research', node: 'service' });
  build(s, 'crossbow', 9, 5);
  const tower = s.buildings.at(-1);
  return { s, tower };
}

/** Builds a hall at (col, row) and puts iron into it. */
function hallAt(s, col, row, iron = 4) {
  assert.equal(build(s, 'servicehall', col, row).ok, true);
  const h = s.buildings.at(-1);
  h.input.iron = iron;
  return h;
}

test('Wartungshalle needs the research "Wartung", which needs Kette B', () => {
  const s = createState(1);
  s.gold = 1000;
  s.fp = 1000;
  assert.match(build(s, 'servicehall', 10, 6).reason, /Wartung/);
  assert.match(applyAction(s, { type: 'research', node: 'service' }).reason, /Kette B/);
  applyAction(s, { type: 'research', node: 'chainB' });
  assert.equal(applyAction(s, { type: 'research', node: 'service' }).ok, true);
  assert.equal(build(s, 'servicehall', 10, 6).ok, true);
  assert.equal(kindOf('servicehall'), 'support');
  assert.ok(CONFIG.buildTabs.find((t) => t.id === 'tuerme').items.includes('servicehall'));
});

test('a hall loads iron, then serves the towers in its radius (status per situation)', () => {
  const { s, tower } = setup();
  assert.equal(build(s, 'servicehall', 7, 10).ok, true);
  const h = s.buildings.at(-1);
  step(s, DT);
  assert.equal(h.status, 'idle', 'no tower in reach');
  applyAction(s, { type: 'demolish', id: h.id });
  assert.equal(build(s, 'servicehall', 10, 6).ok, true);
  const hall = s.buildings.at(-1);
  step(s, DT);
  assert.equal(servedCount(s, hall), 1);
  assert.equal(hallOf(s, tower), hall);
  assert.equal(hall.status, 'noInput', 'no iron yet');
  assert.equal(rateFactor(s, tower), 1, 'no iron, no effect');
  // The network brings iron from the HQ store.
  s.buildings[0].store.iron = 20;
  run(s, 6);
  assert.ok(hall.charge > 0, 'iron loaded');
  assert.equal(hall.status, 'working');
  assert.equal(hall.used.iron, 1);
  assert.equal(signalFactor(s, tower), 1, 'a hall is no signal tower');
});

test('iron runs down only during a wave and only while the hall serves a tower', () => {
  const { s } = setup();
  const h = hallAt(s, 10, 6);
  run(s, 30);
  assert.equal(h.used.iron, 1, 'build phase: the loaded iron lasts');
  assert.equal(h.charge, S.ironSeconds);
  s.phase = 'wave';
  s.spawnQueue = [];
  s.wave = 1;
  const t0 = s.time;
  // Keep the wave alive with one slow, tough enemy far away from the tower.
  spawnEnemy(s, 'runner', 1e6, 0);
  s.enemies[0].stunT = 1e9;
  while (s.time - t0 < S.ironSeconds * 3 - 1e-6) step(s, DT);
  assert.equal(h.used.iron, 3, `1 iron per ${S.ironSeconds} s of wave time`);
});

test('Schnellfeuer: towers in reach fire 25 % faster with the same ammo per minute', () => {
  const shots = (withHall) => {
    const { s, tower } = setup();
    if (withHall) hallAt(s, 10, 6);
    spawnEnemy(s, 'runner', 1e6, 10.5);
    s.enemies[0].stunT = 1e9; // stays in range
    run(s, 0.3);
    const first = tower.shots;
    run(s, 10);
    return { shots: tower.shots - first, s, tower };
  };
  const a = shots(false);
  const b = shots(true);
  assert.equal(rateFactor(b.s, b.tower), S.modes.rapid.rate);
  assert.ok(b.shots / a.shots > 1.15, `${b.shots} vs ${a.shots} shots`);
  // Each shot needs less ammo, so the ammo per minute stays the same (rate × ammo = 1).
  assert.ok(Math.abs(S.modes.rapid.rate * S.modes.rapid.ammo - 1) < 1e-9);
  const ratio = b.tower.used.bolts / a.tower.used.bolts;
  assert.ok(Math.abs(ratio - 1) < 0.1, `bolts per minute ratio ${ratio}`);
  assert.ok(b.tower.cooldown <= towerStats(b.tower).interval / S.modes.rapid.rate + 1e-9, 'cooldown follows the faster rate');
});

test('Sparbetrieb: same fire rate, 30 % less ammo per shot', () => {
  const play = (mode) => {
    const { s, tower } = setup();
    if (mode) {
      const h = hallAt(s, 10, 6);
      assert.equal(applyAction(s, { type: 'setService', id: h.id, mode }).ok, true);
    }
    spawnEnemy(s, 'runner', 1e6, 10.5);
    s.enemies[0].stunT = 1e9;
    run(s, 12);
    return { tower, s };
  };
  const a = play(null);
  const b = play('save');
  assert.equal(ammoFactor(b.s, b.tower), S.modes.save.ammo);
  assert.equal(rateFactor(b.s, b.tower), 1);
  assert.equal(b.tower.shots, a.tower.shots, 'same fire rate');
  const ratio = b.tower.used.bolts / a.tower.used.bolts;
  assert.ok(Math.abs(ratio - S.modes.save.ammo) < 0.06, `ammo ratio ${ratio}`);
});

test('a tower takes the nearest hall only (no stacking), invalid actions give a message', () => {
  const { s, tower } = setup();
  const near = hallAt(s, 10, 6);
  const far = hallAt(s, 7, 6);
  applyAction(s, { type: 'setService', id: far.id, mode: 'save' });
  step(s, DT);
  assert.equal(hallOf(s, tower), near);
  assert.equal(rateFactor(s, tower), S.modes.rapid.rate);
  assert.equal(ammoFactor(s, tower), S.modes.rapid.ammo, 'the second hall does not add its mode');
  applyAction(s, { type: 'demolish', id: near.id });
  step(s, DT);
  assert.equal(hallOf(s, tower), far, 'next hall takes over');
  assert.equal(ammoFactor(s, tower), S.modes.save.ammo);
  // Unknown ids and modes give a clear message.
  assert.match(applyAction(s, { type: 'setService', id: tower.id, mode: 'save' }).reason, /Wartungshallen/);
  assert.match(applyAction(s, { type: 'setService', id: far.id, mode: 'turbo' }).reason, /Unbekannter Modus/);
});

test('hall mode and loaded iron survive save and load', () => {
  const { s } = setup();
  const h = hallAt(s, 10, 6);
  applyAction(s, { type: 'setService', id: h.id, mode: 'save' });
  run(s, 1);
  const back = deserialize(serialize(s));
  const h2 = back.buildings.find((b) => b.id === h.id);
  assert.equal(h2.mode, 'save');
  assert.equal(h2.charge, h.charge);
  run(back, 1);
  assert.equal(h2.status, 'working');
});

test('placement preview of a hall rings the towers in reach', () => {
  const { s } = setup();
  const p = placementPreview(s, 'servicehall', 10, 6);
  assert.equal(p.ok, true);
  assert.equal(p.support, H.support.radius);
  assert.equal(p.service, true);
  assert.equal(p.serves.length, 1);
  assert.equal(placementPreview(s, 'servicehall', 20, 20).ok, false);
});

test('texts name the real numbers from config, first build shows the mode tip', () => {
  const rapid = Math.round((S.modes.rapid.rate - 1) * 100);
  const save = Math.round((1 - S.modes.save.ammo) * 100);
  assert.ok(S.modes.rapid.desc.includes(`+${rapid} %`));
  assert.ok(S.modes.save.desc.includes(`−${save} %`));
  assert.ok(H.hint.includes(`${S.ironSeconds} s`) && H.hint.includes(`${H.support.radius} Feldern`));
  const { s } = setup();
  assert.ok(tipCandidates(s).some((t) => t.id === 'serviceFree'));
  hallAt(s, 10, 6);
  const tip = tipCandidates(s).find((t) => t.id === 'service');
  assert.ok(tip && tip.text.includes(`+${rapid} %`) && tip.text.includes(`−${save} %`));
  for (const x of tip.text.split(/(?<=[.!])\s+/)) assert.ok(x.split(/\s+/).length <= 20, x);
});

/** Bot helper: builds up to n halls where they reach the most towers (at least 4), all in one mode. */
function addHalls(s, n, mode) {
  const halls = s.buildings.filter((b) => b.type === 'servicehall');
  if (halls.length >= n || !s.tech.service || s.gold < H.cost) return;
  const towers = s.buildings.filter((b) => def(b.type).tower);
  let best = null;
  let bestN = 3;
  for (let r = 0; r < s.world.rows; r++) {
    for (let c = 0; c < s.world.cols; c++) {
      if (halls.some((h) => Math.hypot(h.col - c, h.row - r) < 4.5) || !checkPlacement(s, 'servicehall', c, r).ok) continue;
      const k = towers.filter((t) => { const tc = centerOf(t); return Math.hypot(tc.x - c - 0.5, tc.y - r - 0.5) <= H.support.radius; }).length;
      if (k > bestN) { bestN = k; best = [c, r]; }
    }
  }
  if (!best) return;
  const r = applyAction(s, { type: 'build', building: 'servicehall', col: best[0], row: best[1] });
  if (r.ok) applyAction(s, { type: 'setService', id: r.id, mode });
}

test('balance: the solid bot with 3 halls in Sparbetrieb wins wave 40 (Kohlental), the halls use iron', () => {
  // Without halls this bot wins with 3 lives (core-loop / longrun tests). Halls cost gold, FP and iron.
  const orders = solidD();
  orders.splice(orders.findIndex((o) => o[1] === 'chainC') + 1, 0, ['research', 'service']);
  const s = playBot(orders, { spend: true, onWave: (st) => addHalls(st, 3, 'save') });
  const halls = s.buildings.filter((b) => b.type === 'servicehall');
  assert.equal(s.phase, 'won');
  assert.ok(s.lives >= 3, `lives ${s.lives}`);
  assert.equal(halls.length, 3);
  assert.ok(halls.every((h) => h.used.iron >= 20), `iron ${halls.map((h) => h.used.iron)}`);
});

test('SL-036 balance: Eisenkessel – 2 halls in Sparbetrieb pay off (at least the lives of the same bot without halls)', () => {
  // Balance 2026-12-02: at 90 gold / 110 FP the halls came in wave 12 and the bot lost. Research „Wartung“ right after
  // the lab, one hall per front, both in Sparbetrieb.
  const opts = { mapId: 'eisenkessel', rules: 'campaign', spend: true };
  const base = playBot(BOTH_E, opts);
  const orders = BOTH_E.slice();
  // Own face 08.12. (pinwheel): the halls come after the build list – earlier they take gold from the cauldron towers.
  orders.push(['servicehall', 18, 10], ['servicehall', 21, 16]);
  orders.splice(orders.findIndex((o) => o[0] === 'lab') + 1, 0, ['research', 'service']);
  const s = playBot(orders, { ...opts, onWave: (st) => {
    for (const b of st.buildings) if (b.type === 'servicehall' && b.mode !== 'save') applyAction(st, { type: 'setService', id: b.id, mode: 'save' });
  } });
  assert.equal(base.phase, 'won');
  assert.equal(s.phase, 'won');
  assert.equal(s.buildings.filter((b) => b.type === 'servicehall').length, 2);
  assert.ok(s.lives >= base.lives, `mit Hallen ${s.lives} ♥, ohne ${base.lives} ♥`);
});

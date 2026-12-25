// NK-177: barracks, market and guild with life – a sentry at the barracks, stall, crates and buyers at a market, sign and bench at a guild.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createState } from '../src/sim/state.js';
import { terrainOf } from '../src/sim/terrain.js';
import { applyAction } from '../src/sim/actions.js';
import { THEME } from '../src/theme.js';
import { villageProps, slotTrades } from '../src/village-props.js';
import { tradePose, pacePose } from '../src/village-trades.js';
import { openAll, place, spot } from './helpers.js';

const TR = THEME.village.trades;
const village = () => { const s = createState(7, 'normal', 'graupass'); s.gold = 9999; return s; };
const near = (p, s, r = 60) => Math.hypot(p.x - s.x, p.y - s.y) < r;
const propsOf = (s, slot, kind) => (slotTrades(s, terrainOf(s), slot) ?? []).filter(p => p.kind === kind);

test('a sentry stands at every barracks; a knight carries a shield', () => {
  const s = village();
  const b = place(s, 'barracks', { x: -160, y: 160 });
  const [sentry] = propsOf(s, b, 'sentry');
  assert.ok(sentry && near(sentry, b), 'sentry by the barracks');
  assert.ok(sentry.y > b.y, 'in front of the picture, not hidden behind it');
  const yard = villageProps(s, terrainOf(s)).find(p => p.kind === 'yard' && p.slot === b.id);
  if (yard) assert.ok(Math.hypot(yard.x - sentry.x, yard.y - sentry.y) > TR.yardClear, 'not among the drilling troops');
  assert.equal(sentry.arm, 'spear');
  assert.ok(applyAction(s, { type: 'upgrade', slot: b.id, path: 'knights' }).ok);
  assert.equal(propsOf(s, b, 'sentry')[0].arm, 'shield');
});

test('the sentry paces by day and stands still at the door at night', () => {
  const xs = new Set(); const faces = new Set();
  for (let now = 0; now < 30; now += 0.25) {
    const q = tradePose({ kind: 'sentry' }, 3, now, false);
    assert.ok(Math.abs(q.dx) <= TR.sentrySpan / 2 + 1e-9);
    xs.add(Math.round(q.dx)); faces.add(q.face);
  }
  assert.ok(xs.size > 4, 'he walks, not jumps'); assert.deepEqual([...faces].sort(), [-1, 1]);
  for (const now of [0, 5, 9]) assert.equal(tradePose({ kind: 'sentry' }, 3, now, true).dx, 0);
});

test('pacing is continuous: no jump between two frames', () => {
  let last = pacePose(1, 0, 7, 12).dx;
  for (let now = 1 / 60; now < 20; now += 1 / 60) {
    const dx = pacePose(1, now, 7, 12).dx;
    assert.ok(Math.abs(dx - last) < 0.2, `jump at ${now}`);
    last = dx;
  }
});

test('a market has a stall, crates and one buyer more per level; a plain house has none', () => {
  const s = village();
  const h = place(s, 'house', { x: -160, y: 160 });
  assert.equal(propsOf(s, h, 'stall').length, 0);
  assert.ok(applyAction(s, { type: 'upgrade', slot: h.id, path: 'market' }).ok);
  const [stall] = propsOf(s, h, 'stall');
  assert.ok(stall && near(stall, h), 'stall by the market');
  assert.ok(propsOf(s, h, 'crates').length === 1);
  openAll(s);
  assert.equal(propsOf(s, h, 'buyer').length, 2);
  assert.ok(applyAction(s, { type: 'upgrade', slot: h.id, path: 'market' }).ok);
  const buyers = propsOf(s, h, 'buyer');
  assert.equal(buyers.length, 3);
  assert.ok(buyers.every(p => p.y > propsOf(s, h, 'stall')[0].y), 'buyers stand in front of the stall');
});

test('buyers and craftsmen go home at night; the craftsman hammers by day', () => {
  assert.equal(tradePose({ kind: 'buyer' }, 1, 0, true), null);
  assert.equal(tradePose({ kind: 'bench' }, 1, 0, true), null);
  const swings = [];
  for (let now = 0; now < 3; now += 0.05) swings.push(tradePose({ kind: 'bench' }, 1, now, false).swing);
  assert.ok(Math.max(...swings) > 0.95 && Math.min(...swings) < 0.05, 'hammer up and down');
});

test('a guild hangs out its sign and has a bench, clear of the other props', () => {
  const s = village();
  const h = place(s, 'house', { x: -160, y: 160 });
  assert.ok(applyAction(s, { type: 'upgrade', slot: h.id, path: 'guild' }).ok);
  const [sign] = propsOf(s, h, 'sign'); const [bench] = propsOf(s, h, 'bench');
  assert.ok(sign && near(sign, h) && bench && near(bench, h));
  const others = villageProps(s, terrainOf(s)).filter(p => p.kind !== 'fence' && p.kind !== 'garden');
  for (const p of [sign, bench]) assert.ok(others.every(q => Math.hypot(q.x - p.x, q.y - p.y) > 8), `${p.kind} not on another prop`);
});

test('NK-179: woodcutter, stonemason and mine have a worker at his piece in front', () => {
  const tools = { lumber: 'axe', mason: 'chisel', mine: 'pick' };
  for (const [type, tool] of Object.entries(tools)) {
    const s = createState(7, 'normal', type === 'mine' ? 'citadel' : 'graupass'); s.gold = 9999; // Graupass has no gold vein
    const b = place(s, type, spot(s, type, { x: 0, y: 0 }, 700)); // each on its ground: forest, rocks, gold vein
    assert.ok(b, `${type} placed`);
    const [w] = propsOf(s, b, 'work');
    assert.ok(w && near(w, b), `${type}: worker by the building`);
    assert.equal(w.tool, tool);
    assert.ok(w.y > b.y, 'in front of the picture');
    assert.equal(w.level, 1);
  }
});

test('NK-179: the worker swings by day and goes home at night', () => {
  const p = { kind: 'work', tool: 'axe' };
  const swings = new Set();
  for (let now = 0; now < 3; now += 0.05) swings.add(Math.round(tradePose(p, 3, now, false).swing * 4));
  assert.ok(swings.has(0) && swings.has(4), 'raises and strikes');
  assert.equal(tradePose(p, 3, 1, true), null);
});

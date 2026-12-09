// ART S „Die Weiche zeigt sich am Stück“ (09.12.): a way shows on the piece (S1 HQ, S2 depot) and the land of the wider
// way shows as a soft shape with a brass edge and tower spots (S3). Rule: wider grows outwards, stronger inwards and up.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CONFIG } from '../src/config.js';
import { THEME } from '../src/theme.js';
import { createState } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { wayGain } from '../src/netplan.js';
import { drawBranch, armsNotches, branchTier } from '../src/branchview.js';

function match() {
  const s = createState(1, 'rostfluss', 'normal', 'campaign');
  s.gold = 9000;
  Object.assign(s.tech, { depot2: true, depot3: true, chainB: true });
  for (const [building, col, row] of [['crossbow', 12, 10], ['mortar', 16, 10], ['depot', 15, 14]]) {
    const r = applyAction(s, { type: 'build', building, col, row });
    assert.ok(r.ok, `${building}: ${r.reason}`);
  }
  return { s, hq: s.buildings.find((b) => b.type === 'hq'), depot: s.buildings.find((b) => b.type === 'depot') };
}

/** A 2d context that counts its drawing calls (no DOM in node). */
function countingCtx() {
  const n = { fillRect: 0, strokeRect: 0, arc: 0, lineTo: 0 };
  const ctx = new Proxy({ n }, {
    get(o, k) { if (k in o) return o[k]; return (...a) => { if (k in n) n[k]++; return a; }; },
    set(o, k, v) { o[k] = v; return true; },
  });
  return ctx;
}

test('S3: the land way names its new radius and one tower spot per tile next to the path (brass dots, at most 10 drawn)', () => {
  const { s, hq } = match();
  const land = wayGain(s, hq, 0);
  assert.equal(land.kind, 'land');
  assert.equal(land.ring.r, CONFIG.buildings.hq.branches[0].tiers[0].radius, 'the brass edge runs on the radius of the next stage');
  assert.deepEqual([land.ring.x, land.ring.y], [hq.col + 1, hq.row + 1], 'around the HQ centre');
  assert.ok(land.spots.length > 0 && land.spots.every(([c, r]) => land.tiles.some(([a, b]) => a === c && b === r)), 'spots lie in the new land');
  assert.match(land.text, new RegExp(`${land.spots.length} Turmplätze`), 'the card counts the same spots');
  assert.deepEqual(wayGain(s, hq, 1).spots, [], 'the Zeughaus adds no land');
  assert.equal(THEME.branch.preview.spots, 10);
});

test('S3: no tile squares – the preview is one smoothed grid, the old green fillRect per tile is gone', () => {
  const src = readFileSync(new URL('../src/render.js', import.meta.url), 'utf8');
  const fn = src.slice(src.indexOf('function drawWayGain'), src.indexOf('function drawSupplyRoute'));
  assert.doesNotMatch(fn, /fillRect/);
  assert.doesNotMatch(fn, /netNew/);
  const view = readFileSync(new URL('../src/branchview.js', import.meta.url), 'utf8');
  assert.match(view, /imageSmoothingEnabled = true/);
});

test('S1: the Zeughaus marks every tower it reaches with one copper notch per stage (at most 3); the crossbow is skipped', () => {
  const { s, hq } = match();
  assert.equal(armsNotches(s).n, 0, 'no Zeughaus, no notch');
  for (let i = 0; i < 3; i++) assert.ok(applyAction(s, { type: 'upgradeDepot', id: hq.id, branch: 1 }).ok);
  assert.equal(branchTier(hq), 3);
  assert.deepEqual(armsNotches(s), { n: 3, skip: ['crossbow'] });
});

test('S1/S2: each way has its own silhouette; under the detail zoom only mast, merlons and tongues', () => {
  const draw = (b, zoom) => { const ctx = countingCtx(); drawBranch(ctx, b, 0, 0, b.type === 'hq' ? 96 : 48, zoom, '#ffffff', 0); return ctx.n; };
  const hq = (branch, level) => ({ type: 'hq', branch, level });
  const depot = (branch, level) => ({ type: 'depot', branch, level });
  // Leitstelle grows outwards: mast (II), arms (III), a ring with four tongues (IV)
  assert.ok(draw(hq(0, 4), 1).arc > draw(hq(0, 2), 1).arc, 'stage IV adds the rail ring');
  assert.ok(draw(hq(0, 3), 1).lineTo > draw(hq(0, 2), 1).lineTo, 'stage III adds the signal arms');
  // Zeughaus grows inwards and up: crates (II), merlons (III), shield (IV)
  assert.equal(draw(hq(1, 2), 1).fillRect, 2 * 2 * 2, 'two stacks of two crates (each with a brass band)');
  assert.equal(draw(hq(1, 3), 1).fillRect - draw(hq(1, 2), 1).fillRect, THEME.branch.merlon.n, 'five merlons');
  assert.equal(draw(hq(1, 3), 0.5).fillRect, THEME.branch.merlon.n, 'zoomed out: merlons stay, crates go');
  // depot: Umschlag tongues outwards (2, then 4), Arsenal crates in the ring (4, then 8) only in detail
  assert.equal(draw(depot(0, 3), 1).lineTo, 2 * draw(depot(0, 2), 1).lineTo);
  assert.equal(draw(depot(0, 2), 0.5).lineTo, draw(depot(0, 2), 1).lineTo, 'tongues stay when zoomed out');
  assert.equal(draw(depot(1, 2), 1).strokeRect, 4);
  assert.equal(draw(depot(1, 3), 1).strokeRect, 8);
  assert.equal(draw(depot(1, 3), 0.5).strokeRect, 0);
  assert.equal(draw(depot(1, 3), 0.2).strokeRect + draw(hq(0, 4), 0.2).arc, 0, 'nothing under minZoom');
});

test('S: no part leaves the footprint by more than 0.30 tiles (the HQ rail ring of r 1.25 on a 2×2 piece)', () => {
  const B = THEME.branch;
  assert.ok(B.rail.r - 1 <= 0.3);
  assert.ok(THEME.role.node.r + B.tongue.len - 0.5 <= 0.3, 'depot tongues');
});

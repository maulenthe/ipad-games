// ART R1 „Die Welle ist gehalten“ (src/heldfx.js): the Feierabend-Welle over the network, the HQ flag, coins and count.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { heldPlan, flagPose, coinCount, coinLanding, goldShown } from '../src/heldfx.js';
import { getNetwork } from '../src/sim/network.js';
import { playBot, SOLID } from './helpers.js';

const H = CONFIG.anim.held;

test('the light runs from the HQ over every open link and every building leg, one dot each, all in time', () => {
  const s = playBot(SOLID, { untilWave: 6, spend: true });
  const net = getNetwork(s);
  const plan = heldPlan(s, net);
  const open = net.links.filter((l) => !l.locked && !l.cut && net.depotById.has(l.a.id) && net.depotById.has(l.b.id));
  const legs = s.buildings.filter((b) => !net.depotById.has(b.id) && net.homeOf.has(b.id));
  assert.ok(open.length >= 2, `${open.length} links`);
  assert.equal(plan.segs.length, open.length + legs.length, 'one dot per link and per building leg');
  assert.equal(plan.pieces.length, net.depots.length + legs.length, 'every piece lights up once');
  // The HQ starts at 0; nothing arrives after `run` s; every dot starts where an earlier one arrived (they split).
  const hq = s.buildings.find((b) => b.type === 'hq');
  assert.ok(plan.pieces.some((p) => p.t === 0 && Math.abs(p.x - (hq.col + 1)) < 1e-9), 'the HQ lights first');
  for (const g of plan.segs) {
    assert.ok(g.t1 <= H.dots.run + 1e-9 && g.t0 >= 0 && g.t1 > g.t0, `${g.t0}–${g.t1}`);
    assert.ok(g.t0 === 0 || plan.pieces.some((p) => Math.abs(p.t - g.t0) < 1e-9 && p.x === g.ax && p.y === g.ay), 'starts at a reached depot');
  }
});

// A straight chain HQ → depots every `gap` tiles (a stand-in for getNetwork: depots, links, depotById, homeOf).
function chain(n, gap) {
  const hq = { id: 1, type: 'hq', col: 0, row: 0 };
  const depots = [hq];
  for (let i = 1; i <= n; i++) depots.push({ id: i + 1, type: 'depot', col: 0.5 + i * gap, row: 0.5 });
  const links = depots.slice(1).map((d, i) => ({ a: depots[i], b: d, key: `${depots[i].id}-${d.id}` }));
  return { state: { buildings: depots }, net: { depots, links, depotById: new Map(depots.map((d) => [d.id, d])), homeOf: new Map() } };
}

test('10 tiles/s on a small network; a far network runs faster so the last dot arrives at `run`', () => {
  const near = chain(2, 3);
  const plan = heldPlan(near.state, near.net);
  assert.equal(plan.segs.length, 2);
  for (const g of plan.segs) assert.ok(Math.abs((g.t1 - g.t0) - 3 / H.dots.speed) < 1e-9, '10 tiles/s');
  assert.ok(Math.abs(plan.segs[1].t0 - plan.segs[0].t1) < 1e-9, 'the second dot starts where the first arrived');
  const far = chain(8, 3); // 24 tiles: 2.4 s at 10 tiles/s
  const last = Math.max(...heldPlan(far.state, far.net).segs.map((g) => g.t1));
  assert.ok(Math.abs(last - H.dots.run) < 1e-9, `last ${last}`);
  // A cut or locked link carries no light, and what lies behind it stays dark.
  far.net.links[3].cut = true;
  assert.equal(heldPlan(far.state, far.net).pieces.length, 4, 'HQ and the depots before the cut');
});

test('the flag hangs at ⅔ in a wave, rises to full height after the hold and waves faster only meanwhile', () => {
  assert.equal(flagPose('build', null, 0).lift, 1, 'a fresh match: full height');
  assert.equal(flagPose('wave', 5, 0).lift, 1, 'it starts to sink at the wave start');
  assert.ok(Math.abs(flagPose('wave', 5, H.flag.sink).lift - H.flag.low) < 1e-9);
  assert.ok(Math.abs(flagPose('build', H.flag.at, 0).lift - H.flag.low) < 1e-9, 'still low until 0.6 s');
  assert.equal(flagPose('build', H.flag.at + H.flag.rise, 0).lift, 1);
  assert.equal(flagPose('build', 0.3, 0).flutter, 1);
  assert.equal(flagPose('build', 0.8, 0).flutter, H.flag.flutter);
  assert.equal(flagPose('build', H.total, 0).flutter, 1);
});

test('coins: at most 6, one per 10 gold; the counter counts up from the first landing, spending counts at once', () => {
  assert.deepEqual([0, 4, 10, 11, 40, 200].map(coinCount), [0, 1, 1, 2, 4, 6]);
  assert.ok(coinLanding() + H.count > H.total - 0.4 && coinLanding() < H.total, 'the count runs into the report');
  assert.equal(goldShown(500, 40, 0), 460, 'the wave gold is not counted yet');
  assert.equal(goldShown(500, 40, coinLanding() + H.count), 500);
  assert.equal(goldShown(500, 40, coinLanding() + H.count / 2), 480);
  assert.equal(goldShown(410, 40, 0), 370, 'spent 90 meanwhile: shown at once');
  assert.equal(goldShown(500, 40, null), 500);
  assert.equal(goldShown(500, 0, 0), 500);
});

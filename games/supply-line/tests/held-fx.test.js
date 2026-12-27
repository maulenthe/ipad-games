// ART R1 „Die Welle ist gehalten“ (src/heldfx.js): the Feierabend-Welle over the network, the HQ flag, coins and count.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { THEME } from '../src/theme.js';
import { heldPlan, flagPose, arrowLoud, coinCount, coinLanding, goldShown, homeCount, homeProgress } from '../src/heldfx.js';
import { homeGroups, sceneryOf, createWindows } from '../src/sceneryview.js';
import { readFileSync } from 'node:fs';
import { getMap } from '../src/sim/map.js';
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

test('the road goes still after a hold and loud again when the next wave starts (R1.1)', () => {
  const Q = H.quiet;
  assert.equal(arrowLoud('build', null, 0), 1); // no wave held yet: as always
  assert.equal(arrowLoud('wave', null, 0), 1); // first wave: no fade-in from quiet
  assert.equal(arrowLoud('build', 0, 5), 1);
  assert.ok(Math.abs(arrowLoud('build', Q.fade / 2, 5) - 0.5) < 1e-9);
  assert.equal(arrowLoud('build', Q.fade + 10, 5), 0); // stays quiet through the whole build phase
  assert.equal(arrowLoud('wave', 12, 0), 0); // the wave starts: back from quiet …
  assert.equal(arrowLoud('wave', 12, Q.back), 1); // … in `back` s
  assert.ok(Q.fade <= 0.3 && Q.back <= 0.3);
  // look „Die Feldkarte“ (28.12.): the chevrons are ink strokes on sepia – together ≈ 0.62 (before 0.16 on a dark lane),
  // the quiet part alone still shows the direction
  const alpha = (c) => Number(c.match(/,([\d.]+)\)$/)[1]);
  const q = alpha(THEME.pathArrow.quiet);
  const both = 1 - (1 - q) * (1 - alpha(THEME.pathArrow.loud));
  assert.ok(both >= 0.55 && both <= 0.7, `together ${both}`);
  assert.ok(q / both >= 0.5 && q / both <= 0.75, `quiet share ${q / both}`);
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

// ART R2 „Das Land atmet auf“: every 3rd held wave without a lost life one scenery group is lived in.
test('homes: one per 3 waves without loss, a wave with a loss adds nothing; endless one per 5', () => {
  const h = (lives) => lives.map((l, i) => ({ wave: i + 1, lives: l }));
  assert.equal(homeCount(h([20, 20]), 20, 15), 0);
  assert.equal(homeCount(h([20, 20, 20]), 20, 15), 1);
  assert.equal(homeCount(h([20, 18, 18, 18, 18]), 20, 15), 1, 'the loss wave does not count, nothing is taken');
  assert.equal(homeCount(h(Array(15).fill(20)), 20, 15), 5, 'a clean match of 15 waves: 5 homes');
  assert.equal(homeCount(h(Array(25).fill(20)), 20, 15), 5 + 2, 'endless after wave 15: one per 5');
  assert.equal(homeCount(h([20, 21, 21]), 20, 15), 1, 'a life back (Feldlazarett) is no loss');
});

// QA-Spaß 09.12. (Note 6/10: „Die bewohnten Häuser sehe ich nicht, die Regel kenne ich nicht“).
test('homes: the chip counts the waves to the next home; campaign 3, endless 5', () => {
  const h = (lives) => lives.map((l, i) => ({ wave: i + 1, lives: l }));
  assert.deepEqual(homeProgress([], 20, 15), { n: 0, next: 3, every: 3 });
  assert.deepEqual(homeProgress(h([20, 20]), 20, 15), { n: 0, next: 1, every: 3 });
  assert.deepEqual(homeProgress(h([20, 20, 20]), 20, 15), { n: 1, next: 3, every: 3 });
  assert.deepEqual(homeProgress(h([20, 18, 18]), 20, 15), { n: 0, next: 1, every: 3 }, 'a loss wave adds nothing, takes nothing');
  assert.deepEqual(homeProgress(h(Array(15).fill(20)), 20, 15), { n: 5, next: 5, every: 5 }, 'after the last campaign wave: endless rule');
  assert.deepEqual(homeProgress(h(Array(17).fill(20)), 20, 15), { n: 5, next: 3, every: 5 });
});

test('homes: a new home shows „Neu bewohnt“ for 3 s (past the chip); homes of a loaded match show no sign', () => {
  const map = getMap('kohlental');
  const ctx = new Proxy({}, { get: (o, k) => (k in o ? o[k] : () => {}), set: (o, k, v) => { o[k] = v; return true; } });
  const draw = createWindows();
  const dark = () => -1;
  assert.deepEqual(draw(ctx, map, 48, 0, dark, null, homeGroups(map, 2)), [], 'first frame: loaded homes, no sign');
  assert.deepEqual(draw(ctx, map, 48, 0.1, dark, null, homeGroups(map, 2)), []);
  const signs = draw(ctx, map, 48, 1, dark, null, homeGroups(map, 3));
  assert.equal(signs.length, 1, 'the third home moves in: one sign');
  const [g] = [...homeGroups(map, 3)].filter((x) => !homeGroups(map, 2).has(x));
  const house = sceneryOf(map).find((p) => p.window && p.group === g);
  assert.ok(Math.abs(signs[0].x - (house.col + 0.5) * 48) < 1 && signs[0].y < (house.row + 0.5) * 48, 'over the new house');
  assert.equal(signs[0].a, 1);
  assert.ok(H.home.sign > H.total + 1, 'the sign still stands when the chip comes');
  const H2 = H.home;
  assert.ok(draw(ctx, map, 48, 1 + H2.sign - H2.signFade / 2, dark, null, homeGroups(map, 3))[0].a < 1, 'fades out');
  assert.deepEqual(draw(ctx, map, 48, 1 + H2.sign + 0.01, dark, null, homeGroups(map, 3)), [], `gone after ${H2.sign} s`);
  // the chip and the rule in the report (ui.js), both languages
  const ui = readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8') + readFileSync(new URL('../src/reportview.js', import.meta.url), 'utf8');
  const en = readFileSync(new URL('../src/lang/en.js', import.meta.url), 'utf8');
  for (const de of [' · ⌂ neu bewohnt', ' · ⌂ {n} · nächstes Haus in 1 Welle', ' · ⌂ {n} · nächstes Haus in {k} Wellen', '⌂ Alle {k} Wellen ohne Verlust zieht eine Familie in ein Haus nahe dem HQ.']) {
    assert.ok(ui.includes(`'${de}'`), de);
    assert.ok(en.includes(`'${de}':`), `EN: ${de}`);
  }
  assert.ok(en.includes("'Neu bewohnt':"));
});

test('the nearest group to the HQ moves in first; Hafenfestung W15 has ≥ 4 groups to live in', () => {
  const map = getMap('kohlental');
  const heads = sceneryOf(map).filter((p) => p.window);
  const d = (g) => { const p = heads.find((x) => x.group === g); return Math.hypot(p.col + 0.5 - (map.hq.col + 1), p.row + 0.5 - (map.hq.row + 1)); };
  const one = [...homeGroups(map, 1)];
  assert.equal(one.length, 1);
  for (const p of heads) assert.ok(d(one[0]) <= d(p.group) + 1e-9, 'nearest first');
  assert.equal(homeGroups(map, 99).size, heads.length, 'never more than the map has');
  assert.ok(sceneryOf(getMap('hafenfestung')).filter((p) => p.window).length >= 4, 'Prüfung R: W15 against W3 ≥ 4 lived-in groups');
});

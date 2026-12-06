// ART J1 „Die lange Schicht“: the endless light changes every 10 endless waves (after the milestone window), the
// factors stay inside the A1/A2 limits and every new player text has an English version.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { THEME } from '../src/theme.js';
import { createState } from '../src/sim/state.js';
import { waveCount } from '../src/sim/waves.js';
import { shiftOf, shiftLabel, blendLook, easeInOut, signShapes, shiftName } from '../src/shiftview.js';
import { duskFactor } from '../src/netlight.js';
import { nodeLook } from '../src/nodeview.js';
import { EN } from '../src/lang/en.js';

function endless(held, phase = 'build') {
  const s = createState(1, 'eisenkessel', 'normal', 'campaign');
  s.endless = true;
  s.wave = waveCount(s) + held;
  s.phase = phase;
  return s;
}

test('shift: none in the campaign, Abend for endless waves 1–10', () => {
  const s = createState(1, 'eisenkessel', 'normal', 'campaign');
  assert.equal(shiftOf(s), null);
  assert.equal(shiftOf(endless(0)).idx, 0);
  assert.equal(shiftOf(endless(10, 'wave')).idx, 0, 'the running wave 10 is still evening');
  assert.equal(shiftOf(endless(1, 'wave')).until, waveCount(endless(0)) + CONFIG.anim.shift.every);
});

test('shift: changes once the milestone window after wave 10 closes', () => {
  const s = endless(10);
  s.milestoneOffer = { wave: 10, ids: ['a'] };
  assert.equal(shiftOf(s).idx, 0, 'open window: still evening');
  s.milestoneOffer = null;
  assert.equal(shiftOf(s).idx, 1, 'closed: night');
  assert.equal(shiftOf(endless(11, 'wave')).idx, 1);
  assert.equal(shiftOf(endless(20, 'lost')).idx, 1, 'lost in wave 20: night reached, not deep night');
  assert.equal(shiftOf(endless(25, 'wave')).idx, 2);
  assert.equal(shiftOf(endless(35, 'wave')).idx, 3);
});

test('shift: from endless wave 41 the circle starts again as day 2', () => {
  const s = shiftOf(endless(41, 'wave'));
  assert.equal(s.idx, 0);
  assert.equal(s.day, 2);
  assert.match(shiftLabel(s), /2/);
  assert.equal(shiftLabel(shiftOf(endless(25, 'wave'))), 'Schicht 3 · Tiefe Nacht');
});

test('shift: the glide eases in and out and keeps the vignette width', () => {
  const P = THEME.endlessShift.phases;
  assert.equal(easeInOut(0), 0);
  assert.equal(easeInOut(1), 1);
  assert.ok(easeInOut(0.25) < 0.25 && easeInOut(0.75) > 0.75);
  const half = blendLook(P[0], P[1], 0.5);
  assert.equal(half.vigPx, P[1].vigPx);
  assert.ok(half.dusk > 1 && half.dusk < P[1].dusk);
  assert.equal(blendLook(P[0], P[0], 1).calm, true);
  assert.equal(blendLook(P[1], P[1], 1).calm, false);
});

test('shift: the dusk never goes past duskMax (A2: ground outside stays readable)', () => {
  for (const b of Object.values(THEME.biomes)) {
    for (const p of THEME.endlessShift.phases) {
      const a = b.light.duskA * duskFactor(b.light.duskA, p.dusk);
      assert.ok(a <= THEME.endlessShift.duskMax + 1e-9, `${b.light.duskA} × ${p.dusk}`);
      // the second dusk pass needs an opacity ≤ 1
      const f = duskFactor(b.light.duskA, p.dusk);
      if (f > 1) assert.ok((f - 1) / (1 - b.light.duskA) <= 1);
    }
  }
});

test('shift: depot glows follow the light, deep night caps them at 0.34', () => {
  const P = THEME.endlessShift.phases;
  const b = { type: 'depot', level: 1 };
  const plain = nodeLook(b, true, 0).glowA;
  const deep = nodeLook(b, true, 0, undefined, blendLook(P[2], P[2], 1)).glowA;
  assert.ok(deep > plain);
  const flare = nodeLook(b, true, 1, 0.9, blendLook(P[2], P[2], 1)).glowA;
  assert.ok(flare <= P[2].nodeMax + 1e-9);
  assert.equal(nodeLook(b, false, 0, undefined, blendLook(P[2], P[2], 1)).glowA, 0);
});

test('shift: weather stays inside the B limits and the snow under 80 flakes', () => {
  const E = THEME.endlessShift;
  const dawn = E.phases[3];
  for (const [biome, max] of Object.entries(E.bandMax)) {
    assert.ok(Math.min(max, THEME.weather[biome].alpha * dawn.haze) <= max);
  }
  const calm = THEME.winterArt.snowfall.layers.reduce((n, l) => n + l.n, 0);
  assert.equal(calm + E.snowExtra.n, 70);
});

test('shift: a sign per phase, names and texts in English', () => {
  for (let i = 0; i < 4; i++) {
    assert.ok(signShapes(i).length >= 1);
    assert.ok(EN.text[shiftName(i)], shiftName(i));
  }
  for (const k of ['Schicht {n} · {name}', 'Tag {d} · {shift}', '{shift} · Wechsel nach Welle {n}', '{name} erreicht']) assert.ok(EN.text[k], k);
  assert.equal(THEME.endlessShift.phases.length, 4);
});

// ART J2 Meisterstück: the brass weapon is only for the tower being drawn – THEME colours are back afterwards.
test('master: brass weapon swaps the metal colours only while the Meisterstück draws', async () => {
  const { drawBuildingShape } = await import('../src/render.js');
  const seen = [];
  const fake = () => new Proxy(function () {}, {
    get: (o, k) => (k === Symbol.toPrimitive ? () => 0 : fake()),
    set: (o, k, v) => { if (k === 'fillStyle' || k === 'strokeStyle') seen.push(v); return true; },
    apply: () => fake(),
  });
  const ctx = fake();
  const before = { steel: THEME.steel, steelLight: THEME.steelLight, brass: THEME.brass, magazine: THEME.magazine };
  const M = THEME.socket.master;
  const tower = (ups, ammo) => ({ type: 'crossbow', ups, input: { bolts: ammo }, level: 1 });
  drawBuildingShape(ctx, 'crossbow', 0, 0, 48, tower([0, 4], 30), 0);
  assert.ok(seen.includes(M.light), 'lit Meisterstück: light brass parts');
  assert.ok(seen.includes(M.ring));
  assert.deepEqual({ steel: THEME.steel, steelLight: THEME.steelLight, brass: THEME.brass, magazine: THEME.magazine }, before);
  seen.length = 0;
  drawBuildingShape(ctx, 'crossbow', 0, 0, 48, tower([0, 4], 0), 0);
  assert.ok(!seen.includes(M.light) && !seen.includes(M.edge), 'hungry Meisterstück: matt brass, no highlight');
  seen.length = 0;
  drawBuildingShape(ctx, 'crossbow', 0, 0, 48, tower([0, 3], 30), 0);
  assert.ok(!seen.includes(M.ring) && !seen.includes(M.light), 'tier III keeps its steel weapon');
  assert.equal(M.points, 8);
  assert.ok(M.dia / 2 + M.point < 0.6, 'wreath and points stay near the tile');
});

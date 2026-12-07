// POLISH 5 „Effekt-Details“ (QA/Art F, 04.12.): the lighthouse beam ends at the map edge, the crossbow arms snap
// after a shot, the flamer pilot flame grows while the jet runs, an acid jet leaves a puddle, the boss eye goes out last.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { THEME } from '../src/theme.js';
import { resetFx, spawnDeath, spawnAcidPool, acidPools, noteFx, drawParticles, drawScorch } from '../src/fxview.js';
import { drawBiomeLive } from '../src/biomeview.js';
import { drawTowerShot } from '../src/render.js';
import { mapIds, getMap } from '../src/sim/map.js';
import { landmarkOf } from '../src/sim/landmark.js';

const T = 48;
const X = CONFIG.anim.fx;

/** A 2D context that records arcs, clip rectangles and the fill alpha (the drawing itself does not matter here). */
function recorder() {
  const log = { arcs: [], rects: [], clip: 0, fills: [] };
  const ctx = new Proxy({ globalAlpha: 1, lineWidth: 1, fillStyle: '' }, {
    get(t, k) {
      if (k in t) return t[k];
      if (k === 'arc') return (x, y, r, a0, a1) => log.arcs.push({ x, y, r, a0, a1, fill: t.fillStyle, alpha: t.globalAlpha });
      if (k === 'rect') return (x, y, w, h) => log.rects.push([x, y, w, h]);
      if (k === 'clip') return () => { log.clip++; };
      if (k === 'fill') return () => log.fills.push({ fill: t.fillStyle, alpha: t.globalAlpha });
      if (k === 'createRadialGradient') return () => ({ addColorStop() {} });
      return () => {};
    },
    set(t, k, v) { t[k] = v; return true; },
  });
  return { ctx, log };
}

test('Leuchtturm: der Lichtkegel endet am Kartenrand', () => {
  const map = mapIds().map(getMap).find((m) => m.biome === 'coast' && landmarkOf(m)?.kind === 'lighthouse');
  assert.ok(map, 'eine Küstenkarte mit Leuchtturm');
  const { ctx, log } = recorder();
  drawBiomeLive(ctx, map, T, 0, false);
  assert.equal(log.clip, 1, 'der Kegel ist auf die Karte beschnitten');
  assert.deepEqual(log.rects[0], [0, 0, map.cols * T, map.rows * T]);
});

test('Armbrust: nach dem Schuss schnappen die Bogenarme nach vorn', () => {
  const b = { type: 'crossbow', ups: [0, 0], aim: 0, level: 1, input: { bolts: 10 } };
  const bowAt = (kick) => {
    const { ctx, log } = recorder();
    drawTowerShot(ctx, 'crossbow', 0, 0, T, b, kick);
    return log.arcs.find((a) => Math.abs(a.a0 + 1.15) < 1e-9).x; // the bow arc (−1.15 … 1.15)
  };
  const rest = bowAt(0);
  const snap = bowAt(1);
  assert.ok(Math.abs((snap - rest) / T - CONFIG.anim.crossbow.snapDx) < 1e-9, `${((snap - rest) / T).toFixed(3)} Felder`);
  assert.ok(CONFIG.anim.crossbow.snap <= 0.1, 'kurz: höchstens 100 ms');
});

test('Flammenwerfer: die Zündflamme wird während des Strahls größer', () => {
  const b = { type: 'flamer', ups: [0, 0], aim: 0, level: 1, input: { fuel: 10 } };
  const pilot = (kick) => {
    const { ctx, log } = recorder();
    drawTowerShot(ctx, 'flamer', 0, 0, T, b, kick);
    return log.arcs.filter((a) => a.fill === THEME.fire).at(-1).r / T;
  };
  assert.ok(Math.abs(pilot(1) - CONFIG.anim.flamer.jetR) < 1e-9, 'Ø 0,10 Felder im Strahl');
  assert.ok(pilot(0) < pilot(1), 'in Ruhe kleiner');
});

test('Säurewerfer: der Strahl hinterlässt eine Lache, ein Turm nur eine', () => {
  resetFx();
  const P = X.acidPool;
  spawnAcidPool(100, 100, 0, 3, T, 0);
  spawnAcidPool(100, 100, 0.05, 3, T, 0.5); // the same tower sprays again a moment later
  const pools = acidPools();
  assert.equal(pools.length, 1, 'die Lache wird erneuert, keine Spur');
  assert.ok(Math.abs(pools[0].x - (100 + 3 * P.at * T)) < 1e-9, 'vor dem Turm im Kegel');
  for (let i = 0; i < 10; i++) spawnAcidPool(i * 1000, 0, 0, 3, T, 1 + i * 0.01);
  assert.equal(acidPools().length, P.max, `höchstens ${P.max} Lachen`);
  const { ctx, log } = recorder();
  drawScorch(ctx, T, 1.2);
  assert.ok(log.fills.some((f) => f.fill === THEME.fx.acid && Math.abs(f.alpha - P.alpha) < 0.02), 'grün, 15 % deckend');
  drawScorch(ctx, T, 1.2 + P.life + 1);
  assert.equal(acidPools().length, 0, 'nach der Lebenszeit weg');
});

test('Säurewerfer: ein Säure-Strahl in state.fx startet die Lache, ein Feuerstrahl nicht', () => {
  resetFx();
  const state = { fx: [], enemies: [] };
  noteFx(state, T, 0, 1, false);
  state.fx.push({ kind: 'flame', x: 2, y: 2, a: 0, r: 3, cone: 1, acid: 0 });
  noteFx(state, T, 0.1, 1, false);
  assert.equal(acidPools().length, 0);
  state.fx.push({ kind: 'flame', x: 2, y: 2, a: 0, r: 3, cone: 1, acid: 1 });
  noteFx(state, T, 0.2, 1, false);
  assert.equal(acidPools().length, 1);
});

test('Boss: das Auge erlischt zuletzt', () => {
  resetFx();
  const boss = Object.keys(CONFIG.enemies).find((k) => CONFIG.enemies[k].boss);
  const D = X.death;
  spawnDeath(boss, 100, 100, T, 0, 1, false);
  const eye = D.eyeHold + D.eyeFade;
  assert.ok(eye > Math.max(D.life, D.gearLife, D.bossRingLife), 'länger als Teile, Zahnräder und Ring');
  assert.ok(D.eyeFade >= 0.1 && D.eyeFade <= 0.2, 'erlischt in ≈ 150 ms');
  const core = THEME.enemies[boss].core;
  const eyeArcs = (t) => {
    const { ctx, log } = recorder();
    drawParticles(ctx, T, t);
    return log.arcs.filter((a) => a.fill === core);
  };
  assert.ok(eyeArcs(0.3).some((a) => a.alpha === 1), 'leuchtet voll, während der Boss zerfällt');
  assert.ok(eyeArcs(eye - 0.01).every((a) => a.alpha < 0.2), 'am Ende fast aus');
  assert.equal(eyeArcs(eye + 0.01).length, 0, 'dann aus');
});

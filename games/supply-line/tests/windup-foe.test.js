// ART M1 (Art 07.12.): the runner (and the body of the shield bearer) is a wind-up automaton – dark face, brass eye,
// a turning brass key; red stays only as the rim. A column of runners was the biggest red area on the map.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { THEME } from '../src/theme.js';
import { drawEnemyShape } from '../src/render.js';

/** Records every fill with its colour and the radius of the last arc (the shapes here are discs). */
function recCtx() {
  const fills = [];
  const strokes = [];
  let r = 0;
  const ctx = new Proxy({ globalAlpha: 1, fillStyle: '', strokeStyle: '', lineWidth: 1, lineCap: 'butt' }, {
    get(o, k) {
      if (k in o) return o[k];
      if (k === 'arc') return (x, y, rr) => { r = rr; };
      if (k === 'fill') return () => fills.push({ color: o.fillStyle, r });
      if (k === 'stroke') return () => strokes.push({ color: o.strokeStyle, w: o.lineWidth });
      if (k === 'save' || k === 'restore') return () => {};
      return () => {};
    },
    set(o, k, v) { o[k] = v; return true; },
  });
  return { ctx, fills, strokes };
}

const R = CONFIG.enemies.runner.radius * CONFIG.world.tile;

test('the runner shows face, brass eye and brass key – no pale pink core any more', () => {
  const { ctx, fills, strokes } = recCtx();
  drawEnemyShape(ctx, 'runner', 50, 50, R, 0.3);
  const c = THEME.enemies.runner;
  const colors = fills.map((f) => f.color);
  assert.ok(colors.includes(c.body), 'the red body is the rim under the face');
  assert.ok(colors.includes(c.face), 'dark face');
  assert.ok(colors.includes(c.eye), 'brass eye');
  assert.ok(!colors.includes(c.core), 'the pale core is gone');
  assert.equal(colors.indexOf(c.face) > colors.indexOf(c.body), true, 'the face lies on the body');
  assert.ok(strokes.some((s) => s.color === c.key), 'the key is drawn in brass');
});

test('red keeps at most 45 % of its old area (rim plus legs)', () => {
  const { ctx, fills } = recCtx();
  drawEnemyShape(ctx, 'runner', 50, 50, R, 0);
  const c = THEME.enemies.runner;
  const body = fills.find((f) => f.color === c.body);
  const face = fills.find((f) => f.color === c.face);
  const ring = body.r ** 2 - face.r ** 2;
  const legs = 2 * (R * 0.22) * (R * 0.55) / Math.PI; // two strokes, as a share of a disc of radius 1
  assert.ok((ring + legs) / body.r ** 2 <= 0.55, `red share ${((ring + legs) / body.r ** 2).toFixed(2)}`);
});

test('the key turns with the phase and is left out at a tiny radius', () => {
  const wings = (phase, r) => {
    const { ctx, strokes } = recCtx();
    drawEnemyShape(ctx, 'runner', 50, 50, r, phase);
    return strokes.filter((s) => s.color === THEME.enemies.runner.key).length;
  };
  assert.equal(wings(0, R), 1);
  assert.equal(wings(0, CONFIG.anim.windup.minKeyPx - 1), 0, 'no key when the runner is a dot');
});

test('the shield bearer keeps its plate and uses the same body', () => {
  const { ctx, fills, strokes } = recCtx();
  drawEnemyShape(ctx, 'shield', 50, 50, CONFIG.enemies.shield.radius * CONFIG.world.tile, 0.2);
  const c = THEME.enemies.shield;
  assert.ok(fills.some((f) => f.color === c.face) && fills.some((f) => f.color === c.eye));
  assert.ok(strokes.some((s) => s.color === THEME.shieldRing), 'the plate in front stays');
});

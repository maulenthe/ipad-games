// ART V (Art 09.12.): „Messing gehört dem Spieler“ – the flyer is a sail (canvas cloth, red leading edge, dark spine),
// a tumbling flyer has grey cloth and a blinking edge, the air route is red. No flyer colour is close to the network brass.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { THEME } from '../src/theme.js';
import { drawEnemyShape, setEnemyLook } from '../src/enemyview.js';

/** Records every fill and stroke with its colour and alpha. */
function recCtx() {
  const fills = [];
  const strokes = [];
  const ctx = new Proxy({ globalAlpha: 1, fillStyle: '', strokeStyle: '', lineWidth: 1.5 }, {
    get(o, k) {
      if (k in o) return o[k];
      if (k === 'fill') return () => fills.push({ color: o.fillStyle, a: o.globalAlpha });
      if (k === 'stroke') return () => strokes.push({ color: o.strokeStyle, a: o.globalAlpha, w: o.lineWidth });
      if (k === 'save') return () => { o.stack = [...(o.stack ?? []), { a: o.globalAlpha, w: o.lineWidth, s: o.strokeStyle }]; };
      if (k === 'restore') return () => { const t = o.stack.pop(); o.globalAlpha = t.a; o.lineWidth = t.w; o.strokeStyle = t.s; };
      return () => {};
    },
    set(o, k, v) { o[k] = v; return true; },
  });
  return { ctx, fills, strokes };
}

const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const dist = (a, b) => Math.hypot(...hex(a).map((v, i) => v - hex(b)[i]));
const R = CONFIG.enemies.flyer.radius * CONFIG.world.tile;
const F = THEME.enemies.flyer;

test('the flyer is canvas with one red edge and a dark spine – no brass core', () => {
  const { ctx, fills, strokes } = recCtx();
  drawEnemyShape(ctx, 'flyer', 50, 50, R, 0.1);
  assert.ok(fills.some((f) => f.color === F.body), 'canvas cloth');
  assert.equal(strokes.filter((s) => s.color === F.edge).length, 1, 'exactly one red element');
  assert.ok(strokes.find((s) => s.color === F.edge).w > 1.5, 'the edge is wider than the contour');
  assert.ok(strokes.some((s) => s.color === F.spine), 'dark spine');
  for (const c of [...fills, ...strokes].map((x) => x.color).filter((c) => /^#[0-9a-f]{6}$/i.test(c))) {
    assert.ok(dist(c, THEME.brass) >= 40, `${c} is too close to the network brass`);
  }
});

test('a tumbling flyer has grey cloth and its edge blinks', () => {
  const edgeAlpha = (phase) => {
    const { ctx, fills, strokes } = recCtx();
    setEnemyLook({ tumble: true });
    drawEnemyShape(ctx, 'flyer', 50, 50, R, phase);
    setEnemyLook({ tumble: false });
    assert.ok(fills.some((f) => f.color === F.singed), 'grey cloth');
    assert.ok(!fills.some((f) => f.color === F.body));
    return strokes.find((s) => s.color === F.edge).a;
  };
  assert.equal(edgeAlpha(F.blink * 0.5), 1);
  assert.equal(edgeAlpha(F.blink * 1.5), F.blinkLow);
  const { ctx, fills } = recCtx(); // the look is reset for the next flyer
  drawEnemyShape(ctx, 'flyer', 50, 50, R, 0);
  assert.ok(fills.some((f) => f.color === F.body));
});

test('the air route is red, not brass', () => {
  assert.ok(dist(THEME.airway.line, THEME.brass) >= 40);
  assert.ok(dist(THEME.airway.glyph, THEME.brass) >= 40);
});

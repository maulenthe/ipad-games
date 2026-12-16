// D3 Leistung, Scheibe 3 (16.12.): the still part of a common enemy body is a stamp (enemyview.js, stamp.js) – one
// drawImage per enemy instead of 3–7 vector calls; legs, key, wings and propeller stay vectors. Here with a fake
// document: what goes into the bitmap, what stays on the map, and that the bitmap holds the whole still part.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { THEME } from '../src/theme.js';
import { beginStamps, stampsOn, stampCount } from '../src/stamp.js';
import { drawEnemyShape, setEnemyLook } from '../src/enemyview.js';

/** Recording 2D context: fills, strokes, images and every drawn point (x, y with its reach). */
function recCtx() {
  const log = { fills: [], strokes: [], images: 0, pts: [], tf: null };
  const pt = (x, y, rx = 0, ry = rx) => log.pts.push([x - rx, y - ry], [x + rx, y + ry]);
  const o = { globalAlpha: 1, fillStyle: '', strokeStyle: '', lineWidth: 1, lineCap: 'butt' };
  const fns = {
    fill: () => log.fills.push(o.fillStyle),
    stroke: () => log.strokes.push(o.strokeStyle),
    drawImage: () => { log.images++; },
    setTransform: (a, b, c, d, e, f) => { log.tf ??= [a, e, f]; },
    moveTo: (x, y) => pt(x, y, o.lineWidth / 2), lineTo: (x, y) => pt(x, y, o.lineWidth / 2),
    quadraticCurveTo: (cx, cy, x, y) => { pt(cx, cy); pt(x, y, o.lineWidth / 2); },
    arc: (x, y, r) => pt(x, y, r + o.lineWidth / 2), ellipse: (x, y, rx, ry) => pt(x, y, rx + o.lineWidth / 2, ry + o.lineWidth / 2),
    fillRect: (x, y, w, h) => { pt(x, y); pt(x + w, y + h); },
  };
  const ctx = new Proxy(o, { get: (t, k) => (k in fns ? fns[k] : k in t ? t[k] : () => {}), set: (t, k, v) => { t[k] = v; return true; } });
  return { ctx, log };
}

const bitmaps = [];
globalThis.document = { createElement: () => {
  const c = { width: 0, height: 0, rec: recCtx() };
  c.getContext = () => c.rec.ctx;
  bitmaps.push(c);
  return c;
} };

const S = 2;
function stampFrame() { // two frames at the same scale: stamps are ready (stamp.js stampScale)
  beginStamps(S, 0, 0);
  beginStamps(S, 0, 0);
  stampsOn(true);
}
const DAY_AIR = { outline: '#2a2f2c', outlineW: 1.5, shadow: [0.25, 0.25], shadowA: 0.35 }; // a day plate's flyer look (theme.js biome.air)
const R = (type) => CONFIG.enemies[type].radius * CONFIG.world.tile;

test('a runner: the head is one stamp, legs and key stay vectors; the next runner reuses the stamp', () => {
  stampFrame();
  const n0 = stampCount();
  const { ctx, log } = recCtx();
  drawEnemyShape(ctx, 'runner', 100, 100, R('runner'), 0.3);
  drawEnemyShape(ctx, 'runner', 140, 100, R('runner'), 0.7);
  stampsOn(false);
  assert.equal(log.images, 2, 'one image per runner');
  assert.equal(stampCount(), n0 + 1, 'one stamp for both');
  const C = THEME.enemies.runner;
  assert.ok(log.strokes.includes(C.body), 'legs on the map');
  assert.ok(log.strokes.includes(C.key), 'key on the map');
  assert.ok(!log.fills.includes(C.face), 'the face is in the stamp, not drawn again');
  assert.ok(bitmaps.at(-1).rec.log.fills.includes(C.face), 'the face is in the stamp');
});

test('every stamped body lies fully inside its bitmap (no cut edge)', () => {
  for (const [type, air] of [['runner'], ['shield'], ['swarm'], ['beetle'], ['healer'], ['flyer'], ['flyer', 'day']]) {
    setEnemyLook({ air: air ? DAY_AIR : null });
    stampFrame();
    const before = bitmaps.length;
    drawEnemyShape(recCtx().ctx, type, 0, 0, R(type) * 1.13, 0); // an odd size: a new stamp
    stampsOn(false);
    setEnemyLook({ air: null });
    assert.equal(bitmaps.length, before + 1, `${type}: a new stamp`);
    const b = bitmaps.at(-1);
    const { tf, pts } = b.rec.log;
    const pad = CONFIG.perf.stampPad;
    const x0 = (pad - tf[1]) / tf[0];
    const y0 = (pad - tf[2]) / tf[0];
    const w = (b.width - 2 * pad) / tf[0];
    const h = (b.height - 2 * pad) / tf[0];
    assert.ok(pts.length > 4, `${type}: drawn`);
    for (const [x, y] of pts) assert.ok(x >= x0 - 1e-6 && x <= x0 + w + 1e-6 && y >= y0 - 1e-6 && y <= y0 + h + 1e-6, `${type} ${air ?? ''}: (${x.toFixed(1)}, ${y.toFixed(1)}) outside the stamp`);
  }
});

test('stamps stay off for icons and a tumbling flyer: vectors as before', () => {
  stampsOn(false);
  const { ctx, log } = recCtx();
  drawEnemyShape(ctx, 'runner', 50, 50, R('runner'), 0.3);
  assert.equal(log.images, 0);
  assert.ok(log.fills.includes(THEME.enemies.runner.face));
  stampFrame();
  setEnemyLook({ tumble: true });
  const t = recCtx();
  drawEnemyShape(t.ctx, 'flyer', 50, 50, R('flyer'), 0.3);
  setEnemyLook({ tumble: false });
  stampsOn(false);
  assert.equal(t.log.images, 0, 'a singed flyer blinks: no stamp');
  assert.ok(t.log.fills.includes(THEME.enemies.flyer.singed));
});

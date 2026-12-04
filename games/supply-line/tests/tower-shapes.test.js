// Art 2026-12-02 (Eisenkessel, Welle 10, 1180 × 820): on the map the crossbow looked like „Ø“ (a stock through the
// whole round base) and the mortar like a battery (a long barrel with white bands). Each tower type must read by
// its shape in 1 s, even at 48 px: crossbow = wide bow with a short stock from the centre, mortar = a short, fat
// tube seen from above (copper ring with a dark hole).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { drawBuildingShape } from '../src/render.js';
import { mergeTokens } from '../src/marks.js';
import { CONFIG } from '../src/config.js';
import { THEME } from '../src/theme.js';

/** Records stroked line segments (with their colour) and filled circles in the tower's local frame. */
function recorder() {
  const segs = [];
  const holes = [];
  let path = [];
  let lastArc = null;
  const t = { globalAlpha: 1, lineWidth: 1, strokeStyle: '', fillStyle: '' };
  const ctx = new Proxy(t, {
    get(o, k) {
      if (k in o) return o[k];
      if (k === 'beginPath') return () => { path = []; lastArc = null; };
      if (k === 'moveTo' || k === 'lineTo') return (x, y) => path.push([k, x, y]);
      if (k === 'arc') return (x, y, r) => { lastArc = { x, y, r }; };
      if (k === 'stroke') return () => {
        for (let i = 1; i < path.length; i++) if (path[i][0] === 'lineTo') segs.push({ c: o.strokeStyle, a: path[i - 1], b: path[i] });
      };
      if (k === 'fill') return () => { if (lastArc && o.fillStyle === THEME.ink) holes.push(lastArc); };
      return () => {};
    },
    set(o, k, v) { o[k] = v; return true; },
  });
  return { ctx, segs, holes };
}

const S = 48;

test('Armbrust auf der Karte: Schaft nur von der Mitte nach vorn, höchstens 0,5 Felder, länger mit Pfad A (ART D2)', () => {
  const reach = (ups) => {
    const { ctx, segs } = recorder();
    drawBuildingShape(ctx, 'crossbow', 0, 0, S, { ups, aim: 0.4 });
    const brass = segs.filter((g) => g.c === THEME.brass);
    assert.ok(brass.length >= 1, 'Schaft fehlt');
    for (const g of brass) {
      assert.ok(Math.min(g.a[1], g.b[1]) >= -0.01, `Schaft beginnt hinter der Mitte bei ${g.a[1]}`);
      assert.ok(Math.max(g.a[1], g.b[1]) <= 0.5 * S + 1e-9, `Schaft ${Math.max(g.a[1], g.b[1]) / S} Felder (Stufe ${ups})`);
    }
    return Math.max(...brass.map((g) => Math.max(g.a[1], g.b[1])));
  };
  for (const ups of [[0, 0], [2, 1], [3, 3], [0, 3]]) reach(ups);
  assert.ok(reach([0, 0]) < reach([1, 0]) && reach([1, 0]) < reach([3, 0]), 'Pfad A verlängert den Schaft');
  for (const v of CONFIG.anim.crossbowStock) assert.ok(v + 0.05 <= 0.5, 'Schaft mit runder Kappe bleibt in 0,5 Feldern');
});

test('Mörser auf der Karte: dunkles Loch, Mündung höchstens 0,15 Felder zum Ziel', () => {
  for (const ups of [[0, 0], [3, 0], [1, 3]]) {
    const { ctx, holes } = recorder();
    drawBuildingShape(ctx, 'mortar', 0, 0, S, { ups, aim: 1.1 });
    assert.ok(holes.length >= 1, 'kein Loch');
    for (const h of holes) {
      assert.ok(h.x <= 0.15 * S + 1e-9, `Mündung ${h.x / S} Felder`);
      if (ups[1] < 3) assert.ok(h.r >= 0.14 * S - 1e-9, `Loch ${h.r / S}`);
    }
  }
});

test('Träger-Marken: übereinander liegende Marken werden eine Marke mit Zahl', () => {
  const xs = new Float32Array([10, 11, 10.5, 60, 200]);
  const ys = new Float32Array([10, 10, 11, 10, 200]);
  const n = new Uint16Array(5);
  mergeTokens(xs, ys, 5, 16, n);
  assert.deepEqual([...n], [3, 0, 0, 1, 1]);
  assert.equal(n.reduce((a, b) => a + b, 0), 5, 'jede Marke zählt genau einmal');
});

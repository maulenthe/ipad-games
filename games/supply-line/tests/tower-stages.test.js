// ART D1/D2 (Art 04.12.): „Alle Armbrüste sehen gleich aus, ob 0/0 oder II/II.“ The socket shows the stage (highest
// path), the weapon shows the path. Checked with a recording canvas: what is filled in which colour.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { drawBuildingShape } from '../src/render.js';
import { THEME } from '../src/theme.js';

/** Records every fill and stroke: { kind, style, alpha }. */
function record(type, ups, extra = {}) {
  const ops = [];
  const t = { globalAlpha: 1, lineWidth: 1, strokeStyle: '', fillStyle: '', lineCap: 'butt' };
  const ctx = new Proxy(t, {
    get(o, k) {
      if (k in o) return o[k];
      if (k === 'fill') return () => ops.push({ kind: 'fill', style: o.fillStyle, alpha: o.globalAlpha });
      if (k === 'stroke') return () => ops.push({ kind: 'stroke', style: o.strokeStyle, alpha: o.globalAlpha });
      if (k === 'fillRect') return () => ops.push({ kind: 'fill', style: o.fillStyle, alpha: o.globalAlpha });
      return () => {};
    },
    set(o, k, v) { o[k] = v; return true; },
  });
  drawBuildingShape(ctx, type, 0, 0, 48, { ups, aim: 0.3, shots: 0, ...extra });
  return ops;
}
const has = (ops, kind, style) => ops.some((o) => o.kind === kind && o.style === style);
const S = THEME.socket;
const lamp = THEME.biomes.coal.light.glow;

test('D1: the socket shows the stage of every tower (0 plate, I ring, II gear, III gear + lamp)', () => {
  for (const type of ['crossbow', 'mortar', 'flamer', 'tesla']) {
    const s0 = record(type, [0, 0]);
    assert.ok(has(s0, 'fill', S.plate), `${type} 0: plate`);
    assert.ok(!has(s0, 'fill', S.gearPlate), `${type} 0: no gear`);
    assert.ok(!has(s0, 'fill', lamp), `${type} 0: no lamp`);
    for (const ups of [[1, 0], [0, 1]]) {
      const s1 = record(type, ups);
      assert.ok(has(s1, 'fill', S.plate) && has(s1, 'stroke', THEME.brass), `${type} ${ups}: plate with brass ring`);
      assert.ok(!has(s1, 'fill', S.gearPlate), `${type} ${ups}: no gear yet`);
    }
    for (const ups of [[2, 0], [1, 2]]) {
      const s2 = record(type, ups);
      assert.ok(has(s2, 'fill', S.gearPlate), `${type} ${ups}: gear`);
      assert.ok(!has(s2, 'fill', lamp), `${type} ${ups}: no lamp before III`);
    }
    for (const ups of [[3, 0], [0, 3], [3, 2]]) assert.ok(has(record(type, ups), 'fill', lamp), `${type} ${ups}: signal lamp`);
  }
});

test('D2 crossbow: path A shows copper wedge (II) and brass scope (III), path B magazine, fan and drum', () => {
  const base = record('crossbow', [0, 0]);
  assert.ok(!has(base, 'fill', THEME.copper), '0/0: steel bolt tip');
  assert.ok(!has(base, 'fill', THEME.magazine), '0/0: no magazine');
  assert.ok(has(record('crossbow', [2, 0]), 'fill', THEME.copper), 'A II: copper wedge');
  const a3 = record('crossbow', [3, 0]).filter((o) => o.kind === 'fill' && o.style === THEME.brass).length;
  const a2 = record('crossbow', [2, 0]).filter((o) => o.kind === 'fill' && o.style === THEME.brass).length;
  assert.ok(a3 > a2, 'A III: brass scope');
  assert.ok(has(record('crossbow', [0, 1]), 'fill', THEME.magazine), 'B I: magazine');
  const fan = (ups) => record('crossbow', ups).filter((o) => o.kind === 'stroke' && o.style === THEME.steelLight).length;
  assert.equal(fan([0, 1]), 0, 'B I: one bolt');
  assert.equal(fan([0, 2]), 2, 'B II: three bolts in a fan');
  // B III: a drum with 6 chambers (brass dots) instead of the box.
  const drum = record('crossbow', [0, 3]).filter((o) => o.kind === 'fill' && o.style === THEME.brass).length;
  assert.ok(drum >= 6, `B III: drum chambers (${drum})`);
  // Paths combine: A II + B I shows the wedge and the magazine.
  const both = record('crossbow', [2, 1]);
  assert.ok(has(both, 'fill', THEME.copper) && has(both, 'fill', THEME.magazine));
});

test('D2 mortar: brass bands (A II) and muzzle rim (A III); smoke kettle (B I), brass mines (B II), twin (B III)', () => {
  const brassStrokes = (ups) => record('mortar', ups).filter((o) => o.kind === 'stroke' && o.style === THEME.brass).length;
  assert.ok(brassStrokes([2, 0]) > brassStrokes([1, 0]), 'A II: bands');
  assert.ok(brassStrokes([3, 0]) > brassStrokes([2, 0]), 'A III: muzzle rim');
  assert.ok(!has(record('mortar', [0, 0]), 'fill', THEME.magazine));
  assert.ok(has(record('mortar', [0, 1]), 'fill', THEME.magazine), 'B I: kettle');
  const brassFills = (ups) => record('mortar', ups).filter((o) => o.kind === 'fill' && o.style === THEME.brass).length;
  assert.equal(brassFills([2, 2]) - brassFills([2, 1]), 3, 'B II: three mines (same socket stage)');
});

test('D2 flamer: tank grows and doubles (A), gauge, long brass tip and double nozzle (B)', () => {
  const tanks = (ups) => record('flamer', ups).filter((o) => o.kind === 'fill' && o.style === THEME.buildings.tank).length;
  assert.equal(tanks([1, 0]), 1);
  assert.equal(tanks([2, 0]), 2, 'A II: second tank');
  assert.ok(has(record('flamer', [3, 0], { status: 'ok' }), 'fill', THEME.fireCore), 'A III: white-hot pilot flame');
  const glow = (status) => record('flamer', [3, 0], { status }).filter((o) => o.kind === 'fill' && o.style === THEME.fire).length;
  assert.ok(glow('ok') > glow('noAmmo'), 'A III: tanks glow only with fuel');
  assert.ok(!has(record('flamer', [0, 0]), 'fill', THEME.steam));
  assert.ok(has(record('flamer', [0, 1]), 'fill', THEME.steam), 'B I: gauge');
  const nozzles = (ups) => record('flamer', ups).filter((o) => o.kind === 'fill' && o.style === THEME.steelLight).length;
  assert.equal(nozzles([0, 3]), 2 * nozzles([0, 2]), 'B III: double nozzle');
});

test('D2 tesla: side spheres (A II/III), iron capacitor ring (B I) and fork (B II)', () => {
  const brass = (ups) => record('tesla', ups).filter((o) => o.kind === 'fill' && o.style === THEME.brass).length;
  assert.equal(brass([2, 2]) - brass([1, 2]), 2, 'A II: two side spheres (same socket stage)');
  assert.equal(brass([3, 3]) - brass([1, 3]), 3, 'A III: three side spheres');
  const iron = (ups) => record('tesla', ups).filter((o) => o.kind === 'stroke' && o.style === THEME.goods.iron).length;
  assert.equal(iron([0, 0]), 0);
  assert.equal(iron([0, 1]), 1, 'B I: ring');
  assert.equal(iron([0, 2]), 2, 'B II: ring and fork');
});

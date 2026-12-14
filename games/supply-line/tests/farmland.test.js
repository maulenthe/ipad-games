// ART AC „Kohlerevier bei Tag“ (Art 14.12.): fields with hedges and one spoil tip on the chapter I maps by day.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { biomeOf } from '../src/theme.js';
import { getMap, TERRAIN } from '../src/sim/map.js';
import { fieldPlots, tipSpots, tipCover } from '../src/farmview.js';
import { sceneryOf } from '../src/sceneryview.js';

const D = biomeOf('day');
const F = D.fields;
const chapterOne = CONFIG.dayPlate.filter((id) => getMap(id).look === 'day');
const RES = [TERRAIN.forest, TERRAIN.ore, TERRAIN.coal, TERRAIN.oil, TERRAIN.copper];

/** CIE L* of a hex colour. */
const lstar = (hex) => {
  const lin = (v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  const n = parseInt(hex.slice(1), 16);
  const Y = 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
  return Y > 216 / 24389 ? 116 * Math.cbrt(Y) - 16 : (24389 / 27) * Y;
};

/** Chebyshev distance from the rectangle to the nearest tile of a kind in `kinds` (Infinity if none). */
function distTo(map, p, kinds) {
  let best = Infinity;
  for (let r = 0; r < map.rows; r++) {
    for (let c = 0; c < map.cols; c++) {
      if (!kinds.includes(map.terrainAt(c, r))) continue;
      const dx = Math.max(p.col - c, 0, c - (p.col + p.w - 1));
      const dy = Math.max(p.row - r, 0, r - (p.row + p.h - 1));
      best = Math.min(best, Math.max(dx, dy));
    }
  }
  return best;
}

test('AC1 field colours: within ±5 L* of the ground, furrows ≤ 0.15, only chapter I by day', () => {
  for (const t of F.tones) assert.ok(Math.abs(lstar(t.color) - lstar(D.ground)) <= 5, `${t.color} ±5 L*`);
  assert.ok(Number(F.furrow.color.match(/[\d.]+\)$/)[0].slice(0, -1)) <= 0.15, 'furrows ≤ 0.15');
  assert.equal(F.tones.find((t) => t.color === '#9aac68').furrows, false, 'no furrows on clover');
  for (const b of ['coal', 'mountainDay', 'coastDay', 'winterDay', 'winter']) assert.ok(!biomeOf(b).fields && !biomeOf(b).tip, b);
  assert.ok(!D.feature, 'still no flat heaps by day (Q2)');
});

test('AC1 fields keep their distance and stay small (every chapter I map by day)', () => {
  assert.ok(chapterOne.length >= 5);
  for (const id of chapterOne) {
    const map = getMap(id);
    const tips = tipSpots(map, D.tip);
    const plots = fieldPlots(map, F, tips);
    assert.ok(plots.length >= 2 && plots.length <= (F.limit[id] ?? F.max), `${id}: ${plots.length} fields`);
    let ground = 0;
    for (let r = 0; r < map.rows; r++) for (let c = 0; c < map.cols; c++) if (map.terrainAt(c, r) === TERRAIN.ground) ground++;
    let area = 0;
    const pieces = new Set(sceneryOf(map).map((p) => `${p.col},${p.row}`));
    for (const p of plots) {
      const [a, b] = [Math.max(p.w, p.h), Math.min(p.w, p.h)];
      assert.ok(a >= 3 && a <= 6 && b >= 2 && b <= 4, `${id}: size ${p.w}×${p.h}`);
      for (let r = p.row; r < p.row + p.h; r++) {
        for (let c = p.col; c < p.col + p.w; c++) {
          assert.equal(map.terrainAt(c, r), TERRAIN.ground, `${id}: ground only`);
          assert.ok(!pieces.has(`${c},${r}`), `${id}: no scenery piece on a field`);
        }
      }
      assert.ok(distTo(map, p, [TERRAIN.path, TERRAIN.bridge, TERRAIN.water, ...RES]) >= 2, `${id}: 2 tiles from path, water, resources`);
      const hq = { col: map.hq.col, row: map.hq.row, w: 2, h: 2 };
      const dHq = Math.max(Math.max(hq.col - (p.col + p.w - 1), 0, p.col - (hq.col + 1)), Math.max(hq.row - (p.row + p.h - 1), 0, p.row - (hq.row + 1)));
      assert.ok(dHq >= 4, `${id}: 4 tiles from the HQ`);
      for (const t of tips) assert.ok(Math.max(Math.abs(t.col - Math.min(Math.max(t.col, p.col), p.col + p.w - 1)), Math.abs(t.row - Math.min(Math.max(t.row, p.row), p.row + p.h - 1))) > F.tipGap, `${id}: off the tip`);
      // hedge sides: the edge tiles are ≥ 3 tiles from the path (bushes on the rim ≥ 2 tiles)
      for (const s of p.hedges) {
        const e = s === 0 ? { col: p.col, row: p.row, w: p.w, h: 1 } : s === 1 ? { col: p.col + p.w - 1, row: p.row, w: 1, h: p.h }
          : s === 2 ? { col: p.col, row: p.row + p.h - 1, w: p.w, h: 1 } : { col: p.col, row: p.row, w: 1, h: p.h };
        assert.ok(distTo(map, e, [TERRAIN.path, TERRAIN.bridge]) > F.hedgeGap, `${id}: hedge ${s} off the path`);
      }
      area += p.w * p.h;
    }
    assert.ok(area <= F.share * ground, `${id}: ≤ 35 % of the ground`);
    for (let i = 0; i < plots.length; i++) {
      for (let j = i + 1; j < plots.length; j++) {
        const [p, o] = [plots[i], plots[j]];
        const apart = p.col >= o.col + o.w + 1 || o.col >= p.col + p.w + 1 || p.row >= o.row + o.h + 1 || o.row >= p.row + p.h + 1;
        assert.ok(apart, `${id}: fields never touch`);
      }
    }
    assert.deepEqual(fieldPlots(map, F, tips), plots, 'stable');
  }
});

test('AC Kohlental: 6 fields at most, ≥ 3 with hedges, one spoil tip near the HQ', () => {
  const map = getMap('kohlental');
  const tips = tipSpots(map, D.tip);
  assert.equal(tips.length, 1);
  const plots = fieldPlots(map, F, tips);
  assert.ok(plots.length <= 6);
  assert.ok(plots.filter((p) => p.hedges.length).length >= 3, 'three fields with hedges');
  const t = tips[0];
  assert.ok(Math.hypot(t.col - map.hq.col, t.row - map.hq.row) <= 8, 'in the first picture (near the HQ)');
});

test('AC3 spoil tips: ≤ 2 per map, off path, coal and ore, outside the HQ ring, hidden under a building', () => {
  for (const id of chapterOne) {
    const map = getMap(id);
    const tips = tipSpots(map, D.tip);
    assert.ok(tips.length >= 1 && tips.length <= (D.tip.limit[id] ?? D.tip.max), `${id}: ${tips.length} tips`);
    for (const t of tips) {
      const one = { col: t.col, row: t.row, w: 1, h: 1 };
      assert.ok(distTo(map, one, [TERRAIN.path, TERRAIN.bridge]) >= 2, `${id}: 2 tiles from the path`);
      assert.ok(distTo(map, one, [TERRAIN.coal, TERRAIN.ore]) > 4, `${id}: never ≤ 4 tiles at coal or ore`);
      assert.ok(distTo(map, { col: t.col - 1, row: t.row - 1, w: 3, h: 3 }, [TERRAIN.ground]) === 0);
      for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) assert.equal(map.terrainAt(t.col + dc, t.row + dr), TERRAIN.ground, `${id}: on ground`);
      const dHq = Math.max(Math.max(map.hq.col - t.col, 0, t.col - map.hq.col - 1), Math.max(map.hq.row - t.row, 0, t.row - map.hq.row - 1));
      assert.ok(dHq > D.tip.hqFree, `${id}: outside the HQ ring`);
    }
    for (let i = 1; i < tips.length; i++) assert.ok(Math.max(Math.abs(tips[i].col - tips[0].col), Math.abs(tips[i].row - tips[0].row)) >= D.tip.apart);
  }
  const map = getMap('kohlental');
  const [t] = tipSpots(map, D.tip);
  const size = () => 1;
  assert.equal(tipCover(map, D.tip, [], size), '');
  assert.equal(tipCover(map, D.tip, [{ type: 'tower', col: t.col + 1, row: t.row + 1 }], size), '0,', 'a building on the foot hides it');
  assert.equal(tipCover(map, D.tip, [{ type: 'tower', col: t.col + 2, row: t.row }], size), '', 'next to it stays');
  assert.equal(tipCover(getMap('kohlental'), undefined, [], size), '', 'no tips without the day plate');
});

test('AD3 hedges: a field ≥ 4 tiles wide with a free row and column side gets an L, a narrow field one hedge', () => {
  let ls = 0;
  for (const id of chapterOne) {
    const map = getMap(id);
    for (const p of fieldPlots(map, F, tipSpots(map, D.tip))) {
      assert.ok(p.hedges.length <= 2, `${id}: ≤ 2 hedge sides`);
      if (p.hedges.length === 2) {
        assert.ok(p.w >= F.hedge.lMin, `${id}: an L only from ${F.hedge.lMin} tiles wide`);
        assert.deepEqual(p.hedges.map((s) => s % 2).sort(), [0, 1], `${id}: one row and one column side`);
        ls++;
      } else if (p.w < F.hedge.lMin) assert.ok(p.hedges.length <= 1, `${id}: a narrow field has one hedge`);
    }
  }
  assert.ok(ls >= 2, `${ls} hedges as an L`);
  assert.ok(F.hedge.gap[0] >= 0.18 && F.hedge.gap[1] <= 0.26 && F.hedge.size[0] === 0.14 && F.hedge.size[1] === 0.24);
});

test('AD3 spoil tip: light : shade flank ≥ 2 : 1, peak to the top left, darker than the meadow', () => {
  const T = D.tip;
  const lum = (hex) => {
    const lin = (v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
    const n = parseInt(hex.slice(1), 16);
    return 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
  };
  assert.ok((lum(T.light) + 0.05) / (lum(T.shade) + 0.05) >= 2, 'light : shade ≥ 2 : 1');
  assert.ok(lstar(T.light) < lstar(D.ground), 'the tip stays below the meadow');
  assert.deepEqual(T.peak, [-0.22, -0.22]);
  assert.ok(T.drop >= 0.35, 'the highest thing casts the longest shadow');
});

// NK-138: the keep yard grows with the keep (render-only layout rules).
import test from 'node:test';
import assert from 'node:assert/strict';
import { THEME } from '../src/theme.js';
import { courtSurface, rimFactor, yardBanners } from '../src/keep-yard.js';

const K = THEME.keep;
const yard = (stage) => [K.yard[stage], K.yard[stage] * 0.6, 18];

test('the yard surface grows with the keep: earth, gravel, cobbles, flagstones', () => {
  assert.deepEqual([0, 1, 2, 3, 4].map(courtSurface), ['earth', 'earth', 'gravel', 'cobbles', 'flagstones']);
});

test('earth has a ragged edge, a paved court is almost round', () => {
  const spread = (stage) => {
    let lo = Infinity; let hi = -Infinity;
    for (let a = 0; a < Math.PI * 2; a += 0.05) { const f = rimFactor(stage, a); lo = Math.min(lo, f); hi = Math.max(hi, f); }
    return hi - lo;
  };
  assert.ok(spread(0) > 2 * spread(4), 'earth edge wobbles more than flagstones');
  for (const stage of [0, 1, 2, 3, 4]) assert.ok(spread(stage) <= 2 * K.court.wobble[stage] + 1e-9);
});

test('every keep stage raises more banners on the rim, none in front of the door', () => {
  const counts = [0, 1, 2, 3, 4].map((stage) => yardBanners(stage, ...yard(stage)).length);
  assert.deepEqual(counts, K.court.banners);
  for (let i = 1; i < counts.length; i++) assert.ok(counts[i] > counts[i - 1], `stage ${i} adds banners`);
  for (const stage of [1, 2, 3, 4]) {
    const [rx, ry, cy] = yard(stage);
    for (const b of yardBanners(stage, rx, ry, cy)) {
      const r = Math.hypot(b.x / rx, (b.y - cy) / ry);
      assert.ok(Math.abs(r - 1) <= K.court.wobble[stage] + 1e-9, 'the banner stands on the rim');
      assert.equal(b.front, b.y >= cy, 'banners before the yard centre are drawn after the keep');
      const a = Math.atan2(b.y - cy, b.x);
      assert.ok(Math.abs(a - Math.PI / 2) > 0.25 * Math.PI || b.y < cy, 'the door in front stays free');
    }
  }
});

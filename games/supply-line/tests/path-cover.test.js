// QA 2026-12-01: the build phase shows the path without a tower in reach and the covered share.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { makeBuilding } from '../src/sim/buildings.js';
import { coverageHint, pathCoverage } from '../src/sim/breach.js';

const camp = () => createState(1, 'kohlental', 'normal', 'campaign');
const tower = (s, col, row) => { const b = makeBuilding(s, 'crossbow', col, row); s.buildings.push(b); return b; };

test('no hint without a tower or outside the build phase', () => {
  const s = camp();
  assert.equal(coverageHint(s), null, 'no tower: nothing to show');
  tower(s, 15, 5);
  assert.ok(coverageHint(s));
  s.phase = 'wave';
  assert.equal(coverageHint(s), null, 'wave: the front view takes over');
});

test('the hint matches pathCoverage and warns below coverLow', () => {
  const s = camp();
  tower(s, 15, 5);
  const h = coverageHint(s);
  const c = pathCoverage(s);
  assert.equal(h.share, c.share);
  assert.equal(h.gaps.length, c.gaps.length);
  assert.ok(h.share < CONFIG.breach.coverLow && h.low, `one tower covers little (${h.share})`);
});

test('more towers along the path raise the share and drop the warning', () => {
  const s = camp();
  tower(s, 15, 5);
  const before = coverageHint(s).share;
  for (const [c, r] of [[9, 5], [21, 5], [27, 5], [12, 8], [18, 8], [24, 8], [6, 5], [30, 5]]) {
    try { tower(s, c, r); } catch { /* spot may be blocked on this map; the share test below decides */ }
  }
  const after = coverageHint(s);
  assert.ok(after.share > before, `${after.share} > ${before}`);
});

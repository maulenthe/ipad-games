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

test('the hint shows the time in reach on the weakest route and warns below coverLowSeconds', () => {
  const s = camp();
  tower(s, 15, 5);
  const h = coverageHint(s);
  const c = pathCoverage(s);
  assert.equal(h.seconds, c.inReach);
  assert.ok(h.seconds < CONFIG.breach.coverLowSeconds && h.low, `one tower covers little (${h.seconds} s)`);
  assert.equal(h.gaps.length, c.gaps.length, 'low: the red dashes show every gap');
});

test('more towers along the path raise the time in reach and drop the warning and the red dashes', () => {
  const s = camp();
  tower(s, 15, 5);
  const before = coverageHint(s).seconds;
  for (const [c, r] of [[9, 5], [21, 5], [12, 8]]) tower(s, c, r);
  const after = coverageHint(s);
  assert.ok(after.seconds > before, `${after.seconds} > ${before}`);
  assert.equal(after.low, false);
  assert.deepEqual(after.gaps, [], 'enough reach: no red dashes');
});

test('QA 2026-12-01 Messingküste: towers at the junction count for both routes', () => {
  const s = createState(1, 'messingkueste', 'normal', 'campaign');
  for (const [c, r] of [[23, 10], [23, 12], [24, 8], [24, 14], [21, 10], [25, 14]]) tower(s, c, r);
  const c = pathCoverage(s);
  assert.equal(c.seconds.length, 2);
  for (const sec of c.seconds) assert.ok(sec >= CONFIG.breach.coverLowSeconds, `each route ${sec} s`);
  assert.ok(c.share < 0.25, 'the share of the whole path stays small – it is not the warning any more');
  const h = coverageHint(s);
  assert.equal(h.low, false);
  assert.deepEqual(h.gaps, []);
});

test('a low branch gets its own gaps and the shared tail, not the start of the other route', () => {
  const s = createState(1, 'messingkueste', 'normal', 'campaign');
  tower(s, 23, 10); // near the junction: both routes have a little reach
  const h = coverageHint(s);
  assert.ok(h.low);
  assert.ok(h.gaps.some((g) => g.route === 1));
});

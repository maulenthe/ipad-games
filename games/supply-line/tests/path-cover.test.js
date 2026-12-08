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
  // Own face 09.12.: the neck of the mole (19,12) is the junction – towers east and west of it.
  for (const [c, r] of [[20, 11], [20, 12], [20, 13], [18, 11], [17, 13], [16, 14]]) tower(s, c, r);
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
  tower(s, 20, 12); // at the junction: both routes have a little reach
  const h = coverageHint(s);
  assert.ok(h.low);
  assert.ok(h.gaps.some((g) => g.route === 1));
});

test('QA 2026-12-01: three levels – low red, fair orange with advice, good green without advice', () => {
  const s = camp();
  s.wave = CONFIG.preview.coverEarly.untilWave; // the next wave needs the full guide value
  tower(s, 15, 5);
  const low = coverageHint(s);
  assert.equal(low.level, 'low');
  assert.equal(low.advice, 'crossbow');
  const seen = new Set(['low']);
  for (const [c, r] of [[9, 5], [21, 5], [12, 8], [18, 8], [6, 5], [24, 5]]) {
    tower(s, c, r);
    const h = coverageHint(s);
    const want = h.seconds < CONFIG.breach.coverLowSeconds ? 'low' : h.seconds < h.goal ? 'fair' : 'good';
    assert.equal(h.level, want, `${h.seconds} s`);
    assert.equal(h.advice == null, want === 'good');
    seen.add(h.level);
  }
  assert.deepEqual([...seen].sort(), ['fair', 'good', 'low']);
});

test('QA 2026-12-01: the advice keeps the tower limit of the challenge', () => {
  const s = createState(1, 'eisenkessel', 'normal', 'campaign');
  const c = CONFIG.maps.eisenkessel.campaign.challenge;
  assert.equal(c.kind, 'maxTowers');
  tower(s, 0, 0);
  assert.equal(coverageHint(s).advice, 'crossbow', 'room left: a crossbow');
  for (let i = 1; i < c.n; i++) tower(s, i, 0);
  const h = coverageHint(s);
  assert.notEqual(h.level, 'good', `corner towers cover little (${h.seconds} s)`);
  assert.equal(h.advice, 'upgrade', 'at the limit: only upgrades');
});

test('Own play test 2026-12-01: the first waves need less reach – 2 tutorial crossbows read green, before wave 4 orange', () => {
  const s = camp();
  tower(s, 9, 5);
  tower(s, 7, 11); // the tutorial build: about 9.6 s in reach, holds waves 1–3 without loss
  const early = coverageHint(s);
  assert.ok(early.seconds >= CONFIG.preview.coverEarly.seconds && early.seconds < CONFIG.preview.coverGoodSeconds, `${early.seconds} s`);
  assert.equal(early.goal, CONFIG.preview.coverEarly.seconds);
  assert.equal(early.level, 'good');
  assert.equal(early.advice, null);
  s.wave = CONFIG.preview.coverEarly.untilWave; // next: wave 4 with the swarm – the same build loses lives
  const later = coverageHint(s);
  assert.equal(later.goal, CONFIG.preview.coverGoodSeconds);
  assert.equal(later.level, 'fair');
  assert.equal(later.advice, 'crossbow');
});

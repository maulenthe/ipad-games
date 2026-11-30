// SL-024 part 2 (CEO 2026-11-29): after a defeat the map shows where the front broke and why.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { makeBuilding } from '../src/sim/buildings.js';
import { getMap, gateSpot } from '../src/sim/map.js';
import { breachReport, pathCoverage } from '../src/sim/breach.js';
import { playBot, PASSIVE } from './helpers.js';
import { PASSIVE_M } from './bots-messing.js';

const camp = (mapId = 'kohlental') => createState(1, mapId, 'normal', 'campaign');
const tower = (s, col, row, status = 'ok') => {
  const b = makeBuilding(s, 'crossbow', col, row);
  b.status = status;
  s.buildings.push(b);
  return b;
};

test('without towers the whole path is a gap that ends at the gate', () => {
  const s = camp();
  const c = pathCoverage(s);
  assert.equal(c.share, 0);
  assert.equal(c.gaps.length, 1);
  assert.ok(c.gaps[0].end < 1, 'the gap reaches the gate');
  const r = breachReport(s);
  assert.equal(r.reason, 'none');
  const g = gateSpot(getMap('kohlental'));
  assert.deepEqual(r.gate, { x: g.x, y: g.y, dx: g.dx, dy: g.dy, route: 0 });
});

test('a tower at the path splits the gap and raises the coverage', () => {
  const s = camp();
  tower(s, 15, 5);
  const c = pathCoverage(s);
  assert.ok(c.share > 0 && c.share < 0.2, `share ${c.share}`);
  assert.equal(c.gaps.length, 2);
  for (const g of c.gaps) assert.ok(g.len >= CONFIG.breach.gapMin && g.pts.length > 1);
});

test('reason: empty towers blame the supply, a short reach blames the range, else the firepower', () => {
  const s = camp();
  tower(s, 9, 5, 'noAmmo');
  tower(s, 12, 5, 'noAmmo');
  tower(s, 15, 5);
  const r = breachReport(s);
  assert.equal(r.reason, 'ammo');
  assert.equal(r.empty.length, 2);
  assert.match(r.text, /2 von 3 Türmen/);

  const few = camp();
  tower(few, 9, 5);
  assert.equal(breachReport(few).reason, 'range');

  const wide = camp();
  // crossbows along the first two lanes of the Kohlental: most of the path is in reach
  for (let c = 2; c <= 32; c += 3) { tower(wide, c, 5); tower(wide, c, 13); tower(wide, c + 4, 19); }
  const w = breachReport(wide);
  assert.ok(w.cover >= CONFIG.breach.coverLow * 100, `cover ${w.cover}`);
  assert.equal(w.reason, 'power');
});

test('Messingküste: the branch counts only up to the junction; a passive defeat blames the supply', () => {
  const m = camp('messingkueste');
  const c = pathCoverage(m);
  assert.ok(c.gaps.some((g) => g.route === 1), 'the south route has its own gap');
  const lost = playBot(PASSIVE_M, { mapId: 'messingkueste', rules: 'campaign' });
  assert.equal(lost.phase, 'lost');
  assert.equal(breachReport(lost).reason, 'ammo');
  const k = playBot(PASSIVE, { rules: 'campaign' });
  const r = breachReport(k);
  assert.equal(r.reason, 'ammo');
  assert.ok(r.gap && r.gap.end < 1, 'the last gap runs to the gate');
});

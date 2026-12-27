// QA 2026-12-01: the campaign picture was 280 × 38 px and dark – no path, gate or HQ to see.
// Now each map shows as a plan: the whole map, path light, gates red, HQ gold, water blue.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { THEME } from '../src/theme.js';
import { mapPlan, PLAN } from '../src/mapplan.js';

const count = (plan, kind) => plan.cells.reduce((n, k) => n + (k === kind ? 1 : 0), 0);

test('map plan: every campaign map shows path, gates and HQ inside the picture', () => {
  for (const id of CONFIG.campaign.order) {
    const p = mapPlan(id);
    assert.equal(p.cells.length, p.cols * p.rows);
    assert.ok(count(p, PLAN.path) > 20, `${id}: path`);
    assert.ok(p.gates.length >= 1, `${id}: gate`);
    for (const g of p.gates) assert.ok(g.x >= 0 && g.x <= p.cols && g.y >= 0 && g.y <= p.rows, `${id}: gate inside`);
    assert.ok(p.hq.col >= 0 && p.hq.col + p.hq.size <= p.cols && p.hq.row >= 0 && p.hq.row + p.hq.size <= p.rows, `${id}: HQ inside`);
  }
});

test('map plan: the idea of a map is visible (water, bridges, two fronts)', () => {
  assert.ok(count(mapPlan('messingkueste'), PLAN.water) > 0, 'Messingküste: sea');
  const rost = mapPlan('rostfluss');
  assert.ok(count(rost, PLAN.water) > 0 && count(rost, PLAN.bridge) > 0, 'Rostfluss: river with bridges');
  assert.equal(mapPlan('eisenkessel').gates.length, 2, 'Eisenkessel: 2 gates');
  assert.equal(count(mapPlan('kohlental'), PLAN.water), 0);
});

test('map plan: picture big enough and colours clearly apart', () => {
  const P = CONFIG.campaign.pic;
  assert.ok(P.h >= 72, `picture ${P.h} px high`);
  const C = THEME.plan;
  const lum = (hex) => {
    const n = parseInt(hex.slice(1), 16);
    return 0.2126 * (n >> 16) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255);
  };
  // look „Die Feldkarte“ (28.12.): a paper plan – way and HQ are the dark signs on it (before: light on dark)
  assert.ok(lum(C.ground) - lum(C.path) > 110, 'path dark on paper');
  assert.ok(lum(C.ground) - lum(C.hq) > 110, 'HQ dark on paper');
  for (const k of ['forest', 'field', 'water']) assert.ok(lum(C.path) < lum(C[k]) - 70, `path darker than ${k}`);
});

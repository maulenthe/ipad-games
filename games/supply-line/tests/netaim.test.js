// QA-Spaß 05.12. (Zielwahl „Netz“): the choice shows its effect first (next wave with net enemies) and stays visible
// on the map (violet antenna on every tower set to „Netz“).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createState } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { buildingAt } from '../src/sim/buildings.js';
import { nextNetWave, waveGroups } from '../src/sim/waves.js';
import { isNetFoe } from '../src/sim/combat.js';
import { netAimTowers, drawNetAims } from '../src/netaimview.js';
import { EN } from '../src/lang/en.js';

test('nextNetWave names the next wave with net enemies and their number; none on maps without them', () => {
  const s = createState(1, 'vorposten', 'normal', 'campaign');
  const first = nextNetWave(s, 1);
  assert.ok(first, 'Vorposten brings saboteurs');
  const n = waveGroups(first.wave, s).filter((g) => isNetFoe(g.type)).reduce((sum, g) => sum + g.count, 0);
  assert.equal(first.n, n);
  for (let w = 1; w < first.wave; w++) assert.ok(!waveGroups(w, s).some((g) => isNetFoe(g.type)), `wave ${w} has none`);
  const later = nextNetWave(s, first.wave + 1);
  assert.ok(!later || later.wave > first.wave);
  assert.equal(nextNetWave(s, 99), null, 'after the plan: none');
  assert.equal(nextNetWave(createState(1, 'kohlental', 'normal', 'campaign'), 1), null, 'Kohlental: none');
  assert.equal(nextNetWave(createState(1, 'kohlental', 'normal', 'classic'), 1), null, 'classic: no plan');
});

test('a tower on „Netz“ carries the antenna; drawing it touches no state', () => {
  const s = createState(1, 'vorposten', 'normal', 'campaign');
  s.gold = 9999;
  const spot = [];
  for (let r = 0; r < 30 && !spot.length; r++) for (let c = 0; c < 40 && !spot.length; c++) {
    if (applyAction(s, { type: 'build', building: 'crossbow', col: c, row: r }).ok) spot.push(c, r);
  }
  const b = buildingAt(s, spot[0], spot[1]);
  assert.equal(netAimTowers(s).length, 0);
  assert.ok(applyAction(s, { type: 'setTarget', id: b.id, mode: 'net' }).ok);
  assert.deepEqual(netAimTowers(s), [b]);
  const calls = [];
  const ctx = new Proxy({}, { get: (o, k) => (k in o ? o[k] : (...a) => calls.push(k)), set: (o, k, v) => { o[k] = v; return true; } });
  const before = JSON.stringify(s.buildings);
  drawNetAims(ctx, s, 32, 1);
  assert.ok(calls.includes('stroke') && calls.includes('fill'));
  assert.equal(JSON.stringify(s.buildings), before);
});

test('the hint and the card texts exist in English', () => {
  for (const k of ['Netz: zuerst Netz-Gegner ({n} in Welle {w}) · Läufer laufen weiter', 'Netz: keine Netz-Gegner mehr · schießt wie „Erster“']) {
    assert.ok(EN.strings?.[k] ?? JSON.stringify(EN).includes(JSON.stringify(k).slice(1, -1)), k);
  }
});
